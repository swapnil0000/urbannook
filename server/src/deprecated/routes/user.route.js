import { Router } from "express";
import bodyParser from "body-parser";
import rateLimit from "express-rate-limit";

/* ===============================================================
   CONTROLLERS
   ---------------------------------------------------------------
   Contains all user-related business logic:
   - Auth
   - Profile
   - Cart
   - Wishlist
   - Orders
================================================================ */
import {
  userLogin,
  userRegister,
  userProfile,
  userAccountDeletePreview,
  userAccountDeleteConfirm,
  userResetPassword,
  userUpdateProfile,
  userForgetpassword,
  userForgotPasswordRequest,
  userForgotPasswordReset,
  userGoogleLogin,
  userAddToWishList,
  userGetProductWishList,
  userDeleteFromProductWishList,
  magicShippingInfoController,
  magicGetPromotionsController,
  magicApplyPromotionController,
} from "../controllers/index.js";

import { userOrderPreviousHistory, generateOrderInvoice } from "../../modules/cart/index.js";

/* ===============================================================
   AUTH SERVICES
   ---------------------------------------------------------------
   authGuardService     → Protects routes using JWT + role
   logoutService → Clears refresh token / session
   regenerateTokenService → Issues new access token
================================================================ */
import {
  authGuardService,
  logoutService,
  registerSchema,
  loginSchema,
  updateProfileSchema,
  forgotPasswordRequestSchema,
  forgotPasswordResetSchema,
  resetPasswordSchema,
} from "../../modules/user/index.js";

/* ===============================================================
   CSRF PROTECTION
   ---------------------------------------------------------------
   csrfTokenGenerator → Generates CSRF token
   csrfProtection → Validates CSRF token on state-changing requests
================================================================ */
import {
  csrfTokenGenerator,
  csrfProtection,
} from "../../shared/middleware/csrf.middleware.js";

/* ===============================================================
   VALIDATION MIDDLEWARE
   ---------------------------------------------------------------
   Input validation using Joi schemas
================================================================ */
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";
import { guestOrderLimiter } from "../../shared/middleware/rateLimiter.middleware.js";

/* ===============================================================
   RAZORPAY PAYMENT CONTROLLERS
   ---------------------------------------------------------------
   - Order creation
   - Payment verification
   - Webhook handling (server-to-server)
================================================================ */
import {
  razorpayCreateOrderController,
  razorpayKeyGetController,
  razorpayWebHookController,
  guestCreateOrderController,
} from "../../modules/payment/index.js";

const userRouter = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "Too many login attempts, please try again later",
});
// guestOrderLimiter moved to middleware/rateLimiter.middleware.js (Phase 4c,
// config unchanged) so v1 and v2 guest orders share one instance.
/* ===============================================================
   AUTH ROUTES (PUBLIC)
   ---------------------------------------------------------------
   These routes do NOT require authentication
================================================================ */

/* ===============================================================
   CSRF TOKEN ENDPOINT (PROTECTED)
   ---------------------------------------------------------------
   Provides CSRF token to authenticated users
================================================================ */

userRouter.get(
  "/csrf-token",
  authGuardService("USER"),
  csrfTokenGenerator,
  (req, res) => {
    res.status(200).json({
      success: true,
      csrfToken: req.csrfToken,
      message: "CSRF token generated successfully"
    });
  }
);

userRouter.post(
  "/user/login",
  authLimiter,
  validateRequest(loginSchema),
  userLogin,
);
userRouter.post(
  "/user/register",
  authLimiter,
  validateRequest(registerSchema),
  userRegister,
);
userRouter.post("/user/google-login", authLimiter, userGoogleLogin);
userRouter.post("/user/forgot-password", userForgetpassword);

/* ===============================================================
   FORGOT PASSWORD WITH OTP (PUBLIC)
   ---------------------------------------------------------------
   Two-step password reset flow with OTP verification
================================================================ */
userRouter.post(
  "/user/forgot-password/request",
  authLimiter,
  validateRequest(forgotPasswordRequestSchema),
  userForgotPasswordRequest,
);
userRouter.post(
  "/user/forgot-password/reset",
  authLimiter,
  validateRequest(forgotPasswordResetSchema),
  userForgotPasswordReset,
);

