/**
 * Payment link flow. The link is valid for 30 minutes. "Pay" creates a normal
 * order (status CREATED) exactly like a website checkout, and from there the
 * Razorpay webhook is the source of truth: PAID / FAILED, stock, confirmation,
 * invoice all run through the same code as any order.
 */
import { v7 as uuidv7 } from "uuid";
import env from "../../shared/config/envConfigSetup.js";
import siteConfig from "../../shared/config/site.config.js";
import Order from "../order/order.model.js";
import PaymentRequest from "./paymentRequest.model.js";
import * as razorpay from "./rp.payement.service.js";
import { getFreeShippingConfig } from "../promotion/freeShippingOffer.util.js";
import { staticShippingCharge } from "../shipping/standardDelivery.js";
import { resolveGuestCoupon } from "../promotion/guestCoupon.service.js";
import { computeOrderCharge } from "../order/orderAmount.util.js";
import { buildCoupons } from "./paymentRequest.coupons.js";
import { applyOffers } from "./paymentRequest.offers.js";
import { assertInStock, buildExtraLines, cartKey, editTeamLines, linesTotal } from "./paymentRequest.items.js";
import { ValidationError, NotFoundError } from "../../shared/utils/errors.js";

const UNPAID = ["CREATED", "PROCESSING", "FAILED"];

const findByCode = async (code) => {
  const request = await PaymentRequest.findOne({ code: String(code || "") }).lean();
  if (!request) throw new NotFoundError("This payment link does not exist.");
  return request;
};

const orderOf = (request) => (request.orderId ? Order.findOne({ orderId: request.orderId }).lean() : null);

const CLAIM_MS = 60 * 1000;

/** The link and its order. A server stopped between claiming the link and writing the order leaves an `orderId` with no order: it is let go, so the customer can pay. */
const loadLink = async (code) => {
  const request = await findByCode(code);
  const order = await orderOf(request);
  if (!request.orderId || order || Date.now() - request.updatedAt < CLAIM_MS) return { request, order };
  await PaymentRequest.updateOne({ _id: request._id, orderId: request.orderId }, { $unset: { orderId: 1, cartKey: 1, cart: 1 } });
  return { request: await findByCode(code), order: null };
};

/**
 * A late or lost webhook must not show a paying customer "not completed": ask
 * Razorpay for an unpaid order, as the order-status poll does.
 */
const confirmIfPaid = async (order) => {
  if (!order || !UNPAID.includes(order.status)) return order;
  const payments = await razorpay.razorpayFetchOrderPaymentsService(order.payment.razorpayOrderId);
  const captured = payments?.find((p) => p.status === "captured");
  if (!captured) return order;
  const { fulfilCapturedPayment } = await import("./rp.payment.controller.js");
  await fulfilCapturedPayment(await Order.findById(order._id), captured);
  return Order.findById(order._id).lean();
};

/** PAID (the order is paid) · CANCELLED · EXPIRED · PENDING. */
const stateOf = (request, order, now = new Date()) => {
  if (order && !UNPAID.includes(order.status)) return "PAID";
  if (request.status === "CANCELLED") return "CANCELLED";
  return request.expiresAt <= now ? "EXPIRED" : "PENDING";
};

const assertOpen = (state) => {
  if (state === "PAID") throw new ValidationError("This link is already paid.");
  if (state === "CANCELLED") throw new ValidationError("This payment link was cancelled.");
  if (state === "EXPIRED") throw new ValidationError("This payment link has expired.");
};

/** Once an order exists its figures are what gets charged (a coupon changes them). */
const orderPayNow = (o) => (o.paymentMethod === "COD" ? o.codDetails.partialAmountPaid : o.amount);

const viewLine = (i) => ({
  productId: i.productId,
  name: i.productSnapshot?.productName,
  image: i.productSnapshot?.productImg || "",
  variant: i.productSnapshot?.selectedVariant && i.productSnapshot.selectedVariant !== "N/A" ? i.productSnapshot.selectedVariant : null,
  quantity: i.productSnapshot?.quantity,
  price: i.productSnapshot?.priceAtPurchase,
});

