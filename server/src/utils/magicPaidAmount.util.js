/**
 * Magic Checkout sanity check on what was actually paid.
 *
 * A Magic order is created at (products - our discounts); Razorpay then adds the shipping fee from our shipping
 * callback and subtracts any coupon the customer applied inside the modal, and charges that. So
 *
 *     expected paid = amount at create + shipping fee - Razorpay promotion value
 *
 * The webhook records whatever Razorpay says was paid. This only compares the two so a surprise is noticed; it never
 * changes the order or the payment. More than ₹1 of difference (rounding) in either direction is a mismatch.
 * Note: if Razorpay does not echo a coupon the customer applied, paid comes out LOWER than expected: the alert says so.
 */
export const MAGIC_PAID_TOLERANCE_RUPEES = 1;

export function checkMagicPaidAmount({ amountAtCreate, shippingFeeRupees = 0, promotionRupees = 0, paidRupees, tolerance = MAGIC_PAID_TOLERANCE_RUPEES }) {
  const created = Number(amountAtCreate);
  const paid = Number(paidRupees);
  if (!Number.isFinite(created) || !Number.isFinite(paid) || created <= 0 || paid <= 0) {
    return { checked: false, mismatch: false, expected: null, diff: null, direction: null };
  }
  const expected = created + (Number(shippingFeeRupees) || 0) - (Number(promotionRupees) || 0);
  const diff = Math.round((paid - expected) * 100) / 100;
  const mismatch = Math.abs(diff) > tolerance;
  return { checked: true, mismatch, expected, diff, direction: !mismatch ? null : diff > 0 ? "MORE" : "LESS" };
}

/** Text for the alert channel. Never includes customer details, only the order and the numbers. */
export function magicMismatchMessage({ orderId, razorpayOrderId, amountAtCreate, shippingFeeRupees, promotionRupees, paidRupees, result }) {
  const lines = [
    "⚠️ MAGIC PAID AMOUNT MISMATCH",
    `Order: ${orderId || "?"} (Razorpay ${razorpayOrderId || "?"})`,
    `Customer paid ₹${paidRupees}, expected ₹${result.expected} (created ₹${amountAtCreate} + shipping ₹${shippingFeeRupees || 0} - promotion ₹${promotionRupees || 0}).`,
    `Difference ${result.diff > 0 ? "+" : ""}₹${result.diff}: the customer paid ${result.direction} than expected.`,
  ];
  if (result.direction === "LESS") lines.push("This also happens when a coupon was applied inside Magic and Razorpay did not return it on the order.");
  lines.push("The payment was accepted and the order is PAID. Please check it.");
  return lines.join("\n");
}
