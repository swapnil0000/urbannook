import { asyncHandler } from "../middleware/errorHandler.middleware.js";
import Order from "../model/order.model.js";
import Coupon from "../model/coupon.model.js";
import {
  calculateShippingRate,
  staticShippingCharge,
  isPincodeNotServiceable,
} from "../services/shipping.service.js";
import { validateNewCoupon, getUserCouponIdentity } from "../services/coupon.code.service.js";
import { getFreeShippingConfig } from "../utils/freeShippingOffer.util.js";
import { selectMagicSheetCoupons, resolveMagicCouponIdentity, couponUnlocksFreeShipping, findCouponBlockingPromotion } from "../utils/magicPromotions.util.js";
import { getActivePromotions } from "../utils/promotionEngine.util.js";
import Product from "../model/product.model.js";
import {
  verifyMagicCallback,
  toRazorpayServiceableAddress,
  stripCountryCode,
  resolveRazorpayOrderId,
} from "../services/magic.checkout.service.js";

/**
 * Razorpay Magic Checkout (1CC) server callbacks.
 *
 * Razorpay's servers call these PUBLIC endpoints mid-checkout. They are mounted
 * with a RAW body parser (see user.route.js) and authenticated by the per-channel
 * secret configured in the Magic dashboard.
 *
 * Two rules hold across all three handlers:
 *   1. Always answer 200 with a valid body. A 500 here stalls the customer's
 *      checkout modal; degrade instead (flat shipping, empty coupon list).
 *   2. Never mutate state. Razorpay calls these speculatively — the customer may
 *      still abandon. Coupons are only committed at payment time.
 *
 * ⚠️ Search this file for "VERIFY" before go-live: the exact request field names
 * Razorpay sends and the response keys it expects must be confirmed against a
 * real sandbox request.
 */

const TAG = "[MAGIC]";

// These callbacks carry the customer's email and phone, and everything logged
// here lands in a log aggregator nobody has scrubbed. Enough is kept to match
// a request to a customer while debugging; the rest is masked.
const redact = (payload = {}) => {
  const masked = { ...payload };
  if (masked.email) {
    const [user, domain] = String(masked.email).split("@");
    masked.email = domain ? `${user.slice(0, 2)}***@${domain}` : "***";
  }
  if (masked.contact) {
    const digits = String(masked.contact).replace(/\D/g, "");
    masked.contact = digits ? `***${digits.slice(-4)}` : "***";
  }
  return masked;
};

// Authenticate + parse a raw callback body. Returns the payload, or null after
// the response has already been sent (caller must return immediately).
const authedPayload = (channel, req, res) => {
  // Logged before the auth check so a rejected call still shows up while
  // debugging which method/shape Razorpay actually uses for this callback.
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
  console.log(
    `${TAG}[${channel}] ${req.method} hit — body ${rawBody.length}b, query keys [${Object.keys(req.query || {}).join(", ")}]`,
  );

  const auth = verifyMagicCallback(channel, req.body, req.headers, req.query);
  if (!auth.ok) {
    console.error(`${TAG}[${channel}] rejected: ${auth.reason}`);
    res.status(401).json({ success: false, message: "Unauthorized" });
    return null;
  }

  // A GET carries its parameters on the query string instead of a body, and
  // Razorpay documents these callbacks as GET while showing a JSON body — so
  // whichever it actually sends, the parameters are found.
  if (!rawBody.trim()) {
    const { k, ...params } = req.query || {};
    console.log(`${TAG}[${channel}] auth=${auth.reason} query-payload=${JSON.stringify(redact(params))}`);
    return params;
  }

  try {
    const parsed = JSON.parse(rawBody);
    console.log(`${TAG}[${channel}] auth=${auth.reason} payload=${JSON.stringify(redact(parsed))}`);
    return parsed;
  } catch {
    // Shape only — the body itself may carry the customer's details.
    console.error(`${TAG}[${channel}] invalid JSON body (${rawBody.length} bytes)`);
    res.status(400).json({ success: false, message: "Invalid JSON" });
    return null;
  }
};

