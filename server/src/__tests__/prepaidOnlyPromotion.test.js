import { describe, it, expect, jest, beforeAll } from "@jest/globals";

// Month-end "Exclusive Flash Sale": ₹100 off every Anime Wooden Katana, as
// admin saved it, run through the real guest checkout (what Razorpay is asked
// to charge and what the order stores), the checkout preview and the PDP.
//  - as saved today (no payment rule): COD and prepaid both get ₹100 off
//  - with { field: "paymentMethod", value: "prepaid" }: only online payment does
//  - `exclusive: true` cancels every other offer in the cart (the free stand)
jest.unstable_mockModule("../modules/payment/rp.payement.service.js", () => ({
  razorpayCreateOrderService: async () => ({ data: { id: `order_${Math.random().toString(36).slice(2)}` } }),
  razorpayFetchOrderService: async () => ({}),
}));
jest.unstable_mockModule("../modules/shipping/shipping.service.js", () => ({
  staticShippingCharge: (v) => (Number(v) >= 1000 ? 149 : 99),
  calculateShippingRate: async ({ cartValue }) => ({ total_charges: Number(cartValue) >= 1000 ? 149 : 99, type: "dynamic" }),
  FALLBACK_SHIPPING_CHARGE: 179,
  isPincodeNotServiceable: (e) => e?.data?.code === "PINCODE_NOT_SERVICEABLE",
}));

const KATANA = "3e23e89b-16ad-42a1-8251-78bd047a84e9";
const STAND = "85fefd4b-4312-48ac-bf81-5662504db252";
const SHIP = 149; // static shipping for carts ≥ ₹1000 (mock above)
const v = (sku, name, price) => ({ sku, variantName: name, variantPrice: price, variantMrp: price + 300, variantQuantity: 50, variantImage: ["x.jpg"] });

const KATANA_LEAF = { field: "product", operator: "gte", value: 0, productId: KATANA, variantSku: "" };
const flashSale = (over = {}) => ({
  name: "Exclusive Flash Sale", promotionType: "order_discount", isActive: true,
  startsAt: new Date(Date.now() - 3600e3), endsAt: new Date(Date.now() + 3 * 864e5),
  stackable: true, exclusive: true, priority: 0, promotionGroup: "", combinesWithCoupons: true,
  maxPromotionsPerOrder: null, maxApplications: null, maxDiscountAmount: null, maxUsesTotal: null, maxUsesPerUser: null, usageCount: 0, linkedCouponCode: "",
  conditionTree: KATANA_LEAF,
  rewards: [{ type: "flat_off_product", targetProductId: KATANA, targetVariantSku: "", targetScope: { value: "" }, label: "", value: 100, discountAllUnits: false, chooseVariant: false }],
  placements: ["pdp", "plp", "cart", "mini_cart", "checkout", "order_confirmation", "order_details", "customer_account"],
  ...over,
});
// the prepaid-only version admin needs to save
const PREPAID_ONLY = { conditionTree: { op: "AND", children: [KATANA_LEAF, { field: "paymentMethod", value: "prepaid" }] } };
const freeStand = {
  name: "Buy 2 Katanas: FREE Stand", promotionType: "automatic", isActive: true, startsAt: null, endsAt: null,
  stackable: true, exclusive: false, priority: 0, promotionGroup: "wooden-stand", linkedCouponCode: "",
  conditionTree: { field: "product", operator: "gte", minQuantity: 2, productId: KATANA, variantSku: "" },
  rewards: [{ type: "percent_off_product", targetProductId: STAND, targetVariantSku: "", value: 100 }],
  placements: ["pdp", "cart", "checkout"],
};