/* ===============================================================
   PROFILE & ACCOUNT (PROTECTED)
   ---------------------------------------------------------------
   Requires valid JWT (User role)
================================================================ */
// Deprecated (Phase 4b): successor GET /api/v2/me/profile (modules/user/me.routes.js).
userRouter.get("/user/profile", deprecated("/api/v2/me/profile"), authGuardService("USER"), userProfile);

// Deprecated (Phase 4b): successor PATCH /api/v2/me/profile. Same middleware there.
userRouter.patch(
  "/user/profile/update",
  deprecated("/api/v2/me/profile"),
  authGuardService("USER"),
  csrfProtection,
  validateRequest(updateProfileSchema),
  userUpdateProfile,
);

userRouter.post(
  "/user/reset-password",
  authGuardService("USER"),
  csrfProtection,
  validateRequest(resetPasswordSchema),
  userResetPassword,
);

/* ===============================================================
   ORDER HISTORY (PROTECTED)
================================================================ */
// Deprecated (Phase 4c): successor GET /api/v2/me/orders (modules/payment/payment.routes.js).
userRouter.post(
  "/user/order/history",
  deprecated("/api/v2/me/orders"),
  authGuardService("USER"),
  userOrderPreviousHistory,
);

// Generat PDF for Invoice
// Deprecated (Phase 4c): successor POST /api/v2/me/orders/invoice (same body).
userRouter.post(
  "/user/order/generate-invoice",
  deprecated("/api/v2/me/orders/invoice"),
  authGuardService("USER"),
  generateOrderInvoice,
);

/* ===============================================================
   CART MANAGEMENT (PROTECTED)
   ---------------------------------------------------------------
   Handles cart CRUD operations
================================================================ */

/* ===============================================================
   WISHLIST MANAGEMENT (PROTECTED) - DEPRECATED (Phase 4b)
   ---------------------------------------------------------------
   Set A of two duplicate v1 wishlist sets. Set B is
   deprecated/routes/user.wishlist.route.js (/user/wishlist/add,
   /user/wishlist/get) and is the one the website uses; the admin mobile
   app uses neither. DELETE /user/wishlist/:productId below is shared by
   both: userRouter is mounted first, so this handler (with CSRF) serves
   the website's delete. Kept, never deleted. Successors:
     POST   /user/addtowishlist       -> POST   /api/v2/me/wishlist/items
     GET    /user/wishlist            -> GET    /api/v2/me/wishlist
     DELETE /user/wishlist/:productId -> DELETE /api/v2/me/wishlist/items/{productId}
================================================================ */
userRouter.post(
  "/user/addtowishlist",
  deprecated("/api/v2/me/wishlist/items"),
  authGuardService("USER"),
  csrfProtection,
  userAddToWishList,
);

userRouter.get(
  "/user/wishlist",
  deprecated("/api/v2/me/wishlist"),
  authGuardService("USER"),
  userGetProductWishList,
);

userRouter.delete(
  "/user/wishlist/:productId",
  deprecated("/api/v2/me/wishlist/items/{productId}"),
  authGuardService("USER"),
  csrfProtection,
  userDeleteFromProductWishList,
);

/* ===============================================================
   ACCOUNT DELETION (2-STEP FLOW)
   ---------------------------------------------------------------
   1️⃣ Preview deletion (confirmation step)
   2️⃣ Final delete
================================================================ */
userRouter.post(
  "/user/delete-preview",
  authGuardService("USER"),
  csrfProtection,
  userAccountDeletePreview,
);

userRouter.delete(
  "/user/delete-confirm",
  authGuardService("USER"),
  csrfProtection,
  userAccountDeleteConfirm,
);

