// DEPRECATED v1 coupon routes. Moved here from routes/coupon.code.route.js
// when the cart got API v2 successors (Phase 4b); kept working for old
// clients, never deleted. Responses unchanged.
// Successors (modules/user/me.routes.js and modules/promotion/checkout.routes.js):
//   POST /coupon/apply  -> POST /api/v2/me/cart/coupon
//   POST /coupon/reveal -> POST /api/v2/me/coupons/reveal
//   POST /coupon/list   -> POST /api/v2/coupons/lookup
//   POST /coupon/offers -> GET  /api/v2/coupons/offers
// noStore and the rate limiters are shared with v2 (same instances, same budget).
import { Router } from "express";
import { authGuardService, optionalAuthGuard } from "../../modules/user/index.js";
import {
  applyCouponCodeController,
  getAllCouponCodeController,
  getCouponOffersController,
  revealCouponCodeController,
} from "../controllers/index.js";
import { couponRevealLimiter, couponLookupLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { noStore } from "../../shared/middleware/noStore.middleware.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const couponCodeRouter = Router();
couponCodeRouter.post(
  "/coupon/apply",
  deprecated("/api/v2/me/cart/coupon"),
  authGuardService("USER"),
  applyCouponCodeController,
);

// optionalAuthGuard: guests get the public list, a signed-in customer also gets members-only
// and personally assigned coupons. Per-user data, so never cached.
couponCodeRouter.post("/coupon/list", deprecated("/api/v2/coupons/lookup"), noStore, couponLookupLimiter, optionalAuthGuard("USER"), getAllCouponCodeController);
couponCodeRouter.post("/coupon/offers", deprecated("/api/v2/coupons/offers"), noStore, optionalAuthGuard("USER"), getCouponOffersController);
couponCodeRouter.post(
  "/coupon/reveal",
  deprecated("/api/v2/me/coupons/reveal"),
  couponRevealLimiter,
  noStore,
  authGuardService("USER"),
  revealCouponCodeController,
);

export default couponCodeRouter;
