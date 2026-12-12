// API v2 signed-in customer routes (Phase 4b), mounted at /api/v2 (routes/v2.js).
// Every route has exactly the auth / CSRF / rate-limit / validation middleware
// of its v1 twin (named on each line), with one deliberate exception:
// POST /me/wishlist/items has csrfProtection, its v1 twin /user/wishlist/add
// does not (a known v1 gap, see deprecated/routes/user.wishlist.route.js).
// v2 only: the 4 personal GETs also send Cache-Control: no-store (v1 twins unchanged).
// Note: auth/CSRF failures answer in the v1 error shape (the shared
// middleware writes them), not the ApiRes shape.
import { Router } from "express";
import {
  authGuardService,
  updateProfileSchema,
  getProfileV2,
  updateProfileV2,
  listAddressesV2,
  createAddressV2,
  updateAddressV2,
  deleteAddressV2,
  searchAddressesV2,
  addressSuggestionsV2,
  getCartV2,
  addCartItemV2,
  updateCartItemV2,
  removeCartItemV2,
  clearCartV2,
  mergeGuestCartV2,
  setGiftWrapV2,
  applyCartCouponV2,
  revealCouponV2,
  getWishlistV2,
  addWishlistItemV2,
  removeWishlistItemV2,
} from "./index.js";
import { csrfProtection } from "../../shared/middleware/csrf.middleware.js";
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { couponRevealLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { noStore } from "../../shared/middleware/noStore.middleware.js";

const user = authGuardService("USER");
const meV2Router = Router();

// Profile (v1: GET /user/profile, PATCH /user/profile/update)
meV2Router.get("/me/profile", noStore, user, getProfileV2);
meV2Router.patch("/me/profile", user, csrfProtection, validateRequest(updateProfileSchema), updateProfileV2);

// Addresses (v1: /user/address/*, auth only, no CSRF on v1 writes)
meV2Router.get("/me/addresses", noStore, user, listAddressesV2);
meV2Router.post("/me/addresses", user, createAddressV2);
meV2Router.post("/me/addresses/search", user, searchAddressesV2);
meV2Router.post("/me/addresses/suggestions", user, addressSuggestionsV2);
meV2Router.patch("/me/addresses/:addressId", user, updateAddressV2);
meV2Router.delete("/me/addresses/:addressId", user, deleteAddressV2);

// Cart (v1: /user/cart/*, CSRF on every write)
meV2Router.get("/me/cart", noStore, user, getCartV2);
meV2Router.delete("/me/cart", user, csrfProtection, clearCartV2);
meV2Router.post("/me/cart/items", user, csrfProtection, addCartItemV2);
meV2Router.patch("/me/cart/items/:productId", user, csrfProtection, updateCartItemV2);
meV2Router.delete("/me/cart/items/:productId", user, csrfProtection, removeCartItemV2);
meV2Router.post("/me/cart/merge", user, csrfProtection, mergeGuestCartV2);
meV2Router.put("/me/cart/gift-wrap", user, csrfProtection, setGiftWrapV2);
// v1 POST /coupon/apply: auth only
meV2Router.post("/me/cart/coupon", user, applyCartCouponV2);
// v1 POST /coupon/reveal: limiter (shared instance), noStore, auth
meV2Router.post("/me/coupons/reveal", couponRevealLimiter, noStore, user, revealCouponV2);

// Wishlist (v1 duplicates: /user/wishlist/* and /user/addtowishlist)
meV2Router.get("/me/wishlist", noStore, user, getWishlistV2);
meV2Router.post("/me/wishlist/items", user, csrfProtection, addWishlistItemV2);
meV2Router.delete("/me/wishlist/items/:productId", user, csrfProtection, removeWishlistItemV2);

export default meV2Router;