/** What the customer got from offers: savings by offer, and free items. */
const offerView = (applied = [], lines = [], gifted = []) => ({
  // A gift offer is listed only when its gift is really on the order.
  offers: applied.filter((p) => p.discountAmount > 0 || p.rewardTypes?.includes("free_shipping") || gifted.some((g) => g.promotionId === p.promotionId))
    .map((p) => ({ name: p.name, saving: p.discountAmount || 0, freeDelivery: Boolean(p.rewardTypes?.includes("free_shipping")) })),
  gifts: lines.filter((l) => l.productSnapshot?.lineType === "FREE_GIFT").map(viewLine),
});

/** The designs picked for "choose any one" gifts: [{promotionId, productId, sku}]. */
const readGifts = (gifts) => (Array.isArray(gifts) ? gifts : []).slice(0, 20)
  .map((g) => ({ promotionId: String(g?.promotionId || ""), productId: String(g?.productId || ""), sku: String(g?.sku || "") }));

/** Free items the page showed that are not in `lines`. The total is the same without them, so nothing else would tell the customer. */
const giftKey = (productId, variant, quantity) => `${productId}|${variant && variant !== "N/A" ? variant : ""}|${quantity}`;
const lostGift = (shown, lines) => {
  const given = lines.filter((l) => l.productSnapshot?.lineType === "FREE_GIFT").map((l) => giftKey(l.productId, l.productSnapshot.selectedVariant, l.productSnapshot.quantity));
  return (Array.isArray(shown) ? shown : []).slice(0, 20).some((g) => !given.includes(giftKey(g?.productId, g?.variant, g?.quantity)));
};

const NO_COUPON = { couponCodeId: null, couponCodeName: null, discountAmount: 0, isApplied: false };

/** Delivery as a website order charges it: by the products' value, free from the admin's threshold. */
const shippingFor = async (itemsValue, subtotal, offerFree) => {
  const { isActive, thresholdAmount } = await getFreeShippingConfig();
  const free = offerFree || (isActive && subtotal >= thresholdAmount);
  const standard = staticShippingCharge(itemsValue);
  return { standard, charged: free ? 0 : standard, free };
};

/** The customer's cart: the team's lines as edited, plus added products. */
const cartOf = async (request, { quantities, items: extras }) => {
  const team = await editTeamLines(orderItems(request), quantities);
  const added = await buildExtraLines(extras, team);
  if (!team.length && !added.length) throw new ValidationError("Keep at least one item.");
  return { cart: [...team, ...added], added };
};

/** The total of the customer's cart with the offers, delivery and coupon. */
const priceWith = async (request, { coupon: code, items, quantities, gifts }, mobile, email = "", address) => {
  const { cart, added } = await cartOf(request, { items, quantities });
  const offers = await applyOffers(cart, {
    email, mobile, couponCode: String(code || "").trim() || null, paymentMethod: request.paymentMethod, address, gifts: readGifts(gifts),
  });
  const itemsValue = linesTotal(offers.lines);
  const subtotal = itemsValue - offers.orderDiscount;
  const shipping = await shippingFor(itemsValue, subtotal, offers.freeShipping);
  let coupon = NO_COUPON;
  if (String(code || "").trim()) {
    const found = await resolveGuestCoupon(String(code), {
      subtotal, productIds: cart.map((i) => i.productId), mobile, email,
    });
    coupon = { ...found, isApplied: true };
  }
  // The website's own charge maths: the COD fee, and the advance (twice the delivery cost).
  const charge = computeOrderCharge({
    subtotal,
    chargedShippingAmount: shipping.charged,
    realShippingAmount: shipping.standard,
    discountAmount: coupon.discountAmount || 0,
    paymentMethod: request.paymentMethod,
    freeShippingUnlocked: shipping.free,
  });
  const { codFee } = charge;
  const amount = Math.ceil(charge.finalAmount);
  const payNow = charge.isCOD ? charge.codPartialAmount : amount;
  if (!(amount >= 1)) {
    throw new ValidationError(coupon.isApplied ? "This coupon cannot be used on this order." : "This order cannot be paid online. Please ask us for a new link.");
  }
  // A hint only: if it fails the customer can still pay.
  const nextOffers = () => offers.nextOffers((next) => resolveGuestCoupon(next, {
    subtotal, productIds: cart.map((i) => i.productId), mobile, email,
  }).then(() => true, () => false)).catch((err) => {
    console.error("[PayLink] next offers failed:", err.message);
    return [];
  });
  // A hint too.
  const coupons = () => buildCoupons({ subtotal, productIds: cart.map((i) => i.productId), mobile, email }).catch((err) => {
    console.error("[PayLink] coupons failed:", err.message);
    return [];
  });
  return { amount, payNow, coupon, cart, added, shipping, offers, codFee, nextOffers, coupons };
};

