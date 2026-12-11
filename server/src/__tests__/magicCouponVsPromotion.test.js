import { describe, it, expect, jest, beforeAll } from "@jest/globals";

// Razorpay Magic: a promotion marked "does not combine with coupons" is already inside the order's line items when the
// customer opens the modal, and the modal lets them add a coupon on top. The storefront drops such a promotion when a
// coupon is applied; for Magic the coupon is refused (Apply Promotions) and not listed (Get Promotions) instead.
// Everything else must behave exactly as before: other promotions, no promotions, coupons that were fine.
jest.unstable_mockModule("../services/rp.payement.service.js", () => ({
  razorpayCreateOrderService: async () => ({ data: { id: `order_${Math.random().toString(36).slice(2)}` } }),
  razorpayFetchOrderService: async () => ({}),
}));
jest.unstable_mockModule("../services/shipping.service.js", () => ({
  staticShippingCharge: (v) => (Number(v) >= 1000 ? 149 : 99),
  calculateShippingRate: async ({ cartValue }) => ({ total_charges: Number(cartValue) >= 1000 ? 149 : 99, type: "dynamic" }),
  FALLBACK_SHIPPING_CHARGE: 179,
  isPincodeNotServiceable: (e) => e?.data?.code === "PINCODE_NOT_SERVICEABLE",
}));

const KATANA = "3e23e89b-16ad-42a1-8251-78bd047a84e9";
const STAND = "85fefd4b-4312-48ac-bf81-5662504db252";
const v = (sku, name, price) => ({ sku, variantName: name, variantPrice: price, variantMrp: price + 300, variantQuantity: 50, variantImage: ["x.jpg"] });

const freeStand = (over = {}) => ({
  name: "Buy 2 Katanas: FREE Stand", promotionType: "automatic", isActive: true, startsAt: null, endsAt: null,
  stackable: true, exclusive: false, priority: 0, promotionGroup: "", linkedCouponCode: "", combinesWithCoupons: true,
  conditionTree: { field: "product", operator: "gte", minQuantity: 2, productId: KATANA, variantSku: "" },
  rewards: [{ type: "percent_off_product", targetProductId: STAND, targetVariantSku: "", value: 100 }],
  placements: ["pdp", "cart", "checkout"],
  ...over,
});

let Product, Promotion, Coupon, Order, guestCreateOrderController;
let magicGetPromotionsController, magicApplyPromotionController, findCouponBlockingPromotion, promotionBlocksCoupon;

beforeAll(async () => {
  process.env.MAGIC_CHECKOUT_ENABLED = "true";
  process.env.MAGIC_GET_PROMO_SECRET = "get-secret";
  process.env.MAGIC_APPLY_PROMO_SECRET = "apply-secret";
  delete process.env.MAGIC_CHECKOUT_GUESTS_ONLY;
  ({ default: Product } = await import("../model/product.model.js"));
  ({ default: Promotion } = await import("../model/promotion.model.js"));
  ({ default: Coupon } = await import("../model/coupon.model.js"));
  ({ default: Order } = await import("../model/order.model.js"));
  ({ guestCreateOrderController } = await import("../controller/rp.payment.controller.js"));
  ({ magicGetPromotionsController, magicApplyPromotionController } = await import("../controller/magic.checkout.controller.js"));
  ({ findCouponBlockingPromotion, promotionBlocksCoupon } = await import("../utils/magicPromotions.util.js"));
});