// Hydrate weight-accurate shipping inputs from the DB order created at
// order-create time (payment.razorpayOrderId === the Magic order_id).
//
// Only valid for the shipping-info callback: per Razorpay's own docs, THAT
// payload carries both `order_id` (the receipt) and `razorpay_order_id` (the
// real Razorpay id, no `order_` prefix) — resolveRazorpayOrderId prefers the
// latter, which is what this looks up by.
const orderForRazorpayId = async (razorpayOrderId, projection) => {
  if (!razorpayOrderId) return null;
  return Order.findOne({ "payment.razorpayOrderId": razorpayOrderId }, projection).lean();
};

// Get/Apply Promotions carry ONLY `order_id`, and per Razorpay's docs that
// value IS the receipt we set at order-create — never the Razorpay order id.
// Looking that up against payment.razorpayOrderId (as this file used to)
// never matches anything, since we never even set a receipt: order-create
// silently sent no `receipt` at all. Order.orderId is what we now put in
// `receipt`, so that is what this must match against.
const orderByReceipt = async (receipt, projection) => {
  if (!receipt) return null;
  return Order.findOne({ orderId: receipt }, projection).lean();
};

const cartItemsForOrder = (order) =>
  (order?.items || []).map((i) => ({
    productId: i.productId,
    quantity: i.productSnapshot?.quantity || 1,
    price: i.productSnapshot?.priceAtPurchase,
    variantSku: i.variantSku,
  }));

// Who the coupon rules are evaluated for — see resolveMagicCouponIdentity.
const couponIdentityForOrder = async (order, payload) => {
  const signedIn = !!order?.userId && !order?.isGuestOrder;
  return resolveMagicCouponIdentity({
    order,
    payloadEmail: payload.email,
    payloadMobile: stripCountryCode(payload.contact) || null,
    account: signedIn ? await getUserCouponIdentity(order.userId) : null,
  });
};