/** The total with changed or added items and a coupon. Nothing is saved; startPayment works it out again. */
export const quote = async (code, body = {}) => {
  const request = await findByCode(code);
  assertOpen(stateOf(request, null));
  if (request.orderId) {
    throw new ValidationError("Items and coupon can only be changed before payment is started.");
  }
  const { amount, payNow, coupon, added, shipping, offers, codFee, nextOffers, coupons } = await priceWith(request, body, String(body.mobile || "").replace(/\D/g, "").slice(-10), clean(body.email, 120).toLowerCase(),
    // Some offers depend on where it goes.
    /^[1-9]\d{5}$/.test(String(body.pincode || "")) ? { pinCode: Number(body.pincode), state: clean(body.state, 60) || null } : undefined);
  return {
    coupon: coupon.couponCodeName,
    discount: coupon.discountAmount,
    shipping: shipping.charged,
    codFee,
    amount,
    payNow,
    added: added.map(viewLine),
    ...offerView(offers.appliedPromotions, offers.lines, offers.promotionalGifts),
    giftChoices: offers.giftChoices,
    nextOffers: await nextOffers(),
    coupons: await coupons(),
    couponClash: offers.couponClash,
  };
};

/** What the pay page shows. A link that can no longer be paid gives away nothing about the customer. */
export const getPayPage = async (code) => {
  const { request, order: found } = await loadLink(code);
  const order = await confirmIfPaid(found);
  const status = stateOf(request, order);
  if (status !== "PENDING") return { status, orderId: status === "PAID" ? order.orderId : null };
  const fresh = order ? null : await priceWith(request, {}, request.contactNumber);
  const shown = order
    ? offerView(order.appliedPromotions, order.items, order.promotionalGifts)
    : offerView(fresh.offers.appliedPromotions, fresh.offers.lines, fresh.offers.promotionalGifts);
  return {
    ...shown,
    giftChoices: fresh ? fresh.offers.giftChoices : [],
    nextOffers: fresh ? await fresh.nextOffers() : [],
    coupons: fresh ? await fresh.coupons() : [],
    couponClash: fresh ? fresh.offers.couponClash : [],
    status,
    orderId: null,
    lastPaymentFailed: order?.status === "FAILED",
    expiresAt: request.expiresAt,
    customerName: request.customerName,
    contactNumber: request.contactNumber,
    amount: order ? order.amount : fresh.amount,
    shipping: order ? Number(order.items[0]?.productSnapshot?.shipping) || 0 : fresh.shipping.charged,
    codFee: order ? order.codDetails?.codFee || 0 : fresh.codFee,
    paymentMethod: request.paymentMethod,
    payNow: order ? orderPayNow(order) : fresh.payNow,
    coupon: order?.coupon?.isApplied ? order.coupon.couponCodeName : null,
    discount: order?.coupon?.isApplied ? order.coupon.discountAmount : 0,
    // Items, coupon and amount are fixed once Pay is pressed (the Razorpay amount is).
    locked: Boolean(request.orderId),
    // At the price before offers; the offers are listed separately.
    items: ((order && request.cart) || orderItems(request)).map(viewLine),
  };
};