/* ===============================================================
   SESSION & TOKEN MANAGEMENT
================================================================ */
userRouter.post("/user/logout", authGuardService("USER"), csrfProtection, logoutService);
/* ===============================================================
   RAZORPAY CHECKOUT FLOW (PROTECTED)
   ---------------------------------------------------------------
   - get-key          → Exposes public Razorpay key
   - create-order     → Creates Razorpay order + DB order
   - paymentverification → Client-side signature verification
================================================================ */
// Public — KEY_ID is safe to expose (it is a public credential, not the secret)
// Deprecated (Phase 4c): successor GET /api/v2/payment/razorpay-key.
userRouter.get("/rp/get-key", deprecated("/api/v2/payment/razorpay-key"), razorpayKeyGetController);

// Deprecated (Phase 4c): successor POST /api/v2/me/orders (same middleware, same controller).
userRouter.post(
  "/user/create-order",
  deprecated("/api/v2/me/orders"),
  authGuardService("USER"),
  csrfProtection,
  razorpayCreateOrderController,
);

// Guest checkout — no auth required, rate limited instead
// Deprecated (Phase 4c): successor POST /api/v2/guest/orders (same limiter instance).
userRouter.post("/guest/create-order", deprecated("/api/v2/guest/orders"), guestOrderLimiter, guestCreateOrderController);

/* ===============================================================
   RAZORPAY WEBHOOK (PUBLIC – SERVER TO SERVER)
   ---------------------------------------------------------------
   ⚠️ IMPORTANT:
   - Uses RAW body (NOT express.json)
   - Required for Razorpay signature verification
   - No authGuardService (Razorpay servers call this)
================================================================ */
// Stays on /api/v1 permanently: URL registered with Razorpay (webhook); do not move or deprecate.
userRouter.post(
  "/rp/webhook",
  bodyParser.raw({ type: "application/json" }),
  razorpayWebHookController,
);

/* ===============================================================
   RAZORPAY MAGIC CHECKOUT (1CC) CALLBACKS (PUBLIC – SERVER TO SERVER)
   ---------------------------------------------------------------
   Razorpay calls these mid-checkout. Register the URLs in
   Dashboard → Magic Checkout → Setup & Settings:
     Checkout Setup → URL for get promotions
       https://api.urbannook.in/api/v1/magic/promotions
     Checkout Setup → URL for apply promotions
       https://api.urbannook.in/api/v1/magic/promotions/apply
     Shipping Setup → serviceability URL
       https://api.urbannook.in/api/v1/magic/shipping-info

   ⚠️ RAW body (NOT express.json) — the secret is checked against raw bytes.
   No authGuardService: authenticated by the per-channel secret instead.
   Inert until the URLs are configured in the dashboard.

   GET **and** POST are both mounted on purpose. Razorpay's docs describe all
   three callbacks as `GET /your-server-url/...` yet show a JSON request body,
   which only makes sense over POST — and it does not send the same method to
   every one of them. While only POST was mounted, a GET from Razorpay hit the
   404 handler instead of the controller, so nothing was logged and Razorpay
   fell back to its own coupon validation ("INVALID_COUPON — coupon not
   applicable for this order"). Accepting both removes the guesswork;
   authedPayload reads the body when there is one and the query string
   otherwise.
================================================================ */
// Stays on /api/v1 permanently: URL registered with Razorpay (Magic Checkout 1CC); do not move or deprecate.
const magicCallbackBody = bodyParser.raw({ type: "application/json" });

userRouter.post("/magic/shipping-info", magicCallbackBody, magicShippingInfoController);
userRouter.get("/magic/shipping-info", magicCallbackBody, magicShippingInfoController);

userRouter.post("/magic/promotions", magicCallbackBody, magicGetPromotionsController);
userRouter.get("/magic/promotions", magicCallbackBody, magicGetPromotionsController);

userRouter.post("/magic/promotions/apply", magicCallbackBody, magicApplyPromotionController);
userRouter.get("/magic/promotions/apply", magicCallbackBody, magicApplyPromotionController);

export default userRouter;
