/**
 * The coupons shown on the payment link page: the public ones the website's cart lists for a guest,
 * each with what it takes off this cart, or how much more is needed.
 */
import Coupon from "../promotion/coupon.model.js";
import { advertisableFilter, headlineFor } from "../promotion/coupon.offers.service.js";
import { resolveGuestCoupon } from "../promotion/guestCoupon.service.js";

const MAX_COUPONS = 6;

/** @param {{subtotal: number, productIds: string[], mobile: string, email: string}} cart */
export const buildCoupons = async (cart) => {
  const live = await Coupon.find({ ...advertisableFilter(), audience: { $ne: "MEMBERS_ONLY" } }).sort({ minCartValue: 1 }).limit(30).lean();
  const list = await Promise.all(live.map(async (c) => {
    const missing = Math.max(0, Math.ceil((c.minCartValue || 0) - cart.subtotal));
    try {
      // Too small a cart is shown as "add ₹X more"; any other reason (used, not for these products) leaves it out.
      const { discountAmount } = await resolveGuestCoupon(c.code, { ...cart, subtotal: cart.subtotal + missing });
      return { code: c.code, title: headlineFor(c), saving: missing ? 0 : discountAmount, missing, minimum: c.minCartValue || 0, endsAt: c.validUntil || null };
    } catch {
      return null;
    }
  }));
  return list.filter(Boolean).sort((a, b) => b.saving - a.saving || a.missing - b.missing).slice(0, MAX_COUPONS);
};