const clean = (v, max) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

export const readPayForm = (body = {}) => {
  const name = clean(body.name, 80);
  // Only a country code / leading 0 is dropped: a mistyped extra digit must not become another number.
  const digits = String(body.mobile ?? "").replace(/\D/g, "");
  const mobile = digits.length > 10 ? digits.replace(/^(91|0)(?=\d{10}$)/, "") : digits;
  const line1 = clean(body.line1, 200);
  const line2 = clean(body.line2, 200);
  const city = clean(body.city, 60);
  const state = clean(body.state, 60);
  const pincode = clean(body.pincode, 6);
  const email = clean(body.email, 120).toLowerCase();
  if (!name) throw new ValidationError("Enter your name.");
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new ValidationError("Enter a valid 10-digit mobile number.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError("Enter a valid email address.");
  if (!line1) throw new ValidationError("Enter your address.");
  if (!city || !state) throw new ValidationError("Enter your city and state.");
  if (!/^[1-9]\d{5}$/.test(pincode)) throw new ValidationError("Enter a valid 6-digit pincode.");
  return { name, email, mobile, line1, line2, city, state, pincode };
};

/** The customer's details as they sit on any website order. */
const customerFields = (form) => {
  const full = [form.line1, form.line2, form.city, form.state, form.pincode].filter(Boolean).join(", ");
  return {
    userName: form.name,
    userMobile: form.mobile,
    senderMobile: form.mobile,
    receiverMobile: form.mobile,
    userEmail: form.email,
    guestInfo: { name: form.name, mobile: form.mobile, email: form.email },
    deliveryAddress: {
      fullName: form.name,
      mobileNumber: form.mobile,
      addressLine: [form.line1, form.line2].filter(Boolean).join(", "),
      city: form.city,
      state: form.state,
      pinCode: Number(form.pincode),
      formattedAddress: full,
      deliveryAddressFull: full,
    },
  };
};

const orderItems = (request) => request.items.map((i) => ({
  noOffers: i.noOffers === true, // read and dropped by applyOffers
  productId: i.productId,
  productSnapshot: {
    ...i.productSnapshot,
    productImg: i.productSnapshot?.productImg || siteConfig.fallbackProductImage,
    selectedVariant: i.productSnapshot?.selectedVariant || "N/A",
    lineType: "PAID",
  },
}));

const createOrder = async (request, form, client, body) => {
  const { amount, payNow, coupon, cart, shipping, offers, codFee } = await priceWith(request, body, form.mobile, form.email, customerFields(form).deliveryAddress);
  // Before anything is fixed: the customer can still change the cart at the new total.
  if (body.shownTotal != null && Number(body.shownTotal) !== amount) {
    throw new ValidationError(`Your total is now ₹${amount.toLocaleString("en-IN")}. Please check it and press Pay again.`);
  }
  if (lostGift(body.shownGifts, offers.lines)) {
    throw new ValidationError("Your free gift is no longer available as shown. Please check your order and press Pay again.");
  }
  await assertInStock(offers.lines);
  const isCOD = request.paymentMethod === "COD";
  const created = await razorpay.razorpayCreateOrderService(Math.round(payNow * 100), "INR", {
    receipt: `pay-${request.code}`,
    notes: { paymentLink: request.code },
  });
  const orderId = uuidv7();
  // Claimed before the order is written, so two taps cannot make two orders.
  const claimed = await PaymentRequest.findOneAndUpdate(
    { _id: request._id, status: "PENDING", orderId: null },
    { $set: { orderId, cartKey: cartKey(cart), cart } },
    { new: true },
  ).lean();
  if (!claimed) throw new ValidationError("Payment is already being started. Please try again.");

  try {
    return await Order.create({
      orderId,
      userId: `guest_paylink_${request.code}`,
      ...customerFields(form),
      // Kept where a website order keeps it: the receipt and invoice read it from the lines.
      items: offers.lines.map((i) => ({ ...i, productSnapshot: { ...i.productSnapshot, shipping: String(shipping.charged) } })),
      appliedPromotions: offers.appliedPromotions,
      promotionalGifts: offers.promotionalGifts,
      promotionGrossProductSubtotal: offers.grossSubtotal,
      shippingInfo: { amount: shipping.standard, type: "standard" },
      freeShippingUnlocked: shipping.free,
      amount,
      coupon,
      status: "CREATED",
      statusHistory: [{ status: "CREATED", note: "Payment link sent by the team." }],
      paymentMethod: request.paymentMethod,
      codDetails: isCOD ? { partialAmountPaid: payNow, remainingAmount: amount - payNow, codFee } : undefined,
      payment: { razorpayOrderId: created.data.id },
      isGuestOrder: true,
      orderSource: "PAYMENT_LINK",
      // For the Meta / GA4 purchase. No page URL: it carries the link code.
      metaTracking: client,
      paymentLinkCode: request.code,
    });
  } catch (err) {
    await PaymentRequest.updateOne({ _id: request._id, orderId }, { $unset: { orderId: 1, cartKey: 1, cart: 1 } });
    throw err;
  }
};

/** Saves the customer's details on the order and returns what Razorpay checkout needs. One order per link. */
export const startPayment = async (code, body, client, now = new Date()) => {
  const form = readPayForm(body);
  const { request, order: found } = await loadLink(code);
  let order = found;
  const state = stateOf(request, order, now);
  assertOpen(state);

  if (!order) {
    if (request.orderId) throw new ValidationError("Payment is already being started. Please try again.");
    order = await createOrder(request, form, client, body);
  } else {
    const asked = String(body.coupon || "").trim().toUpperCase();
    if (asked && asked !== String(order.coupon?.couponCodeName || "").toUpperCase()) {
      throw new ValidationError("Payment was already started, so the coupon cannot be changed.");
    }
    // An empty list counts too: a page opened earlier must not pay for items it does not show.
    if (Array.isArray(body.items) || Array.isArray(body.quantities)) {
      const { cart } = await cartOf(request, body);
      if (cartKey(cart) !== request.cartKey) {
        throw new ValidationError("Payment was already started, so the items cannot be changed.");
      }
    }
    if (lostGift(body.shownGifts, order.items)) {
      throw new ValidationError("Payment was already started, so the free gift cannot be changed.");
    }
    // The coupon's use is counted against this number.
    if (order.coupon?.isApplied && form.mobile !== order.userMobile) {
      throw new ValidationError(`Use the mobile number ending ${order.userMobile.slice(-4)}: the coupon was applied with it.`);
    }
    if (order.coupon?.isApplied && form.email !== order.userEmail) {
      throw new ValidationError(`Use the same email as before (${order.userEmail}): the coupon was applied with it.`);
    }
    await assertInStock(order.items).catch((err) => { throw new ValidationError(`${err.message} Please ask us for a new link.`); });
    await Order.updateOne({ _id: order._id, status: { $in: UNPAID } }, { $set: customerFields(form) });
  }

  return {
    keyId: env.RP_KEY_ID,
    razorpayOrderId: order.payment.razorpayOrderId,
    amount: Math.round(orderPayNow(order) * 100),
    total: order.amount, // the page stops if this is not what it showed
    name: form.name,
    mobile: form.mobile,
    email: form.email,
    // Same notes as a website checkout, so the address shows on the Razorpay payment.
    notes: { address: customerFields(form).deliveryAddress.formattedAddress.slice(0, 256), pinCode: form.pincode },
    // Razorpay closes its window when the link expires.
    timeoutSeconds: Math.max(60, Math.floor((request.expiresAt - now) / 1000)),
  };
};