let getCartDisplayController;
let guestCreateOrderController, razorpayCreateOrderController, getCheckoutDisplayController, getProductDisplayController, applyCouponCodeService, Product, Promotion, Order, User, Cart;
beforeAll(async () => {
  ({ guestCreateOrderController, razorpayCreateOrderController } = await import("../modules/payment/rp.payment.controller.js"));
  ({ applyCouponCodeService } = await import("../modules/promotion/coupon.code.service.js"));
  ({ default: User } = await import("../modules/user/user.model.js"));
  ({ default: Cart } = await import("../modules/cart/user.cart.model.js"));
  ({ getCheckoutDisplayController, getProductDisplayController, getCartDisplayController } = await import("../modules/promotion/promotion.controller.js"));
  ({ default: Product } = await import("../modules/catalog/product.model.js"));
  ({ default: Promotion } = await import("../modules/promotion/promotion.model.js"));
  ({ default: Order } = await import("../modules/order/order.model.js"));
});

const seed = async (...promos) => {
  await Product.collection.insertMany([
    { productId: KATANA, uiProductId: "u-k", productName: "Anime Wooden Katana", productStatus: "in_stock", productCategory: "Katana", productSubCategory: "Wooden",
      variantDetails: [v("ANIKATSHUS", "Zoro Shusui Wooden Katana", 1599), v("ANIKATONIS", "Oni Wooden Katana", 1999)] },
    { productId: STAND, uiProductId: "u-s", productName: "Katana Stand", productStatus: "in_stock", productCategory: "Stand", productSubCategory: "Stand",
      variantDetails: [v("STD2", "Double Katana Sword Display Stand", 449)] },
  ]);
  if (promos.length) await Promotion.collection.insertMany(promos);
};
const call = (controller, req) => new Promise((resolve, reject) => {
  const res = { status() { return res; }, json(p) { resolve(p.data); return res; } };
  controller(req, res, reject);
});
const order = async (items, { paymentMethod = "PREPAID", magic = false, appliedOffers } = {}) => {
  const d = await call(guestCreateOrderController, {
    body: {
      items, paymentMethod, ...(magic ? { magic: true } : {}), ...(appliedOffers ? { appliedOffers } : {}),
      guestInfo: { name: "T", email: "t@example.com", mobile: "9999999999" },
      deliveryAddress: { formattedAddress: "addr", pinCode: "560001" },
    },
    headers: {}, ip: "1.1.1.1",
  });
  return Order.findOne({ orderId: d.orderId }).lean();
};
const ZORO = (quantity = 1) => ({ productId: KATANA, quantity, variant: "Zoro Shusui Wooden Katana" });
const STAND_ITEM = { productId: STAND, quantity: 1, variant: "Double Katana Sword Display Stand" };

describe("Exclusive Flash Sale - as saved in admin today (no payment rule)", () => {
  it("prepaid: ₹100 off the katana", async () => {
    await seed(flashSale());
    expect((await order([ZORO()])).amount).toBe(1499 + SHIP);
  });
  it("COD: also ₹100 off (nothing limits it to prepaid yet)", async () => {
    await seed(flashSale());
    const o = await order([ZORO()], { paymentMethod: "COD" });
    expect(o.amount).toBe(1499 + SHIP + o.codDetails.codFee);
  });
  it("exclusive: true cancels the free stand - 2 katanas + stand pays full price for the stand", async () => {
    await seed(flashSale(), freeStand);
    expect((await order([ZORO(2), STAND_ITEM])).amount).toBe(1499 * 2 + 449 + SHIP);
  });
  it("exclusive: false keeps both - ₹100 off each katana and the stand free", async () => {
    await seed(flashSale({ exclusive: false }), freeStand);
    expect((await order([ZORO(2), STAND_ITEM])).amount).toBe(1499 * 2 + 0 + SHIP);
  });
});

