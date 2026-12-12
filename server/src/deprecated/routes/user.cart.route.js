import { Router } from "express";
import {
  userAddToCart,
  userGetCart,
  userUpdateCartQuantity,
  userClearCart,
  getOrderStatus,
  getOrderView,
  getOrderSummaries,
  getOrderRecommendations,
  userMergeGuestCart,
  userToggleGiftWrap,
} from "../../modules/cart/index.js";
import { authGuardService, optionalAuthGuard } from "../../modules/user/index.js";
import { csrfProtection } from "../../shared/middleware/csrf.middleware.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

// Mixed file: the cart routes are deprecated (Phase 4b) and have v2
// successors in modules/user/me.routes.js; the order routes below are deprecated
// in Phase 4c with successors in modules/payment/payment.routes.js.
//   POST   /user/cart/add       -> POST   /api/v2/me/cart/items
//   GET    /user/cart/get       -> GET    /api/v2/me/cart
//   POST   /user/cart/update    -> PATCH  /api/v2/me/cart/items/{productId} (action add|sub)
//                                  DELETE /api/v2/me/cart/items/{productId} (action remove)
//   POST   /user/cart/merge     -> POST   /api/v2/me/cart/merge
//   DELETE /user/cart/clear     -> DELETE /api/v2/me/cart
//   POST   /user/cart/gift-wrap -> PUT    /api/v2/me/cart/gift-wrap

const userCartRouter = Router();

userCartRouter.post("/user/cart/add", deprecated("/api/v2/me/cart/items"), authGuardService("USER"), csrfProtection, userAddToCart);
userCartRouter.get("/user/cart/get", deprecated("/api/v2/me/cart"), authGuardService("USER"), userGetCart);
userCartRouter.post(
  "/user/cart/update",
  deprecated("/api/v2/me/cart/items/{productId}"),
  authGuardService("USER"),
  csrfProtection,
  userUpdateCartQuantity,
);

userCartRouter.post(
  "/user/cart/merge",
  deprecated("/api/v2/me/cart/merge"),
  authGuardService("USER"),
  csrfProtection,
  userMergeGuestCart,
);

userCartRouter.delete(
  "/user/cart/clear",
  deprecated("/api/v2/me/cart"),
  authGuardService("USER"),
  csrfProtection,
  userClearCart,
);

userCartRouter.post(
  "/user/cart/gift-wrap",
  deprecated("/api/v2/me/cart/gift-wrap"),
  authGuardService("USER"),
  csrfProtection,
  userToggleGiftWrap,
);

// Customer order experience — owner only (the order is looked up by the signed-in user's id; anything else is a 404).
// Deprecated (Phase 4c): successors in modules/payment/payment.routes.js, same middleware and controllers.
userCartRouter.get("/user/orders/summaries", deprecated("/api/v2/me/orders/summaries"), authGuardService("USER"), getOrderSummaries);
userCartRouter.get("/user/order/view/:orderId", deprecated("/api/v2/me/orders/{orderId}"), authGuardService("USER"), getOrderView);
userCartRouter.get(
  "/user/order/recommendations/:orderId",
  deprecated("/api/v2/me/orders/{orderId}/recommendations"),
  authGuardService("USER"),
  getOrderRecommendations,
);

// Public — orderId (razorpay order id) is the implicit secret; no sensitive data exposed
userCartRouter.get("/user/order/status/:orderId", deprecated("/api/v2/orders/{orderId}/status"), getOrderStatus);

export default userCartRouter;