/* ===============================================================
   1. SERVICEABILITY / SHIPPING
   ---------------------------------------------------------------
   POST /api/v1/magic/shipping-info
   Request  (VERIFY): { order_id, contact?, email?, addresses: [{ id, zipcode, state?, country? }] }
   Response (VERIFY): { addresses: [ ...see toRazorpayServiceableAddress... ] }   fees in PAISE

   Razorpay never talks to ShipMozo. It asks us; we ask ShipMozo. That is why
   ShipMozo not being a listed shipping partner in the dashboard does not matter.
================================================================ */
export const magicShippingInfoController = asyncHandler(async (req, res) => {
  const payload = authedPayload("shipping", req, res);
  if (!payload) return;

  const { addresses = [] } = payload;
  const razorpayOrderId = resolveRazorpayOrderId(payload);
  const order = await orderForRazorpayId(razorpayOrderId, {
    items: 1,
    amount: 1,
    isInternalTestOrder: 1,
    freeShippingUnlocked: 1,
  });
  const cartItems = cartItemsForOrder(order);

  if (!order) {
    // Without the order we have no cart, so ShipMozo cannot weigh anything and
    // every pincode degrades to the flat fallback rate.
    console.warn(`${TAG}[shipping] no DB order for ${razorpayOrderId || "(no id in payload)"} — rating on pincode alone`);
  }

  // Free shipping is normally decided at order-create, but a Magic order has no
  // shipping line at that point — Razorpay takes whatever this callback returns.
  // So the offer has to be evaluated here, or it silently stops applying to
  // every Magic order. Mirrors the standard checkout's rules: per-product
  // eligibility, or cart subtotal at/above the configured threshold.
  // An INTERNAL_TEST order is pinned at ₹1 by the coupon. Razorpay adds
  // whatever this callback returns ON TOP of the order amount, so charging
  // normal shipping here means the test order is not ₹1 any more.
  let freeShipping = !!order?.isInternalTestOrder;
  if (freeShipping) {
    console.log(`${TAG}[shipping] internal test order — shipping ₹0`);
  }

  // Free shipping decided at order-create — including any Promotion V2
  // free_shipping reward, which the re-derivation below knows nothing about.
  // Honouring it here is what stops Magic charging for delivery the cart
  // said was free. (The separate per-product combo-banner check this used to
  // also run — isFreeShippingEligible, reading the legacy cart-rule/offers
  // system — was deleted entirely 2026-10-09, same cutover as
  // rp.payment.controller.js's matching comment: it's fully redundant with
  // the Promotion result already folded into freeShippingUnlocked above.)
  if (!freeShipping && order?.freeShippingUnlocked) {
    freeShipping = true;
    console.log(`${TAG}[shipping] free shipping carried over from order-create`);
  }
  const carriedOverFromOrderCreate = freeShipping;
  // Static delivery charge keys off what the customer pays for the products (see staticShippingCharge).
  const shippingCartValue = cartItems.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
  try {
    const subtotal = cartItems.reduce(
      (s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1),
      0,
    );
    const config = await getFreeShippingConfig();
    const thresholdEligible = config.isActive && subtotal >= config.thresholdAmount;
    freeShipping = freeShipping || thresholdEligible;
    console.log(
      `${TAG}[shipping] items=[${cartItems.map((i) => `${i.productId}x${i.quantity}${i.variantSku ? `(${i.variantSku})` : ""}`).join(",")}] ` +
      `signals={carriedOverFromOrderCreate:${carriedOverFromOrderCreate}, isInternalTestOrder:${!!order?.isInternalTestOrder}, thresholdEligible:${thresholdEligible}(threshold=₹${config.thresholdAmount}, subtotal=₹${subtotal})} ` +
      `→ freeShipping=${freeShipping}`,
    );
  } catch (err) {
    // Offer lookup failing must not block checkout — fall back to charging.
    console.error(`${TAG}[shipping] free-shipping check failed, charging: ${err.message}`);
  }

  const results = await Promise.all(
    addresses.map(async (addr) => {
      try {
        const rate = await calculateShippingRate({
          pincode: addr.zipcode,
          paymentType: "PREPAID",
          cartItems,
          cartValue: shippingCartValue,
        });
        // Still rate the pincode even when shipping is free — an unserviceable
        // pincode must be blocked regardless of who pays for delivery.
        return toRazorpayServiceableAddress(
          addr,
          freeShipping ? 0 : (rate?.total_charges ?? staticShippingCharge(shippingCartValue)),
          true,
          { estimatedDays: rate?.estimatedDays },
        );
      } catch (err) {
        // A genuinely unserviceable pincode must block the order — we cannot
        // ship it. Anything else (API down, timeout) falls back to a flat rate
        // rather than taking checkout down with it. Mirrors the behaviour of
        // getShippingRateOrFallback in the standard checkout path.
        if (isPincodeNotServiceable(err)) {
          console.log(`${TAG}[shipping] pin ${addr.zipcode} unserviceable → blocked`);
          return toRazorpayServiceableAddress(addr, 0, false);
        }
        console.error(
          `${TAG}[shipping] pin ${addr.zipcode} rate failed, static ₹${staticShippingCharge(shippingCartValue)}: ${err.message}`,
        );
        return toRazorpayServiceableAddress(
          addr,
          freeShipping ? 0 : staticShippingCharge(shippingCartValue),
          true,
        );
      }
    }),
  );

  console.log(`${TAG}[shipping] final rates sent to Razorpay: ${JSON.stringify(results.map((r) => ({ id: r.id, shipping_fee: r.shipping_fee })))}`);
  return res.status(200).json({ addresses: results });
});

