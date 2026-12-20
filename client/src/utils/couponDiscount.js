/**
 * What a coupon is worth on a given cart subtotal, client-side.
 *
 * Mirrors the server's calculateDiscount in coupon.code.service.js — the two
 * must agree or a guest sees one number and gets charged another. Shared so the
 * coupon input, the coupon list and the checkout offer block cannot drift apart.
 *
 * Accepts both shapes we hold coupons in: `maxDiscountCap` on coupon documents,
 * `maxDiscount` on the campaign terms returned by /offer/campaign.
 *
 * @returns {number} discount in rupees, 0 when the cart does not qualify
 */
export function calcLocalDiscount(coupon, subtotal) {
  // Same floor the server enforces everywhere: no coupons on carts of ₹99 or less.
  if (!coupon || !subtotal || subtotal <= 99 || subtotal < (coupon.minCartValue || 0)) return 0;

  if (coupon.discountType === 'PERCENTAGE') {
    let amount = Math.floor((subtotal * coupon.discountValue) / 100);
    const cap = coupon.maxDiscountCap ?? coupon.maxDiscount;
    if (cap) amount = Math.min(amount, cap);
    return Math.min(amount, subtotal);
  }

  return Math.min(coupon.discountValue || 0, subtotal);
}

/**
 * Is a guest's already-applied coupon still good for this cart, and what is it worth now?
 * A guest's discount is worked out on the page (the server only re-prices at payment), so it has to be
 * re-checked whenever the cart changes or the page is reopened: otherwise the coupon keeps saying
 * "applied" with a stale amount, or with nothing at all.
 *
 * `coupon` is what the coupon lookup returns for the code (null/undefined = not found).
 * @returns {{ok: true, discount: number} | {ok: false, reason: string}} reason finishes "<CODE> removed - it ..."
 */
export function evaluateGuestCoupon(coupon, subtotal) {
  if (!coupon) return { ok: false, reason: 'is no longer valid' };
  if (coupon.membersOnly) return { ok: false, reason: 'is only for registered members' };
  if (coupon.productGateFailed) return { ok: false, reason: 'needs a specific product in your cart' };
  if (coupon.alreadyUsed) return { ok: false, reason: 'has already been used' };
  const min = coupon.minCartValue || 0;
  if (subtotal < min) return { ok: false, reason: `needs a minimum order of ₹${min.toLocaleString('en-IN')}` };
  const discount = calcLocalDiscount(coupon, subtotal);
  if (discount <= 0) return { ok: false, reason: 'gives no discount on this cart' };
  return { ok: true, discount };
}

export default calcLocalDiscount;
