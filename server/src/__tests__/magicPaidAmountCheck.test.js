import { describe, it, expect, jest, beforeAll, beforeEach } from "@jest/globals";

// Magic: the webhook records whatever Razorpay says was paid. The check only COMPARES that with what the order should
// have cost (created amount + shipping - Razorpay promotion) and alerts on a difference above ₹1. It must never change
// the payment, never stop the order becoming PAID, and never alert twice for one payment.
const rpOrders = {};
jest.unstable_mockModule("../services/rp.payement.service.js", () => ({
  razorpayCreateOrderService: async () => ({ data: { id: "order_x" } }),
  razorpayFetchOrderService: async (id) => rpOrders[id],
}));
jest.unstable_mockModule("../services/email.service.js", () => ({
  sendEmail: jest.fn(), sendEmailWithRetry: jest.fn(), sendOTP: jest.fn(), sendWelcomeEmail: jest.fn(),
  sendOrderConfirmation: jest.fn(async () => ({})), sendPaymentReceipt: jest.fn(async () => ({})),
  sendGuestAccountCreatedEmail: jest.fn(async () => ({})), sendOrderStatusUpdate: jest.fn(), sendEmailCommunityService: jest.fn(),
}));
const sendAlert = jest.fn(async () => ({ success: true }));
jest.unstable_mockModule("../utils/alertSystem.js", () => ({ default: sendAlert }));

let Order, fulfilCapturedPayment, checkMagicPaidAmount, magicMismatchMessage;
beforeAll(async () => {
  ({ default: Order } = await import("../model/order.model.js"));
  ({ fulfilCapturedPayment } = await import("../controller/rp.payment.controller.js"));
  ({ checkMagicPaidAmount, magicMismatchMessage } = await import("../utils/magicPaidAmount.util.js"));
});
beforeEach(() => sendAlert.mockClear());

const address = { fullName: "Raj", mobileNumber: "9999999999", addressLine1: "1 Road", city: "Faridabad", state: "Haryana", pinCode: 121004 };
const seed = async (id, extra = {}) => {
  await Order.collection.insertOne({
    orderId: `o-${id}`, userId: "user_1", userEmail: "raj@example.com", isMagicOrder: true, status: "CREATED", paymentMethod: "PREPAID",
    amount: 1499, payment: { razorpayOrderId: `order_${id}` }, deliveryAddress: address,
    items: [{ productId: "kat", productSnapshot: { productName: "Katana", quantity: 1, priceAtPurchase: 1499, productImg: "x.jpg" } }],
    coupon: { couponCodeId: null, couponCodeName: null, discountAmount: 0, isApplied: false },
    ...extra,
  });
  return Order.findOne({ orderId: `o-${id}` });
};
const pay = (id, rupees) => ({ id: `pay_${id}`, order_id: `order_${id}`, amount: Math.round(rupees * 100), status: "captured", method: "upi" });
const run = async (id, rupees, rp = {}, extra = {}) => {
  rpOrders[`order_${id}`] = { shipping_fee: 14900, promotions: [], customer_details: null, ...rp };
  const order = await seed(id, extra);
  await fulfilCapturedPayment(order, pay(id, rupees)).catch(() => {});
  return Order.findOne({ orderId: `o-${id}` }).lean();
};

