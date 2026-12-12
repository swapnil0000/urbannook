// DEPRECATED v1 guest cart route. Moved here from routes/guestCart.route.js
// when the cart got API v2 successors (Phase 4b); kept working for old
// clients, never deleted. Response unchanged.
// Successor (modules/promotion/checkout.routes.js):
//   POST /guest-cart/sync -> PUT /api/v2/guest-cart
// The rate limiter is shared with v2 (middleware/rateLimiter.middleware.js).
import { Router } from "express";
import { syncGuestCartController } from "../controllers/index.js";
import { guestCartSyncSchema } from "../../modules/cart/index.js";
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { guestCartSyncLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const guestCartRouter = Router();

guestCartRouter.post(
  "/guest-cart/sync",
  deprecated("/api/v2/guest-cart"),
  guestCartSyncLimiter,
  validateRequest(guestCartSyncSchema),
  syncGuestCartController,
);

export default guestCartRouter;
