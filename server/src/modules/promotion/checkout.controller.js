// API v2 checkout helpers that do not need a signed-in customer (Phase 4b):
// guest cart sync, coupon lookup / offers (optional auth), shipping rate.
// Thin: same services as the deprecated v1 routes, v2 envelope.
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2, sendServiceResultV2 } from "../../shared/utils/apiV2.js";
import { ValidationError } from "../../shared/utils/errors.js";
import { syncGuestCartService } from "../cart/user.cart.service.js";
import { getAllCouponCodeService } from "./coupon.code.service.js";
import { getCouponOffersService } from "./coupon.offers.service.js";
import { getShippingRateOrFallback } from "../shipping/shippingRateFallback.service.js";
import { COD_FEE } from "../order/orderAmount.util.js";

// PUT /api/v2/guest-cart { anonymousId, guestName?, guestEmail?, guestMobile?, items } — data: null.
export const syncGuestCartV2 = asyncHandler(async (req, res) => {
  const { anonymousId, guestName, guestEmail, guestMobile, items } = req.body;
  const result = await syncGuestCartService({ anonymousId, guestName, guestEmail, guestMobile, items });
  return sendServiceResultV2(res, { ...result, data: null });
});

// POST /api/v2/coupons/lookup { code?, items?, email?, mobile? }
// Who is asking comes from the verified session only (optionalAuthGuard);
// guests identify by the email / mobile they typed. items only count for guests.
export const lookupCouponsV2 = asyncHandler(async (req, res) => {
  const { code, items, email, mobile } = req.body || {};
  const cartProductIds = Array.isArray(items) ? items.map((i) => i?.productId).filter(Boolean) : [];
  return sendServiceResultV2(
    res,
    await getAllCouponCodeService({ userId: req.user?.userId, code, cartProductIds, email, mobile }),
  );
});

// GET /api/v2/coupons/offers — guests get public offers, a signed-in customer also members-only ones.
export const couponOffersV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await getCouponOffersService({ userId: req.user?.userId })),
);

// POST /api/v2/shipping/rates { deliveryPinCode, cartItems, cartValue?, paymentType? }
export const shippingRatesV2 = asyncHandler(async (req, res) => {
  const { deliveryPinCode, userPincode, cartItems, paymentType, cartValue } = req.body || {};
  const pincode = deliveryPinCode || userPincode;
  if (!pincode) throw new ValidationError("Pincode is required");
  if (!Array.isArray(cartItems) || cartItems.length === 0) throw new ValidationError("Cart items are required");
  // Same as v1: courier API down quotes the static rate, and the COD fee rides
  // on a COD quote so checkout shows what the order will charge.
  const type = paymentType || "PREPAID";
  const rate = await getShippingRateOrFallback({ pincode, cartItems, cartValue, paymentType: type });
  return sendV2(res, { ...rate, codFee: type === "COD" ? COD_FEE : 0 });
});
