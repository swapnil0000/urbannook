import { describe, it, expect, jest, beforeAll, beforeEach } from "@jest/globals";

// Team payment links: one normal order per link, open for 30 minutes, and paid only
// when the order itself is paid (the webhook's job). Razorpay is stubbed.
process.env.RP_KEY_ID = "rzp_test_x";

let created = 0;
const charged = [];
jest.unstable_mockModule("../modules/payment/rp.payement.service.js", () => ({
  razorpayFetchOrderPaymentsService: async () => [],
  razorpayCreateOrderService: async (amount) => { charged.push(amount); return { data: { id: `order_link_${++created}` } }; },
  razorpayFetchOrderService: async () => null,
  razorpayCreatePaymentLinkService: async () => null,
  razorpayFetchPaymentLinkService: async () => null,
  razorpayRefundPaymentService: async () => null,
}));

let PaymentRequest, Order, Coupon, Product, Promotion, svc;
beforeAll(async () => {
  PaymentRequest = (await import("../modules/payment/paymentRequest.model.js")).default;
  Order = (await import("../modules/order/order.model.js")).default;
  Coupon = (await import("../modules/promotion/coupon.model.js")).default;
  Product = (await import("../modules/catalog/product.model.js")).default;
  Promotion = (await import("../modules/promotion/promotion.model.js")).default;
  svc = await import("../modules/payment/paymentRequest.service.js");
});

beforeEach(() => Product.collection.insertOne({ productId: "P1", uiProductId: "P1", productName: "Lamp", productStatus: "in_stock", variantDetails: [] }));

const link = (over = {}) => PaymentRequest.create({
  code: "abc123", customerName: "Aarav", contactNumber: "9876543210",
  items: [{ productId: "P1", productSnapshot: { productName: "Lamp", quantity: 2, priceAtPurchase: 500 } }],
  amount: 1000, expiresAt: new Date(Date.now() + 30 * 60 * 1000), ...over,
});
const FORM = { name: "Aarav S", mobile: "+91 98765 43211", email: "aarav@example.com", line1: "12, MG Road", line2: "", city: "Pune", state: "Maharashtra", pincode: "411001" };

