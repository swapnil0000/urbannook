import { describe, it, expect, jest, beforeAll, beforeEach } from "@jest/globals";

// The same cart must cost the same, with the same free items, on a payment link and at the website's
// guest checkout. Offers here have the shapes of the ones running on urbannook.in.
process.env.RP_KEY_ID = "rzp_test_x";
let n = 0;
jest.unstable_mockModule("../modules/payment/rp.payement.service.js", () => ({
  razorpayFetchOrderPaymentsService: async () => [],
  razorpayCreateOrderService: async () => ({ data: { id: `order_${++n}` } }),
  razorpayFetchOrderService: async () => null,
  razorpayCreatePaymentLinkService: async () => null,
  razorpayFetchPaymentLinkService: async () => null,
  razorpayRefundPaymentService: async () => null,
}));

// The website asks the courier list if it delivers to the pincode (a link does not); the charge is the same static one.
jest.unstable_mockModule("../modules/shipping/shipping.service.js", async () => {
  const { staticShippingCharge } = await import("../modules/shipping/standardDelivery.js");
  return {
    staticShippingCharge,
    calculateShippingRate: async ({ cartValue }) => ({ total_charges: staticShippingCharge(cartValue), type: "standard" }),
    FALLBACK_SHIPPING_CHARGE: 179,
    isPincodeNotServiceable: () => false,
  };
});

const CATALOGUE = {
  KATANA: { "K-RED": 2199, "K-BLUE": 2199 },
  LED: { "L-1": 2999 },
  STAND: { "S-1": 299, "S-2": 449, "S-3": 599 },
  KUNAI: { "N-1": 399, "N-2": 499 },
  LAMP: { "D-1": 1299 },
  POSTER: { "P-1": 549, "P-2": 549 },
  PEN: { "E-1": 299 },
};
const has = (productId, minQuantity = 1) => ({ field: "product", productId, minQuantity, variantSku: "" });
const all = (...children) => ({ op: "AND", children });
const off = (type, targetProductId, value, more = {}) => ({ type, targetProductId, value, ...more });
const OFFERS = [
  ["Buy 3 Katanas: any stand free", all(has("KATANA", 3)), [off("percent_off_product", "STAND", 100, { maxDiscountedQuantity: 1 })], { priority: 30, promotionGroup: "stand" }],
  ["Buy 2 Katanas: stand free", all(has("KATANA", 2)), ["S-1", "S-2"].map((s) => off("percent_off_product", "STAND", 100, { targetVariantSku: s, maxDiscountedQuantity: 1 })), { priority: 20, promotionGroup: "stand" }],
  ["Buy 1 Katana: stand 50% off", all(has("KATANA")), [off("percent_off_product", "STAND", 50, { maxDiscountedQuantity: 1 })], { priority: 10, promotionGroup: "stand" }],
  ["Kunai 100 off with any katana", { op: "OR", children: [has("KATANA"), has("LED")] }, [off("flat_off_product", "KUNAI", 100, { maxDiscountedQuantity: 1 })]],
  ["Buy 2 kunai, any kunai free", all(has("KUNAI", 2)), [{ type: "free_product", targetProductId: "KUNAI", chooseVariant: true }]],
  ["2 lamps 10% off", all(has("LAMP", 2)), [off("percent_off_product", "LAMP", 10)]],
  ["2 posters for 999", all(has("POSTER", 2)), [{ type: "flat_off_order", value: 99 }]],
  ["2 pen stands 20% off", all(has("PEN", 2)), [off("percent_off_product", "PEN", 20)]],
  ["Free shipping with LED or poster", { op: "OR", children: [has("LED"), has("POSTER")] }, [{ type: "free_shipping" }]],
  ["Poster set from 999", { field: "cartSubtotal", operator: "gte", value: 999 }, [{ type: "free_product", targetProductId: "POSTER", chooseVariant: true }]],
];

