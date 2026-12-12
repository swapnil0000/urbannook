// API v2 checkout helpers that work without sign-in (Phase 4b), mounted at
// /api/v2 (routes/v2.js). Middleware is identical to each v1 twin; the
// rate limiters are the same instances as v1 (middleware/rateLimiter.middleware.js),
// so v1 and v2 share one per-IP budget.
import { Router } from "express";
import { optionalAuthGuard } from "../user/index.js";
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { guestCartSyncSchema } from "../cart/index.js";
import { guestCartSyncLimiter, couponLookupLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { noStore } from "../../shared/middleware/noStore.middleware.js";
import { syncGuestCartV2, lookupCouponsV2, couponOffersV2, shippingRatesV2 } from "./index.js";

const checkoutV2Router = Router();

// v1 POST /guest-cart/sync
checkoutV2Router.put("/guest-cart", guestCartSyncLimiter, validateRequest(guestCartSyncSchema), syncGuestCartV2);
// v1 POST /coupon/list
checkoutV2Router.post("/coupons/lookup", noStore, couponLookupLimiter, optionalAuthGuard("USER"), lookupCouponsV2);
// v1 POST /coupon/offers (a read, so GET in v2)
checkoutV2Router.get("/coupons/offers", noStore, optionalAuthGuard("USER"), couponOffersV2);
// v1 POST /sp-rate/cal (public, no limiter in v1 either)
checkoutV2Router.post("/shipping/rates", shippingRatesV2);

export default checkoutV2Router;