const seed = async (promo) => {
  await Product.collection.insertMany([
    { productId: KATANA, uiProductId: "u-k", productName: "Anime Wooden Katana", productStatus: "in_stock", productCategory: "Katana", productSubCategory: "Wooden",
      variantDetails: [v("ANIKATSHUS", "Zoro Shusui Wooden Katana", 1599)] },
    { productId: STAND, uiProductId: "u-s", productName: "Katana Stand", productStatus: "in_stock", productCategory: "Stand", productSubCategory: "Stand",
      variantDetails: [v("STD2", "Double Katana Sword Display Stand", 449)] },
  ]);
  await Coupon.collection.insertOne({
    couponId: "c-1", code: "SAVE200", discountType: "FLAT", discountValue: 200, minCartValue: 0, scope: "PUBLIC", audience: "EVERYONE",
    isActive: true, isArchived: false, isTest: false, isInternal: false, isHidden: false, usageCount: 0, maxUsesPerUser: 1, assignedTo: [], eligibleProductIds: [],
  });
  if (promo) await Promotion.collection.insertOne(promo);
};
const call = (controller, req) => new Promise((resolve, reject) => {
  const res = { status() { return res; }, json(p) { resolve(p); return res; } };
  controller(req, res, reject);
});
// a guest order already sitting in Razorpay's Magic modal: 2 katanas (+ stand)
const magicOrder = async () => {
  const body = await call(guestCreateOrderController, {
    body: {
      items: [{ productId: KATANA, quantity: 2, variant: "Zoro Shusui Wooden Katana" }, { productId: STAND, quantity: 1, variant: "Double Katana Sword Display Stand" }],
      paymentMethod: "PREPAID", magic: true,
      guestInfo: { name: "T", email: "t@example.com", mobile: "9999999999" },
      deliveryAddress: { formattedAddress: "addr", pinCode: "560001" },
    },
    headers: {}, ip: "1.1.1.1",
  });
  return Order.findOne({ orderId: body.data.orderId }).lean();
};
const callMagic = (ctrl, payload, secret) => new Promise((resolve, reject) => {
  const req = { method: "POST", body: Buffer.from(JSON.stringify(payload)), headers: {}, query: { k: secret } };
  const r = { status() { return r; }, json(b) { resolve(b); return r; } };
  ctrl(req, r, reject);
});
const apply = (orderId, code = "SAVE200") => callMagic(magicApplyPromotionController, { order_id: orderId, code }, "apply-secret");
const sheet = async (orderId) => (await callMagic(magicGetPromotionsController, { order_id: orderId }, "get-secret")).promotions.map((p) => p.code);

describe("Magic coupon vs a promotion that does not combine with coupons", () => {
  it("refuses the coupon, names the offer, and lists no coupons", async () => {
    await seed(freeStand({ combinesWithCoupons: false }));
    const order = await magicOrder();
    expect(order.appliedPromotions.map((p) => p.name)).toEqual(["Buy 2 Katanas: FREE Stand"]); // the offer really is on the order
    const r = await apply(order.orderId);
    expect(r.failure_code).toBe("REQUIREMENT_NOT_MET");
    expect(r.failure_reason).toContain("SAVE200");
    expect(r.failure_reason).toContain("Buy 2 Katanas: FREE Stand");
    expect(await sheet(order.orderId)).toEqual([]);
  });

  it("the offer still blocks after it has ended (the order already carries it)", async () => {
    await seed(freeStand({ combinesWithCoupons: false }));
    const order = await magicOrder();
    await Promotion.collection.updateMany({}, { $set: { endsAt: new Date(Date.now() - 1000) } });
    expect((await apply(order.orderId)).failure_code).toBe("REQUIREMENT_NOT_MET");
  });

  it("an offer that DOES combine with coupons: coupon accepted and listed, as before", async () => {
    await seed(freeStand({ combinesWithCoupons: true }));
    const order = await magicOrder();
    expect(order.appliedPromotions).toHaveLength(1);
    const r = await apply(order.orderId);
    expect(r.failure_code).toBeUndefined();
    expect(await sheet(order.orderId)).toEqual(["SAVE200"]);
  });

  it("no promotion on the order: coupon accepted and listed, as before", async () => {
    await seed(null);
    const order = await magicOrder();
    expect(order.appliedPromotions).toEqual([]);
    expect((await apply(order.orderId)).failure_code).toBeUndefined();
    expect(await sheet(order.orderId)).toEqual(["SAVE200"]);
  });

  it("a coupon-linked promotion is not treated as blocking (the engine's own exception)", async () => {
    expect(promotionBlocksCoupon({ combinesWithCoupons: false, linkedCouponCode: "" })).toBe(true);
    expect(promotionBlocksCoupon({ combinesWithCoupons: false, linkedCouponCode: "UNSAVE" })).toBe(false);
    expect(promotionBlocksCoupon({ combinesWithCoupons: true })).toBe(false);
    expect(promotionBlocksCoupon({})).toBe(false); // flag missing on an old promotion = combines
    expect(promotionBlocksCoupon(null)).toBe(false);
  });

  it("never throws and never blocks on unusable data", async () => {
    expect(await findCouponBlockingPromotion(null)).toBeNull();
    expect(await findCouponBlockingPromotion({})).toBeNull();
    expect(await findCouponBlockingPromotion({ appliedPromotions: [] })).toBeNull();
    expect(await findCouponBlockingPromotion({ appliedPromotions: [{ promotionId: "not-an-object-id" }, { promotionId: undefined }] })).toBeNull();
    expect(await findCouponBlockingPromotion({ appliedPromotions: [{ promotionId: "64b7f0f0f0f0f0f0f0f0f0f0" }] })).toBeNull(); // no such promotion
  });
});