let Product, Promotion, Coupon, PaymentRequest, Order, guest, svc;
beforeAll(async () => {
  Product = (await import("../modules/catalog/product.model.js")).default;
  Promotion = (await import("../modules/promotion/promotion.model.js")).default;
  Coupon = (await import("../modules/promotion/coupon.model.js")).default;
  PaymentRequest = (await import("../modules/payment/paymentRequest.model.js")).default;
  Order = (await import("../modules/order/order.model.js")).default;
  guest = (await import("../modules/payment/rp.payment.controller.js")).guestCreateOrderController;
  svc = await import("../modules/payment/paymentRequest.service.js");
});
beforeEach(async () => {
  await Product.collection.insertMany(Object.entries(CATALOGUE).map(([id, variants]) => ({
    productId: id, uiProductId: id, productName: id, productStatus: "in_stock", productCategory: "c", productSubCategory: "s",
    variantDetails: Object.entries(variants).map(([sku, variantPrice]) => ({ sku, variantName: sku, variantPrice, variantQuantity: 50, variantImage: ["x.jpg"] })),
  })));
  await Promotion.collection.insertMany(OFFERS.map(([name, conditionTree, rewards, more]) => ({
    name, conditionTree, rewards, promotionType: "automatic", isActive: true, startsAt: null, endsAt: null, stackable: true, exclusive: false,
    priority: 1, promotionGroup: "", placements: ["cart", "checkout"], ...more,
  })));
  await Coupon.collection.insertOne({ couponId: "c1", code: "SAVE10", isActive: true, isArchived: false, discountType: "PERCENTAGE", discountValue: 10, scope: "PUBLIC", usageCount: 0 });
});

const CARTS = [
  ["K-RED 1"], ["K-RED 1", "S-2 1"], ["K-RED 1", "K-BLUE 1", "S-2 1"], ["K-RED 1", "K-BLUE 1", "S-3 1"], ["K-RED 3", "S-3 2"],
  ["L-1 1"], ["L-1 1", "N-1 1"], ["N-1 2"], ["N-1 1", "N-2 2", "K-RED 1"], ["D-1 2"], ["P-1 1", "P-2 1"], ["E-1 2"], ["E-1 1"],
];
const productOf = (sku) => Object.keys(CATALOGUE).find((id) => CATALOGUE[id][sku]);
const lines = (cart) => cart.map((c) => { const [sku, q] = c.split(" "); return { sku, productId: productOf(sku), quantity: Number(q) }; });
const summary = (o) => ({
  amount: o.amount,
  now: o.codDetails?.partialAmountPaid || 0,
  freeShipping: Boolean(o.freeShippingUnlocked),
  items: o.items.map((i) => [i.productSnapshot.variantSku, i.productSnapshot.quantity, i.productSnapshot.priceAtPurchase, i.productSnapshot.lineType].join(" ")).sort(),
  offers: o.appliedPromotions.map((p) => `${p.name} ${p.discountAmount}`).sort(),
});

describe("payment link = website checkout", () => {
  it.each(CARTS.flatMap((cart) => [["PREPAID", null], ["COD", null], ["PREPAID", "SAVE10"]].map(([method, coupon]) => [cart.join(" + "), method, coupon, cart])))("%s, %s, coupon %s", async (_l, paymentMethod, coupon, cart) => {
    const items = lines(cart);
    await PaymentRequest.create({
      code: "abc123", customerName: "A", contactNumber: "9876543210", paymentMethod, amount: 1, expiresAt: new Date(Date.now() + 1800000),
      items: items.map((i) => ({ productId: i.productId, productSnapshot: { productName: i.productId, quantity: i.quantity, priceAtPurchase: CATALOGUE[i.productId][i.sku], selectedVariant: i.sku, variantSku: i.sku } })),
    });
    const { giftChoices } = await svc.getPayPage("abc123");
    // The last design on offer, not the default one.
    const gifts = giftChoices.map((g) => ({ promotionId: g.promotionId, productId: g.productId, sku: g.options.at(-1).sku }));
    await svc.startPayment("abc123", { name: "A", mobile: "9876543210", email: "a@example.com", line1: "1 MG Road", city: "Pune", state: "Maharashtra", pincode: "411001", coupon, gifts });
    const onLink = summary(await Order.findOne().lean());
    await Order.deleteMany({});

    const body = {
      items: items.map((i) => ({ productId: i.productId, sku: i.sku, variant: i.sku, quantity: i.quantity })),
      guestInfo: { name: "A", email: "a@example.com", mobile: "9876543210" }, deliveryAddress: { formattedAddress: "1 MG Road", pinCode: "411001", state: "Maharashtra" },
      paymentMethod, couponCode: coupon || undefined, claimedGifts: gifts.map((g) => ({ promotionId: g.promotionId, productId: g.productId, variantSku: g.sku, quantity: 1 })),
    };
    await new Promise((resolve, reject) => {
      const res = { status: () => res, json: resolve };
      guest({ body, headers: {}, ip: "1.1.1.1" }, res, reject);
    });
    expect(onLink).toEqual(summary(await Order.findOne().lean()));
  });
});