describe("Exclusive Flash Sale - prepaid orders only", () => {
  it("prepaid (normal checkout): ₹100 off", async () => {
    await seed(flashSale(PREPAID_ONLY));
    expect((await order([ZORO()])).amount).toBe(1499 + SHIP);
  });
  it("Razorpay Magic is always prepaid: ₹100 off", async () => {
    process.env.MAGIC_CHECKOUT_ENABLED = "true";
    try {
      await seed(flashSale(PREPAID_ONLY));
      expect((await order([ZORO()], { magic: true })).amount).toBe(1499); // Magic: Razorpay adds shipping itself
    } finally {
      delete process.env.MAGIC_CHECKOUT_ENABLED;
    }
  });
  it("COD: full price", async () => {
    await seed(flashSale(PREPAID_ONLY));
    const o = await order([ZORO()], { paymentMethod: "COD" });
    expect(o.amount).toBe(1599 + SHIP + o.codDetails.codFee);
  });

  it("checkout preview matches the charge for each method, and says how much paying online saves", async () => {
    await seed(flashSale(PREPAID_ONLY));
    const items = [{ productId: KATANA, quantity: 1, selectedVariant: "Zoro Shusui Wooden Katana" }];
    const prepaid = await call(getCheckoutDisplayController, { body: { items, subtotal: 1599, paymentMethod: "PREPAID" } });
    const cod = await call(getCheckoutDisplayController, { body: { items, subtotal: 1599, paymentMethod: "COD" } });
    expect([prepaid.pricing.savings, prepaid.pricing.prepaidOnlySavings]).toEqual([100, 100]);
    expect([cod.pricing.savings, cod.pricing.prepaidOnlySavings]).toEqual([0, 100]);
    const promo = (d) => d.promotions.find((p) => p.title === "Exclusive Flash Sale");
    expect(promo(prepaid)).toMatchObject({ applied: true, prepaidOnly: true });
    expect(promo(cod)).toMatchObject({ applied: false, prepaidOnly: true, progressText: "Pay online to get this offer." });
  });

  it("product page offers box: listed and flagged prepaid-only", async () => {
    await seed(flashSale(PREPAID_ONLY));
    const d = await call(getProductDisplayController, { params: { productId: KATANA } });
    expect(d.promotions[0]).toMatchObject({ title: "Exclusive Flash Sale", qualifying: true, prepaidOnly: true });
  });
});

describe("offers that do not limit the payment method are unchanged", () => {
  it("checkout preview: same savings for COD and prepaid, nothing extra for paying online", async () => {
    await seed(flashSale());
    const items = [{ productId: KATANA, quantity: 1, selectedVariant: "Zoro Shusui Wooden Katana" }];
    const cod = await call(getCheckoutDisplayController, { body: { items, subtotal: 1599, paymentMethod: "COD" } });
    expect([cod.pricing.savings, cod.pricing.prepaidOnlySavings]).toEqual([100, 0]);
    expect(cod.promotions.find((p) => p.title === "Exclusive Flash Sale").prepaidOnly).toBe(false);
  });
});

describe("signed in - prepaid orders only", () => {
  const MEMBER = { userId: "u-member", email: "member@gmail.com" };
  const signIn = async () => {
    await User.collection.insertOne({ userId: MEMBER.userId, name: "Member", email: MEMBER.email, mobileNumber: 9876543210 });
    await Cart.collection.insertOne({ userId: MEMBER.userId, products: { [`${KATANA}:Zoro Shusui Wooden Katana`]: { quantity: 1, selectedVariant: "Zoro Shusui Wooden Katana" } } });
  };
  const memberOrder = async (paymentMethod) => {
    const d = await call(razorpayCreateOrderController, {
      user: { userId: MEMBER.userId },
      body: { items: [ZORO()], senderMobile: "9876543210", userEmail: MEMBER.email, deliveryAddress: { formattedAddress: "12 MG Road", pinCode: "560001" }, paymentMethod },
      headers: {}, ip: "1.1.1.1",
    });
    return Order.findOne({ orderId: d.orderId }).lean();
  };

  it("checkout's cart quote is priced for the picked method", async () => {
    await seed(flashSale(PREPAID_ONLY));
    await signIn();
    const quote = async (paymentMethod) => (await applyCouponCodeService({ userId: MEMBER.userId, couponCodeName: "", paymentMethod })).data.summary.subtotal;
    expect(await quote("PREPAID")).toBe(1499);
    expect(await quote("COD")).toBe(1599);
    expect(await quote(undefined)).toBe(1499); // old clients: prepaid, as before
  });

  it("order: prepaid gets ₹100 off, COD pays full price", async () => {
    await seed(flashSale(PREPAID_ONLY));
    await signIn();
    await applyCouponCodeService({ userId: MEMBER.userId, couponCodeName: "" });
    expect((await memberOrder("PREPAID")).amount).toBe(1499 + SHIP);
    const cod = await memberOrder("COD");
    expect(cod.amount).toBe(1599 + SHIP + cod.codDetails.codFee);
  });
});