/* ===============================================================
   2. GET PROMOTIONS  (list coupons in the Magic modal)
   ---------------------------------------------------------------
   POST /api/v1/magic/promotions
   Request  (VERIFY): { order_id, contact?, email? }
   Response (VERIFY): { promotions: [{ code, summary, description }] }

   Only broadly-redeemable coupons are listed. Internal/test/targeted/
   members-only coupons must never surface in a public coupon sheet — an
   INTERNAL_TEST coupon knocks an order down to ₹1.
================================================================ */
export const magicGetPromotionsController = asyncHandler(async (req, res) => {
  const payload = authedPayload("getPromotions", req, res);
  if (!payload) return;

  try {
    // A coupon applied in our cart is already discounted into the order's line
    // items, so the reduction is in the amount Razorpay will charge. Offering
    // the coupon sheet on top of that invites a second discount on one order.
    const existing = await orderByReceipt(payload.order_id, { coupon: 1, userId: 1, isGuestOrder: 1, items: 1, guestInfo: 1, senderMobile: 1, appliedPromotions: 1 });
    if (existing?.coupon?.isApplied) {
      console.log(`${TAG}[getPromotions] coupon "${existing.coupon.couponCodeName}" already applied — no list`);
      return res.status(200).json({ promotions: [] });
    }

    // An offer already on this order that refuses coupons: listing coupons would only invite a rejection
    // (Apply Promotions refuses them the same way), so show none.
    const blockingPromotion = await findCouponBlockingPromotion(existing);
    if (blockingPromotion) {
      console.log(`${TAG}[getPromotions] "${blockingPromotion.name}" does not combine with coupons — no list`);
      return res.status(200).json({ promotions: [] });
    }

    // The sheet shows only what THIS customer can redeem on THIS order (same
    // rules as Apply Promotions), so the order's own cart is needed. Without
    // it nothing can be vouched for — fail closed.
    const magicOrderItems = cartItemsForOrder(existing);
    const subtotalRupees = magicOrderItems.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);
    if (!existing || subtotalRupees <= 99) {
      console.log(`${TAG}[getPromotions] no usable order cart (found=${!!existing}, subtotal=₹${subtotalRupees}) — no list`);
      return res.status(200).json({ promotions: [] });
    }

    const now = new Date();
    // Scope and audience are NOT filtered here: TARGETED (assigned to this
    // email/mobile) and MEMBERS_ONLY coupons belong on the sheet for exactly
    // the people they are for, and validateNewCoupon decides who that is.
    const candidates = await Coupon.find({
      isActive: true,
      isArchived: false,
      isTest: false,
      isInternal: false,
      isHidden: { $ne: true },
      $and: [
        { $or: [{ validFrom: null }, { validFrom: { $exists: false } }, { validFrom: { $lte: now } }] },
        { $or: [{ validUntil: null }, { validUntil: { $exists: false } }, { validUntil: { $gte: now } }] },
        { $or: [{ maxTotalUses: null }, { maxTotalUses: { $exists: false } }, { $expr: { $lt: ["$usageCount", "$maxTotalUses"] } }] },
      ],
    })
      .lean();

    // Razorpay's modal has no "greyed out" state, so a coupon this customer
    // cannot redeem must not be on the sheet at all. The contact/email Razorpay
    // sends decide TARGETED assignment and the per-customer limit; when they
    // are missing, TARGETED coupons stay off the sheet (still redeemable by
    // typing the code, where Apply Promotions receives them).
    const isLoggedIn = !!existing.userId && !existing.isGuestOrder;
    const identity = await couponIdentityForOrder(existing, payload);
    const coupons = await selectMagicSheetCoupons(candidates, (coupon) =>
      validateNewCoupon({
        coupon,
        cartProductTotal: subtotalRupees,
        cartProductIds: magicOrderItems.map((i) => i.productId),
        email: identity.email,
        mobile: identity.mobile,
        isLoggedIn,
        userId: isLoggedIn ? existing.userId : undefined,
      }),
    );

    const describe = (c) => {
      const cap = c.maxDiscountCap ? ` up to ₹${c.maxDiscountCap}` : "";
      const min = c.minCartValue ? ` on orders above ₹${c.minCartValue}` : "";
      return c.discountType === "PERCENTAGE"
        ? `${c.discountValue}% off${cap}${min}`
        : `₹${c.discountValue} off${min}`;
    };

    const promotions = coupons.map((c) => ({
      code: c.code,
      summary: c.title || describe(c),
      description: describe(c),
    }));

    console.log(`${TAG}[getPromotions] ${promotions.length} of ${candidates.length} candidate coupon(s) eligible for this order`);
    return res.status(200).json({ promotions });
  } catch (err) {
    // Auto-fetch calls this on every checkout open. An error must not stall the
    // modal — show no coupons rather than breaking the page.
    console.error(`${TAG}[getPromotions] failed, returning empty list: ${err.message}`);
    return res.status(200).json({ promotions: [] });
  }
});

