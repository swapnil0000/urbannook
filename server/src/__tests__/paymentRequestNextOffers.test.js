import { describe, it, expect, beforeAll, beforeEach } from "@jest/globals";

// The pay page tells the customer which offers are on the cart, which are left, and what to add for each.
let PaymentRequest, Product, Promotion, Coupon, svc;
beforeAll(async () => {
  PaymentRequest = (await import("../modules/payment/paymentRequest.model.js")).default;
  Product = (await import("../modules/catalog/product.model.js")).default;
  Promotion = (await import("../modules/promotion/promotion.model.js")).default;
  Coupon = (await import("../modules/promotion/coupon.model.js")).default;
  svc = await import("../modules/payment/paymentRequest.service.js");
});

const product = (id, price, over = {}, variant = {}) => ({
  productId: id, uiProductId: id, productName: id, productStatus: "in_stock", productCategory: "swords", tags: [],
  variantDetails: [{ sku: `${id}-R`, variantName: "Red", variantPrice: price, isActive: true, ...variant }], ...over,
});
const promo = (name, conditionTree, rewards, over = {}) => Promotion.collection.insertOne({
  promotionType: "automatic", name, isActive: true, startsAt: null, endsAt: null, conditionTree, rewards, ...over,
});
const line = (id, price, quantity = 1, over = {}) => ({ productId: id, productSnapshot: { productName: id, quantity, priceAtPurchase: price, selectedVariant: "Red", variantSku: `${id}-R` }, ...over });
const link = (items, over = {}) => PaymentRequest.create({
  code: "abc", customerName: "Aarav", contactNumber: "9876543210", items, amount: 1, expiresAt: new Date(Date.now() + 1800000), ...over,
});
const next = async (body) => (body ? await svc.quote("abc", body) : await svc.getPayPage("abc")).nextOffers;
const katana = (n) => ({ field: "product", productId: "KATANA", minQuantity: n });
const PERCENT = [{ type: "percent_off_order", value: 10 }];

describe("payment link: offers still to get", () => {
  beforeEach(async () => {
    await Promise.all([PaymentRequest, Product, Promotion, Coupon].map((m) => m.deleteMany({})));
    await Product.collection.insertMany([product("KATANA", 1000), product("STAND", 500, { productCategory: "stands" }), product("LAMP", 400, { productCategory: "lamps" })]);
  });

  it("moves an offer from left to applied when the suggested product is added", async () => {
    await promo("Two katanas", katana(2), PERCENT);
    await link([line("KATANA", 1000)]);
    const [offer] = await next();
    expect(offer).toMatchObject({ title: "Two katanas", reward: "10% off", progress: 0.5, coupon: null, replaces: [], products: [{ productId: "KATANA", sku: "KATANA-R", variant: "Red", price: 1000 }] });
    expect(offer.text).toBe("Add 1 more KATANA to unlock this offer.");
    const { productId, sku, variant } = offer.products[0];
    const after = await svc.quote("abc", { items: [{ productId, sku, variant, quantity: 1 }] });
    expect(after).toMatchObject({ offers: [{ name: "Two katanas", saving: 200 }], nextOffers: [] });
  });

  it("says how much more to spend, also for offers on products not in the cart", async () => {
    await promo("Free delivery", { field: "cartSubtotal", operator: "gte", value: 1500 }, [{ type: "free_shipping" }]);
    await promo("Lamp deal", { field: "category", value: "lamps", minQuantity: 1 }, PERCENT);
    await link([line("KATANA", 1000)]);
    const list = await next();
    expect(list.map((o) => o.title)).toEqual(["Free delivery", "Lamp deal"]); // closest first
    expect(list[0]).toMatchObject({ text: "Add ₹500 more to unlock Free Shipping.", products: [] });
    expect(list[1].products.map((p) => p.productId)).toEqual(["LAMP"]);
  });

  it("marks an item the cart already earned free, so the page shows it beside the items", async () => {
    await promo("Stand free", katana(1), [{ type: "percent_off_product", targetProductId: "STAND", value: 100 }]);
    await link([line("KATANA", 1000)]);
    expect((await svc.getPayPage("abc")).nextOffers).toMatchObject([{ title: "Stand free", freePick: true, products: [{ productId: "STAND", offerPrice: 0 }] }]);
    expect(await svc.quote("abc", { items: [{ productId: "STAND", sku: "STAND-R", quantity: 1 }] })).toMatchObject({ offers: [{ saving: 500 }], nextOffers: [] });
  });

  it("offers the discounted product when only that is missing", async () => {
    await promo("Stand at half price", katana(1), [{ type: "percent_off_product", targetProductId: "STAND", value: 50 }]);
    await link([line("KATANA", 1000)]);
    expect(await svc.getPayPage("abc")).toMatchObject({ offers: [], nextOffers: [{ title: "Stand at half price", text: "Add STAND to get 50% off.", products: [{ productId: "STAND", price: 500, offerPrice: 250 }] }] });
    expect(await svc.quote("abc", { items: [{ productId: "STAND", sku: "STAND-R", quantity: 1 }] })).toMatchObject({ offers: [{ saving: 250 }], nextOffers: [] });
  });

  it("leaves out what adding items cannot complete", async () => {
    await promo("Prepaid only", { op: "AND", children: [katana(2), { field: "paymentMethod", value: "prepaid" }] }, PERCENT);
    await promo("Members", { op: "AND", children: [katana(2), { field: "customerType", value: "registered" }] }, PERCENT);
    await promo("Sold out", { field: "product", productId: "GONE", minQuantity: 1 }, PERCENT);
    await promo("Retired design", { field: "product", productId: "OLD", minQuantity: 1 }, PERCENT);
    await Product.collection.insertMany([product("GONE", 100, {}, { variantOutOfStock: true }), product("OLD", 100, {}, { isActive: false })]);
    await link([line("KATANA", 1000)], { paymentMethod: "COD" });
    expect(await next()).toEqual([]);
    await PaymentRequest.updateOne({}, { paymentMethod: "PREPAID" });
    expect((await next()).map((o) => o.title)).toEqual(["Prepaid only"]);
  });

  it("does not suggest an offer the applied one shuts out, and names what an exclusive one replaces", async () => {
    await promo("Now", katana(1), PERCENT, { promotionGroup: "g", priority: 5 });
    await promo("Loses to Now", katana(2), PERCENT, { promotionGroup: "g", priority: 1 });
    await promo("Alone", katana(3), PERCENT, { exclusive: true });
    await link([line("KATANA", 1000)]);
    expect((await next()).map((o) => [o.title, o.replaces])).toEqual([["Alone", ["Now"]]]);
  });

  it("lists a coupon offer only when the coupon works for this customer", async () => {
    await promo("Coupon deal", katana(1), [{ type: "free_shipping" }], { linkedCouponCode: "SAVE50" });
    await link([line("KATANA", 1000)]);
    expect(await next()).toEqual([]); // no such coupon
    await Coupon.collection.insertOne({ couponId: "c1", code: "SAVE50", isActive: true, isArchived: false, discountType: "FLAT", discountValue: 50 });
    expect(await next()).toMatchObject([{ coupon: "SAVE50", text: "Use coupon SAVE50 to get it.", products: [] }]);
    expect(await next({ coupon: "SAVE50" })).toEqual([]);
  });

  it("does not count a line kept out of offers", async () => {
    await promo("Two katanas", katana(2), PERCENT);
    await link([line("KATANA", 700, 5, { noOffers: true })]);
    expect((await next())[0]).toMatchObject({ progress: 0 });
  });
});