// The ₹100 is only given after the shopper taps Apply (admin applyMode "manual").
describe("tap-to-apply (applyMode manual)", () => {
  const flashId = async () => String((await Promotion.findOne({ name: "Exclusive Flash Sale" }).lean())._id);
  const cartItems = [{ productId: KATANA, quantity: 1, selectedVariant: "Zoro Shusui Wooden Katana" }];

  it("order without Apply: full price; with Apply: ₹100 off", async () => {
    await seed(flashSale({ applyMode: "manual" }));
    const id = await flashId();
    expect((await order([ZORO()])).amount).toBe(1599 + SHIP);
    expect((await order([ZORO()], { appliedOffers: [id] })).amount).toBe(1499 + SHIP);
  });

  it("cart preview: eligible but not applied until Apply, then applied with the saving", async () => {
    await seed(flashSale({ applyMode: "manual" }));
    const id = await flashId();
    const before = await call(getCartDisplayController, { body: { items: cartItems, subtotal: 1599 } });
    expect(before.promotions.find((p) => p.id === id)).toMatchObject({ applyMode: "manual", qualifying: true, applied: false });
    expect(before.pricing.savings).toBe(0);
    const after = await call(getCartDisplayController, { body: { items: cartItems, subtotal: 1599, appliedOffers: [id] } });
    expect(after.promotions.find((p) => p.id === id)).toMatchObject({ applyMode: "manual", applied: true });
    expect(after.pricing.savings).toBe(100);
  });

  it("checkout preview follows Apply too", async () => {
    await seed(flashSale({ applyMode: "manual" }));
    const id = await flashId();
    const no = await call(getCheckoutDisplayController, { body: { items: cartItems, subtotal: 1599, paymentMethod: "PREPAID" } });
    const yes = await call(getCheckoutDisplayController, { body: { items: cartItems, subtotal: 1599, paymentMethod: "PREPAID", appliedOffers: [id] } });
    expect([no.pricing.savings, yes.pricing.savings]).toEqual([0, 100]);
  });

  it("applied + prepaid-only: COD still pays full price, online gets ₹100 off", async () => {
    await seed(flashSale({ applyMode: "manual", ...PREPAID_ONLY }));
    const id = await flashId();
    const cod = await order([ZORO()], { paymentMethod: "COD", appliedOffers: [id] });
    expect(cod.amount).toBe(1599 + SHIP + cod.codDetails.codFee);
    expect((await order([ZORO()], { appliedOffers: [id] })).amount).toBe(1499 + SHIP);
  });

  it("an id that is not a manual offer changes nothing; an automatic offer needs no Apply", async () => {
    await seed(flashSale());
    expect((await order([ZORO()], { appliedOffers: ["000000000000000000000000"] })).amount).toBe(1499 + SHIP);
  });

  it("signed-in checkout quote follows Apply", async () => {
    await seed(flashSale({ applyMode: "manual" }));
    const id = await flashId();
    await User.collection.insertOne({ userId: "u-m2", name: "M", email: "m2@gmail.com", mobileNumber: 9876500000 });
    await Cart.collection.insertOne({ userId: "u-m2", products: { [`${KATANA}:Zoro Shusui Wooden Katana`]: { quantity: 1, selectedVariant: "Zoro Shusui Wooden Katana" } } });
    const quote = async (appliedOffers) => (await applyCouponCodeService({ userId: "u-m2", couponCodeName: "", appliedOffers })).data.summary.subtotal;
    expect(await quote(undefined)).toBe(1599);
    expect(await quote([id])).toBe(1499);
  });
});
