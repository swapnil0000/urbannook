/**
 * Coupon rules for a buyer who is not signed in: guest checkout and the payment
 * link page. Throws a ValidationError with the reason, else returns the discount.
 */
import Coupon from "./coupon.model.js";
import CouponUsage from "./couponUsage.model.js";
import { couponProductGateOk } from "./coupon.code.service.js";
import { ValidationError } from "../../shared/utils/errors.js";

export const resolveGuestCoupon = async (rawCode, { subtotal, productIds, email = "", mobile = "" }) => {
  const cleanMobile = mobile;
  const cleanCode = rawCode.trim().toUpperCase();
  const liveCoupon = await Coupon.findOne({ code: cleanCode, isArchived: false }).lean();

  if (!liveCoupon || !liveCoupon.isActive) {
    throw new ValidationError("Invalid or inactive coupon.");
  }
  // Guests cannot use MEMBERS_ONLY coupons
  if (liveCoupon.audience === "MEMBERS_ONLY") {
    throw new ValidationError("This coupon is only available for registered members. Please sign in to use it.");
  }
  const isValidInternal = liveCoupon.isInternal && liveCoupon.discountType === "INTERNAL_TEST";
  if (liveCoupon.isTest && !isValidInternal) {
    throw new ValidationError("Invalid or inactive coupon.");
  }
  if (liveCoupon.isInternal && !isValidInternal) {
    throw new ValidationError("Invalid or inactive coupon.");
  }
  // Internal test coupons need a signed-in, verified account.
  if (isValidInternal) {
    throw new ValidationError("This coupon is only available to signed-in team members. Please sign in to use it.");
  }
  const now = new Date();
  if (liveCoupon.validFrom && now < new Date(liveCoupon.validFrom)) {
    throw new ValidationError("This coupon is not valid yet.");
  }
  if (liveCoupon.validUntil && now > new Date(liveCoupon.validUntil)) {
    throw new ValidationError("This coupon has expired.");
  }
  // Same global floor as the signed-in apply and Magic: no coupons on carts of ₹99 or less.
  if (subtotal <= 99) {
    throw new ValidationError("Coupons are not applicable on cart values of ₹99 or less.");
  }
  if (subtotal < (liveCoupon.minCartValue || 0)) {
    throw new ValidationError(`Minimum order of ₹${liveCoupon.minCartValue} required for this coupon.`);
  }
  if (liveCoupon.maxTotalUses != null && liveCoupon.usageCount >= liveCoupon.maxTotalUses) {
    throw new ValidationError("This coupon has reached its maximum number of uses.");
  }
  if (!couponProductGateOk(liveCoupon, productIds)) {
    throw new ValidationError("This coupon requires a specific product in your cart.");
  }

  // Per-user limit check (by email + mobile)
  const normMobileCoupon = cleanMobile;
  const identifiers = [email, normMobileCoupon].filter(Boolean);
  if (identifiers.length > 0 && liveCoupon.maxUsesPerUser) {
    const priorUses = await CouponUsage.countDocuments({
      couponId: liveCoupon.couponId,
      reversed: { $ne: true },
      $or: [
        { email },
        { mobile: normMobileCoupon },
      ],
    });
    if (priorUses >= liveCoupon.maxUsesPerUser) {
      throw new ValidationError(
        liveCoupon.maxUsesPerUser === 1
          ? "You have already used this coupon."
          : `You have already used this coupon ${priorUses} time(s) (limit: ${liveCoupon.maxUsesPerUser}).`
      );
    }
  }

  // TARGETED scope: must be in assignedTo list (internal coupons are already rejected above
  // for guests, so this path only handles normal targeted coupons here).
  if (liveCoupon.scope === "TARGETED") {
    const assignment = (liveCoupon.assignedTo || []).find(a => identifiers.includes(a.identifier));
    if (!assignment) {
      throw new ValidationError("This coupon has not been assigned to you.");
    }
    if (assignment.usedAt) {
      throw new ValidationError("Your personal coupon has already been used.");
    }
  }

  let discountAmount;
  if (liveCoupon.discountType === "PERCENTAGE") {
    let d = Math.floor((subtotal * liveCoupon.discountValue) / 100);
    if (liveCoupon.maxDiscountCap) d = Math.min(d, liveCoupon.maxDiscountCap);
    discountAmount = Math.min(d, subtotal);
  } else {
    discountAmount = Math.min(liveCoupon.discountValue || 0, subtotal);
  }
  return { couponCodeId: liveCoupon.couponId, couponCodeName: liveCoupon.code, discountAmount };
};