describe("payment links", () => {
  it("creates one normal order per link, with the customer's edits", async () => {
    await link();
    const first = await svc.startPayment("abc123", FORM);
    const second = await svc.startPayment("abc123", { ...FORM, line1: "14, MG Road" });
    expect(second.razorpayOrderId).toBe(first.razorpayOrderId);
    expect(first.amount).toBe(114900); // 1000 + 149 delivery
    const orders = await Order.find().lean();
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ status: "CREATED", orderSource: "PAYMENT_LINK", paymentMethod: "PREPAID", amount: 1149, userMobile: "9876543211" });
    expect(orders[0].deliveryAddress).toMatchObject({ pinCode: 411001, formattedAddress: "14, MG Road, Pune, Maharashtra, 411001" });
  });

  it("takes a coupon off the total, checked on the server, and locks it once payment starts", async () => {
    await Coupon.collection.insertOne({ couponId: "c1", code: "SAVE10", isActive: true, isArchived: false, isTest: false, discountType: "PERCENTAGE", discountValue: 10, scope: "PUBLIC", usageCount: 0 });
    await link();
    expect(await svc.quote("abc123", { coupon: "save10" })).toEqual({ coupon: "SAVE10", discount: 100, shipping: 149, codFee: 0, amount: 1049, payNow: 1049, added: [], offers: [], gifts: [], giftChoices: [], nextOffers: [], coupons: [{ code: "SAVE10", title: "10% OFF", saving: 100, missing: 0, minimum: 0, endsAt: null }], couponClash: [] });
    await expect(svc.quote("abc123", { coupon: "nope" })).rejects.toThrow("Invalid or inactive");
    expect((await svc.startPayment("abc123", { ...FORM, coupon: "save10" })).amount).toBe(104900);
    expect((await Order.findOne().lean())).toMatchObject({ amount: 1049, coupon: { couponCodeName: "SAVE10", discountAmount: 100, isApplied: true } });
    expect(await svc.getPayPage("abc123")).toMatchObject({ amount: 1049, shipping: 149, coupon: "SAVE10", locked: true });
    expect((await svc.startPayment("abc123", FORM)).amount).toBe(104900);
    await expect(svc.startPayment("abc123", { ...FORM, coupon: "OTHER" })).rejects.toThrow("cannot be changed");
    await expect(svc.startPayment("abc123", { ...FORM, mobile: "9000000000" })).rejects.toThrow("ending 3211");
  });

  it("adds the customer's extra products at catalogue price, and fixes them once payment starts", async () => {
    await Product.collection.insertOne({ productId: "P2", productName: "Katana", productImg: "k.webp", productStatus: "in_stock", variantDetails: [{ sku: "K-RED", variantName: "Red", variantPrice: 300, variantQuantity: 3 }] });
    await link();
    const items = [{ productId: "P2", sku: "K-RED", quantity: 2, price: 1 }];
    expect(await svc.quote("abc123", { items })).toMatchObject({ amount: 1749, added: [{ name: "Katana", price: 300, quantity: 2 }] });
    await expect(svc.quote("abc123", { items: [{ productId: "P2", sku: "K-RED", quantity: 4 }] })).rejects.toThrow("in stock");
    await expect(svc.quote("abc123", { items: [{ productId: "NOPE", quantity: 1 }] })).rejects.toThrow("no longer available");
    expect((await svc.startPayment("abc123", { ...FORM, items })).amount).toBe(174900);
    expect((await Order.findOne().lean()).items.map((i) => i.productId)).toEqual(["P1", "P2"]);
    expect((await svc.startPayment("abc123", { ...FORM, items })).amount).toBe(174900);
    await expect(svc.startPayment("abc123", { ...FORM, items: [{ productId: "P2", sku: "K-RED", quantity: 1 }] })).rejects.toThrow("cannot be changed");
  });

  it("cannot get past stock or design choice on added items", async () => {
    await Product.collection.insertOne({ productId: "P3", productName: "Sword", productStatus: "in_stock", variantDetails: [{ sku: "S-RED", variantName: "Red", variantPrice: 300, variantQuantity: 3 }, { sku: "S-BLUE", variantName: "Blue", variantPrice: 200 }] });
    await link({ items: [{ productId: "P3", productSnapshot: { productName: "Sword", quantity: 2, priceAtPurchase: 100, variantSku: "S-RED", selectedVariant: "Red" } }], amount: 200 });
    const ask = (items) => svc.quote("abc123", { items });
    await expect(ask([{ productId: "P3", quantity: 1 }])).rejects.toThrow("Choose a design");
    await expect(ask([{ productId: "P3", sku: "S-RED", quantity: 2 }])).rejects.toThrow("in stock"); // team already has 2 of 3
    await expect(ask([{ productId: "P3", sku: "x1", variant: "Red", quantity: 1 }, { productId: "P3", sku: "x2", variant: "Red", quantity: 1 }])).rejects.toThrow("in stock");
    expect(await ask([{ productId: "P3", sku: "S-RED", quantity: 1 }])).toMatchObject({ shipping: 99, amount: 599 });
  });

  it("charges delivery as a website order does, and keeps it on the order", async () => {
    await link({ items: [{ productId: "P1", productSnapshot: { productName: "Lamp", quantity: 1, priceAtPurchase: 500 } }], amount: 500 });
    expect(await svc.getPayPage("abc123")).toMatchObject({ shipping: 99, amount: 599, payNow: 599 });
    await Promotion.collection.insertOne({ isActive: true, rewards: [{ type: "free_shipping" }], conditionTree: { field: "cartSubtotal", operator: "gte", value: 400 } });
    expect(await svc.getPayPage("abc123")).toMatchObject({ shipping: 0, amount: 500 });
    await Promotion.collection.deleteMany({});
    await svc.startPayment("abc123", FORM);
    const order = await Order.findOne().lean();
    expect(order).toMatchObject({ amount: 599, freeShippingUnlocked: false, shippingInfo: { amount: 99 } });
    expect(order.items[0].productSnapshot.shipping).toBe("99");
  });

  it("applies website offers, gives the free item, and leaves a marked line out", async () => {
    await Product.collection.insertMany([
      { productId: "K1", uiProductId: "K1", productName: "LED Katana", productStatus: "in_stock", variantDetails: [{ sku: "K", variantName: "Red", variantPrice: 2000 }] },
      { productId: "S1", uiProductId: "S1", productName: "Stand", productStatus: "in_stock", variantDetails: [{ sku: "S", variantName: "Std", variantPrice: 500 }] },
    ]);
    await Promotion.collection.insertOne({ promotionType: "free_gift", name: "Free stand", isActive: true, startsAt: null, endsAt: null, conditionTree: { field: "product", productId: "K1", minQuantity: 1 }, rewards: [{ type: "free_product", targetProductId: "S1" }] });
    const line = { productId: "K1", productSnapshot: { productName: "LED Katana", quantity: 1, priceAtPurchase: 2000, selectedVariant: "Red", variantSku: "K" } };
    await link({ items: [line], amount: 2000 });
    expect(await svc.getPayPage("abc123")).toMatchObject({ amount: 2149, offers: [{ name: "Free stand" }], gifts: [{ name: "Stand", price: 0 }] });
    await svc.startPayment("abc123", FORM);
    const order = await Order.findOne().lean();
    expect(order.items.map((i) => [i.productId, i.productSnapshot.priceAtPurchase, i.productSnapshot.lineType])).toEqual([["K1", 2000, "PAID"], ["S1", 0, "FREE_GIFT"]]);
    expect(order.appliedPromotions[0]).toMatchObject({ name: "Free stand" });
    expect((await svc.startPayment("abc123", { ...FORM, items: [] })).razorpayOrderId).toBeTruthy(); // the gift is not a changed item
    expect((await svc.getPayPage("abc123")).items).toHaveLength(1);

    // A ticked stand line gets no second stand free, and a sold-out gift is not called applied.
    const stand = { productId: "S1", noOffers: true, productSnapshot: { productName: "Stand", quantity: 1, priceAtPurchase: 300, selectedVariant: "Std", variantSku: "S" } };
    await PaymentRequest.deleteMany({});
    await link({ items: [line, stand], amount: 2300 });
    expect(await svc.getPayPage("abc123")).toMatchObject({ gifts: [], offers: [] });
    await Product.updateOne({ productId: "S1" }, { $set: { "variantDetails.0.variantOutOfStock": true } });
    await PaymentRequest.deleteMany({});
    await link({ items: [line], amount: 2000 });
    expect(await svc.getPayPage("abc123")).toMatchObject({ gifts: [], offers: [], amount: 2149 });
    expect(await svc.startPayment("abc123", FORM)).toMatchObject({ total: 2149 });

    await Order.deleteMany({});
    await PaymentRequest.deleteMany({});
    await link({ code: "abc123", items: [{ ...line, noOffers: true }], amount: 2000 });
    expect(await svc.getPayPage("abc123")).toMatchObject({ offers: [], gifts: [] });
    await Promotion.collection.deleteMany({});
  });

  it("lets the customer choose the design of a choose-any-one gift, as on the website", async () => {
    const v = (sku, variantQuantity) => ({ sku, variantName: sku, variantPrice: 300, variantQuantity });
    await Product.collection.insertOne({ productId: "G1", uiProductId: "G1", productName: "Kunai", productStatus: "in_stock", variantDetails: [v("A", 0), v("B", 5), v("C", 5)] });
    const { insertedId } = await Promotion.collection.insertOne({ promotionType: "free_gift", name: "Any Kunai free", isActive: true, startsAt: null, endsAt: null, conditionTree: { field: "product", productId: "G1", minQuantity: 2 }, rewards: [{ type: "free_product", targetProductId: "G1", chooseVariant: true }] });
    await link({ items: [{ productId: "G1", productSnapshot: { productName: "Kunai", quantity: 2, priceAtPurchase: 300, selectedVariant: "B", variantSku: "B" } }], amount: 600 });
    const page = await svc.getPayPage("abc123");
    expect(page).toMatchObject({ amount: 699, gifts: [{ variant: "B" }], giftChoices: [{ sku: "B", options: [{ sku: "B" }, { sku: "C" }] }] });
    const pick = (sku) => ({ gifts: [{ promotionId: String(insertedId), productId: "G1", sku }] });
    expect(await svc.quote("abc123", pick("C"))).toMatchObject({ amount: 699, gifts: [{ variant: "C", price: 0 }] });
    const shown = (variant) => ({ shownGifts: [{ productId: "G1", variant, quantity: 1 }] });
    await expect(svc.startPayment("abc123", { ...FORM, ...pick("A"), ...shown("A") })).rejects.toThrow("no longer available");
    await Promotion.updateOne({ _id: insertedId }, { $set: { isActive: false } }); // the offer ended: the total is the same, the gift is gone
    await expect(svc.startPayment("abc123", { ...FORM, ...pick("C"), ...shown("C") })).rejects.toThrow("no longer available");
    expect(await Order.countDocuments()).toBe(0);
    await Promotion.updateOne({ _id: insertedId }, { $set: { isActive: true } });
    expect((await svc.startPayment("abc123", { ...FORM, ...pick("C"), ...shown("C") })).amount).toBe(69900);
    expect((await Order.findOne().lean()).items.map((i) => [i.productSnapshot.variantSku, i.productSnapshot.priceAtPurchase, i.productSnapshot.quantity])).toEqual([["B", 300, 2], ["C", 0, 1]]);
    await expect(svc.startPayment("abc123", { ...FORM, ...pick("B"), ...shown("B") })).rejects.toThrow("cannot be changed");
    expect((await svc.startPayment("abc123", { ...FORM, ...pick("C") })).amount).toBe(69900);
    await Promotion.collection.deleteMany({});
  });

  it("needs name, mobile, email and address, and hands email and address to Razorpay", async () => {
    await link();
    const first = await svc.startPayment("abc123", { ...FORM, email: " Asha@Example.com " }, {});
    expect(first.email).toBe("asha@example.com");
    expect(first.notes).toMatchObject({ pinCode: FORM.pincode, address: expect.stringContaining(FORM.line1) });
    expect((await Order.findOne().lean()).guestInfo.email).toBe("asha@example.com");
    for (const [field, message] of [["name", "name"], ["mobile", "mobile"], ["email", "valid email"], ["line1", "address"], ["city", "city"], ["state", "state"], ["pincode", "pincode"]]) {
      await expect(svc.startPayment("abc123", { ...FORM, [field]: "  " }, {})).rejects.toThrow(message);
    }
    await expect(svc.startPayment("abc123", { ...FORM, email: "nope" }, {})).rejects.toThrow("valid email");
  });

  it("does not turn a mistyped mobile into another number", () => {
    expect(svc.readPayForm({ ...FORM, mobile: "09876543210" }).mobile).toBe("9876543210");
    expect(() => svc.readPayForm({ ...FORM, mobile: "98765432101" })).toThrow("10-digit");
  });

  it("lets the customer change the team's items: the total follows, and is fixed once payment starts", async () => {
    const line = (id, price, quantity) => ({ productId: id, productSnapshot: { productName: id, selectedVariant: "Red", variantSku: `${id}-R`, quantity, priceAtPurchase: price } });
    await Product.collection.insertOne({ productId: "E1", uiProductId: "E1", productName: "E1", productStatus: "in_stock", variantDetails: [{ variantName: "Red", sku: "E1-R", variantPrice: 999, variantQuantity: 3 }] });
    await link({ items: [line("E1", 500, 1), line("CUS-UN-1", 300, 1)], amount: 800 });
    expect((await svc.getPayPage("abc123")).amount).toBe(899); // 800 + 99
    expect((await svc.quote("abc123", { quantities: [3, 0] })).amount).toBe(1649); // the link's price, 1500 + 149
    expect((await svc.quote("abc123", { quantities: [0, 2] })).amount).toBe(699); // a custom item has no stock to check
    await expect(svc.quote("abc123", { quantities: [4, 0] })).rejects.toThrow("in stock");
    await expect(svc.quote("abc123", { quantities: [0, 0] })).rejects.toThrow("at least one");
    for (const quantities of [[1], [-1, 1], [1.5, 1], ["2", 1], [1, 11]]) await expect(svc.quote("abc123", { quantities })).rejects.toThrow();
    expect((await svc.startPayment("abc123", { ...FORM, items: [], quantities: [3, 0] })).amount).toBe(164900);
    expect((await Order.findOne().lean()).items.map((i) => [i.productId, i.productSnapshot.quantity])).toEqual([["E1", 3]]);
    expect((await svc.getPayPage("abc123")).items).toMatchObject([{ productId: "E1", quantity: 3 }]);
    expect((await svc.startPayment("abc123", { ...FORM, items: [], quantities: [3, 0] })).amount).toBe(164900);
    await expect(svc.startPayment("abc123", { ...FORM, items: [] })).rejects.toThrow("cannot be changed");
  });

  it("lists the public coupons: usable ones with the saving, then what is missing for the rest", async () => {
    const coupon = (code, more) => ({ couponId: code, code, isActive: true, isArchived: false, isTest: false, discountType: "FLAT", discountValue: 100, minCartValue: 0, scope: "PUBLIC", usageCount: 0, maxUsesPerUser: 1, ...more });
    await Coupon.collection.insertMany([
      coupon("BIG", { minCartValue: 5000, discountValue: 500 }), coupon("NOW"), coupon("BEST", { discountValue: 150 }),
      coupon("HIDDEN", { isHidden: true }), coupon("MEMBER", { audience: "MEMBERS_ONLY" }), coupon("MINE", { scope: "TARGETED" }), coupon("TEST", { isTest: true }),
      coupon("PAUSED", { isActive: false }), coupon("OLD", { validUntil: new Date(Date.now() - 1000) }), coupon("GONE", { maxTotalUses: 1, usageCount: 1 }), coupon("LAMP", { eligibleProductIds: ["OTHER"] }),
    ]);
    await link({ amount: 1000 });
    const { coupons } = await svc.getPayPage("abc123");
    expect(coupons.map((c) => [c.code, c.saving, c.missing])).toEqual([["BEST", 150, 0], ["NOW", 100, 0], ["BIG", 0, 4000]]);
    expect((await svc.quote("abc123", { coupon: "BEST" }))).toMatchObject({ coupon: "BEST", discount: 150 });
  });

  it("refuses at Pay what the website refuses: a sold-out item", async () => {
    await Product.collection.insertOne({ productId: "P4", uiProductId: "P4", productName: "Sword", productStatus: "in_stock", variantDetails: [{ sku: "R", variantName: "Red", variantPrice: 500, variantQuantity: 2 }] });
    await link({ items: [{ productId: "P4", productSnapshot: { productName: "Sword", quantity: 2, priceAtPurchase: 500, selectedVariant: "Red", variantSku: "R" } }] });
    const stock = (n) => Product.updateOne({ productId: "P4" }, { $set: { "variantDetails.0.variantQuantity": n } });
    await stock(1);
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("1 left");
    await stock(0);
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("out of stock");
    expect(await Order.countDocuments()).toBe(0);
    await stock(2);
    await svc.startPayment("abc123", FORM);
    await stock(0); // sold while the first payment attempt failed
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("new link");
  });

  it("frees a link whose order was never written, but not while Pay is being started", async () => {
    await link({ orderId: "never-written" });
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("already being started");
    await PaymentRequest.collection.updateOne({ code: "abc123" }, { $set: { updatedAt: new Date(Date.now() - 2 * 60 * 1000) } });
    expect(await svc.getPayPage("abc123")).toMatchObject({ status: "PENDING", locked: false });
    expect((await svc.quote("abc123", { quantities: [1] })).amount).toBe(599);
    expect((await svc.startPayment("abc123", FORM)).total).toBe(1149);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("stops at a total the customer has not seen, with the cart still open", async () => {
    await link();
    await expect(svc.startPayment("abc123", { ...FORM, shownTotal: 1000 })).rejects.toThrow("now ₹1,149");
    expect(await Order.countDocuments()).toBe(0);
    expect((await svc.quote("abc123", { quantities: [1] })).amount).toBe(599);
    expect((await svc.startPayment("abc123", { ...FORM, shownTotal: 1149 })).total).toBe(1149);
    await PaymentRequest.updateOne({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    await expect(svc.quote("abc123", {})).rejects.toThrow("expired");
  });

  it("does not let the customer take more of an item given free, or swap one custom item for another", async () => {
    const custom = (productName, priceAtPurchase) => ({ productId: "CUS-UN-1", productSnapshot: { productName, quantity: 1, priceAtPurchase } });
    await link({ items: [custom("Lamp", 500), custom("Goodwill stand", 0), custom("Frame", 500)], amount: 1000 });
    await expect(svc.quote("abc123", { quantities: [1, 2, 1] })).rejects.toThrow("free item");
    expect((await svc.quote("abc123", { quantities: [2, 1, 0] })).amount).toBe(1149);
    await svc.startPayment("abc123", { ...FORM, quantities: [1, 1, 0] });
    await expect(svc.startPayment("abc123", { ...FORM, quantities: [0, 1, 1] })).rejects.toThrow("cannot be changed");
  });

  it("COD charges only the advance online", async () => {
    await link({ paymentMethod: "COD" });
    expect((await svc.startPayment("abc123", FORM)).amount).toBe(29800);
    expect(charged.at(-1)).toBe(29800);
    expect((await Order.findOne().lean()).codDetails).toMatchObject({ partialAmountPaid: 298, remainingAmount: 900, codFee: 49 });
  });

  it("is completed only when the order is paid, and then shows nothing about the customer", async () => {
    await link();
    await svc.startPayment("abc123", FORM);
    await Order.updateOne({}, { status: "FAILED" });
    expect(await svc.getPayPage("abc123")).toMatchObject({ status: "PENDING", lastPaymentFailed: true });
    await Order.updateOne({}, { status: "PAID" });
    const { orderId } = await Order.findOne().lean();
    expect(await svc.getPayPage("abc123")).toEqual({ status: "PAID", orderId });
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("already paid");
  });

  it("stops after 30 minutes or a cancel", async () => {
    await link({ expiresAt: new Date(Date.now() - 1000) });
    expect(await svc.getPayPage("abc123")).toEqual({ status: "EXPIRED", orderId: null });
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("expired");
    await PaymentRequest.updateOne({}, { status: "CANCELLED", expiresAt: new Date(Date.now() + 60000) });
    await expect(svc.startPayment("abc123", FORM)).rejects.toThrow("cancelled");
    expect(await Order.countDocuments()).toBe(0);
  });
});