/* ===============================================================
   3. APPLY PROMOTION  (validate a code, return the discount)
   ---------------------------------------------------------------
   POST /api/v1/magic/promotions/apply
   Request  (VERIFY): { order_id, code, contact?, email? }
   Response (VERIFY): success → { promotion: { reference_id, type, code, value, value_type, description } }
                                 value in PAISE
                      failure → { failure_code, failure_reason }

   Eligibility is delegated to validateNewCoupon — the same function the
   storefront uses — so per-user caps, TARGETED assignment, MEMBERS_ONLY,
   validity window and min-cart behave identically in both checkouts.
================================================================ */
export const magicApplyPromotionController = asyncHandler(async (req, res) => {
  const payload = authedPayload("applyPromotion", req, res);
  if (!payload) return;

  const { code } = payload;
  // Not resolveRazorpayOrderId — Apply Promotions only ever sends `order_id`,
  // and per Razorpay's docs that's the receipt, not a Razorpay order id.
  const receipt = payload.order_id;

  // Razorpay treats a 200 with failure_code as "coupon rejected, show this
  // reason" — which is what we want for every business rejection.
  const fail = (reason, failureCode = "INVALID_PROMOTION") => {
    console.log(`${TAG}[applyPromotion] reject "${code}": ${reason}`);
    return res.status(200).json({ failure_code: failureCode, failure_reason: reason });
  };

  if (!code) return fail("No coupon code provided.");

  const cleanCode = String(code).toUpperCase().trim();
  const coupon = await Coupon.findOne({ code: cleanCode, isArchived: false }).lean();
  if (!coupon) return fail("Invalid or inactive coupon.");

  const order = await orderByReceipt(receipt, {
    amount: 1,
    coupon: 1,
    userId: 1,
    isGuestOrder: 1,
    items: 1,
    guestInfo: 1,
    senderMobile: 1,
    freeShippingUnlocked: 1,
    appliedPromotions: 1,
  });

  if (order?.coupon?.isApplied) {
    return fail(
      `"${order.coupon.couponCodeName}" is already applied to this order.`,
      "REQUIREMENT_NOT_MET",
    );
  }

  // The storefront drops a "does not combine with coupons" promotion when a coupon is applied; here that promotion is
  // already in the order's line items, so the coupon is what gets refused.
  const blockingPromotion = await findCouponBlockingPromotion(order);
  if (blockingPromotion) {
    return fail(
      `"${cleanCode}" can't be used together with "${blockingPromotion.name}", which is already on your order.`,
      "REQUIREMENT_NOT_MET",
    );
  }

  // Product subtotal the discount applies to — summed from the order's own
  // items (priceAtPurchase, already net of any product-level promo discount,
  // same base rp.payment.controller.js's own coupon math uses), NEVER
  // `order.amount`/`order.order_amount` — those are the FINAL charge
  // (subtotal + gift wrap + shipping - discount), and silently computing a
  // coupon's %/minCartValue off that over-counts gift wrap into the base
  // (audit 2026-10-10, finding A9) — a coupon must only ever see products.
  const magicOrderItems = cartItemsForOrder(order);
  const subtotalRupees = magicOrderItems.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);

  if (subtotalRupees <= 0) {
    return fail("Could not read your cart total. Please retry.", "REQUIREMENT_NOT_MET");
  }

  // Mirrors the storefront's global floor (see applyCouponCodeService).
  if (subtotalRupees <= 99) {
    return fail("Coupons are not applicable on cart values of ₹99 or less.", "REQUIREMENT_NOT_MET");
  }

  const identity = await couponIdentityForOrder(order, payload);

  let discountRupees;
  try {
    discountRupees = await validateNewCoupon({
      coupon,
      cartProductTotal: subtotalRupees,
      cartProductIds: magicOrderItems.map((i) => i.productId),
      email: identity.email,
      mobile: identity.mobile,
      // Magic carries no session of ours, but the order does: it was created
      // by either the logged-in or the guest checkout. Hardcoding false here
      // refused every MEMBERS_ONLY coupon to signed-in customers, who are
      // exactly the people those coupons are for. INTERNAL_TEST stays refused
      // on its own terms (scope/targeting), not on this flag.
      isLoggedIn: !!order?.userId && !order?.isGuestOrder,
    });
  } catch (err) {
    return fail(err.message || "This coupon cannot be applied.");
  }

  if (!discountRupees || discountRupees <= 0) {
    return fail("This coupon gives no discount on your cart.");
  }

  // A coupon linked to a free_shipping Promotion (e.g. UNFREESHIPPING) also covers the delivery fee.
  // Razorpay adds the fee from the shipping callback after this, which can't see the coupon, so the
  // fee is folded into the discount instead (the callback keeps charging it: no double waiver).
  let shippingCoveredRupees = 0;
  // the shipping callback also waives the fee on its own above the admin threshold: don't cover it twice
  const freeShippingConfig = await getFreeShippingConfig();
  const thresholdFree = freeShippingConfig.isActive && subtotalRupees >= freeShippingConfig.thresholdAmount;
  if (!order?.freeShippingUnlocked && !thresholdFree) {
    const promoItems = magicOrderItems.map((i) => ({ productId: i.productId, quantity: i.quantity, variantSku: i.variantSku }));
    const products = await Product.find(
      { productId: { $in: promoItems.map((i) => i.productId) } },
      { productId: 1, productCategory: 1, productSubCategory: 1, tags: 1 },
    ).lean();
    const productMeta = new Map(products.map((p) => [p.productId, { category: p.productCategory, subcategory: p.productSubCategory, tags: p.tags || [] }]));
    const unlocks = couponUnlocksFreeShipping(await getActivePromotions(), cleanCode, promoItems, {
      subtotal: subtotalRupees,
      productMeta,
      isGuest: !!order?.isGuestOrder,
    });
    if (unlocks) {
      // never more than the order can absorb: Razorpay rejects a promotion above the order amount
      shippingCoveredRupees = Math.max(0, Math.min(staticShippingCharge(subtotalRupees), subtotalRupees - discountRupees));
    }
  }
  const totalOffRupees = discountRupees + shippingCoveredRupees;

  console.log(`${TAG}[applyPromotion] "${cleanCode}" ok — ₹${discountRupees} off ₹${subtotalRupees}${shippingCoveredRupees ? ` + ₹${shippingCoveredRupees} shipping covered = ₹${totalOffRupees}` : ""}`);

  return res.status(200).json({
    promotion: {
      reference_id: coupon.couponId || cleanCode,
      type: "coupon",
      code: cleanCode,
      value: Math.round(totalOffRupees * 100), // PAISE
      value_type: "fixed_amount", // we resolve percentages ourselves
      description: shippingCoveredRupees ? `${coupon.title || `₹${discountRupees} off`} (free delivery)` : coupon.title || `₹${discountRupees} off`,
    },
  });
});
