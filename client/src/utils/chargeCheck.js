/**
 * Log-only comparison of what checkout SHOWED with what the server told Razorpay to charge.
 *
 * It only reports (a `charge_mismatch` event); it never blocks, changes or delays a payment, and the shopper sees
 * nothing. The point is to learn how often the two differ before any customer-facing prompt is built.
 *
 * Like for like, per path (the server's charge differs by path):
 *  - Magic:   products + gift wrap - discount. Razorpay adds the shipping fee itself afterwards, so the shipping shown
 *             is NOT part of the amount the order is created at.
 *  - COD:     only the advance is charged online (2x real shipping, capped at the total).
 *  - Prepaid: the whole total shown.
 */
export const CHARGE_TOLERANCE_RUPEES = 1;

export function expectedChargeRupees({ magic, paymentMethod, totalToPay, shippingAmount = 0, codAdvance = 0 }) {
  const total = Number(totalToPay);
  if (!Number.isFinite(total)) return null;
  if (magic) return total - (Number(shippingAmount) || 0);
  if (paymentMethod === 'COD') return Number.isFinite(Number(codAdvance)) ? Number(codAdvance) : null;
  return total;
}

/** null when it cannot be judged; otherwise { mismatch, charged, expected, diff } in rupees. */
export function chargeComparison({ chargedPaise, expectedRupees, tolerance = CHARGE_TOLERANCE_RUPEES }) {
  // Number(null) is 0, which would read as "expected nothing": unknown must stay unknown, never a mismatch.
  if (chargedPaise == null || expectedRupees == null) return null;
  const charged = Number(chargedPaise) / 100;
  const expected = Number(expectedRupees);
  if (!Number.isFinite(charged) || !Number.isFinite(expected) || charged <= 0) return null;
  const diff = Math.round((charged - expected) * 100) / 100;
  return { mismatch: Math.abs(diff) > tolerance, charged, expected, diff };
}

/** Which path the order took, for the event. */
export const chargePath = ({ magic, paymentMethod }) => (magic ? 'magic' : paymentMethod === 'COD' ? 'cod' : 'prepaid');