describe("checkMagicPaidAmount (the arithmetic)", () => {
  it("expected = created + shipping - promotion; ₹1 of rounding is fine", () => {
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, paidRupees: 1648 })).toMatchObject({ checked: true, mismatch: false, expected: 1648, diff: 0 });
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, promotionRupees: 150, paidRupees: 1498 }).mismatch).toBe(false);
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, paidRupees: 1649 }).mismatch).toBe(false);
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, paidRupees: 1647 }).mismatch).toBe(false);
  });
  it("flags more than ₹1 either way, with the direction", () => {
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, paidRupees: 1650 })).toMatchObject({ mismatch: true, direction: "MORE", diff: 2 });
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, paidRupees: 1300 })).toMatchObject({ mismatch: true, direction: "LESS", diff: -348 });
  });
  it("does not judge what it cannot read", () => {
    expect(checkMagicPaidAmount({ amountAtCreate: 0, paidRupees: 1000 }).checked).toBe(false);
    expect(checkMagicPaidAmount({ amountAtCreate: 1499, paidRupees: 0 }).mismatch).toBe(false);
    expect(checkMagicPaidAmount({ amountAtCreate: undefined, paidRupees: 1000 }).mismatch).toBe(false);
    expect(checkMagicPaidAmount({ amountAtCreate: NaN, paidRupees: NaN }).mismatch).toBe(false);
  });
  it("the alert text carries the order and the numbers but no customer details", () => {
    const result = checkMagicPaidAmount({ amountAtCreate: 1499, shippingFeeRupees: 149, paidRupees: 1300 });
    const text = magicMismatchMessage({ orderId: "o-1", razorpayOrderId: "order_1", amountAtCreate: 1499, shippingFeeRupees: 149, promotionRupees: 0, paidRupees: 1300, result });
    expect(text).toContain("o-1");
    expect(text).toContain("₹1300");
    expect(text).toContain("LESS");
    expect(text).toContain("coupon");
    expect(text).not.toMatch(/@|9999999999/);
  });
});

describe("Magic webhook: paid-amount check", () => {
  it("paid exactly what was expected: no alert, amount recorded as before", async () => {
    const o = await run("ok", 1648);
    expect(o.amount).toBe(1648);
    expect(sendAlert).not.toHaveBeenCalled();
  });

  it("a coupon applied inside Magic that Razorpay echoes: no alert", async () => {
    const o = await run("coupon", 1498, { promotions: [{ code: "UNDIWALI150", value: 15000, reference_id: "r" }] });
    expect(o.amount).toBe(1498);
    expect(sendAlert).not.toHaveBeenCalled();
  });

  it("₹1 rounding: no alert", async () => {
    await run("round", 1649);
    expect(sendAlert).not.toHaveBeenCalled();
  });

  it("paid MORE than expected: one alert, and the payment is still accepted and recorded", async () => {
    const o = await run("more", 1900);
    expect(sendAlert).toHaveBeenCalledTimes(1);
    expect(sendAlert.mock.calls[0][0]).toContain("MORE");
    expect(sendAlert.mock.calls[0][0]).toContain("o-more");
    expect(o.amount).toBe(1900); // the order records what Razorpay says was paid, exactly as before
    expect(o.status).toBe("PAID");
  });

  it("paid LESS than expected: one alert, order still PAID", async () => {
    const o = await run("less", 1300);
    expect(sendAlert).toHaveBeenCalledTimes(1);
    expect(sendAlert.mock.calls[0][0]).toContain("LESS");
    expect(o.status).toBe("PAID");
    expect(o.amount).toBe(1300);
  });

  it("a second webhook for the same payment does not alert again", async () => {
    rpOrders.order_twice = { shipping_fee: 14900, promotions: [], customer_details: null };
    const order = await seed("twice");
    await fulfilCapturedPayment(order, pay("twice", 1900)).catch(() => {});
    const again = await Order.findOne({ orderId: "o-twice" });
    await fulfilCapturedPayment(again, pay("twice", 1900)).catch(() => {});
    expect(sendAlert).toHaveBeenCalledTimes(1);
  });

  it("the alert channel failing (rejecting or throwing) cannot stop the order becoming PAID", async () => {
    sendAlert.mockRejectedValueOnce(new Error("zoho down"));
    expect((await run("rej", 1900)).status).toBe("PAID");
    sendAlert.mockImplementationOnce(() => { throw new Error("sync boom"); });
    expect((await run("thr", 1900)).status).toBe("PAID");
  });

  it("an order with an unreadable promotions field is still processed", async () => {
    const o = await run("weird", 1648, { promotions: "nonsense" });
    expect(o.amount).toBe(1648);
    expect(o.status).toBe("PAID");
  });
});
