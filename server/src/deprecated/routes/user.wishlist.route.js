// DEPRECATED v1 wishlist routes (set B). Moved here from routes/user.wishlist.route.js
// when the signed-in customer resources got API v2 successors (Phase 4b); kept
// working for old clients, never deleted. Responses are unchanged.
// Successors (modules/user/me.routes.js):
//   POST   /user/wishlist/add        -> POST   /api/v2/me/wishlist/items
//   GET    /user/wishlist/get        -> GET    /api/v2/me/wishlist
//   DELETE /user/wishlist/:productId -> DELETE /api/v2/me/wishlist/items/{productId}
//
// DUPLICATE: v1 has two wishlist sets. Set A lives in deprecated/routes/user.route.js
// (POST /user/addtowishlist, GET /user/wishlist, DELETE /user/wishlist/:productId,
// CSRF on writes). This file is set B, the one the website uses
// (/user/wishlist/add, /user/wishlist/get, DELETE /user/wishlist/:id).
// The admin mobile app uses neither set.
// - DELETE /user/wishlist/:productId exists in both sets. userRouter is mounted
//   first in app.js, so set A's handler (with csrfProtection) serves it; the
//   DELETE below is shadowed and never reached.
// - KNOWN GAP: POST /user/wishlist/add has no csrfProtection. Left as is on
//   purpose: adding it would break the live website, which sends no CSRF token
//   on this call. The v2 successor has CSRF; the gap closes when the website
//   moves to v2.
import { Router } from "express";
import {
  userAddToWishList,
  userGetProductWishList,
  userDeleteFromProductWishList,
} from "../controllers/index.js";
import { authGuardService } from "../../modules/user/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const userWishListRouter = Router();
userWishListRouter.post(
  "/user/wishlist/add",
  deprecated("/api/v2/me/wishlist/items"),
  authGuardService("USER"),
  userAddToWishList,
);
userWishListRouter.get(
  "/user/wishlist/get",
  deprecated("/api/v2/me/wishlist"),
  authGuardService("USER"),
  userGetProductWishList,
);
userWishListRouter.delete(
  "/user/wishlist/:productId",
  deprecated("/api/v2/me/wishlist/items/{productId}"),
  authGuardService("USER"),
  userDeleteFromProductWishList,
);

export default userWishListRouter;
