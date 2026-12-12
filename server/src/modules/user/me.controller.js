// API v2 signed-in customer controllers (Phase 4b): /api/v2/me/... (profile,
// addresses, cart, cart coupon, coupon reveal, wishlist). Thin: read the
// request, call the same service the deprecated v1 route uses, answer in the
// ApiRes shape (utils/apiV2.js). Auth / CSRF / rate limits are on the routes
// (modules/user/me.routes.js), identical to each v1 twin.
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendServiceResultV2 } from "../../shared/utils/apiV2.js";
import { ValidationError } from "../../shared/utils/errors.js";
import { profileFetchService } from "./common.auth.service.js";
import { updateProfileService } from "./user.profile.service.js";
import {
  createAddressService,
  updatedAddressService,
  getAddressSuggestionsService,
  getSearchSuggestionsService,
  getSavedAddressService,
  deleteSavedAddressService,
} from "./address.service.js";
import {
  addToCartService,
  getCartService,
  cartQuantityService,
  clearCartService,
  toggleGiftWrapService,
  mergeGuestCartService,
} from "../cart/user.cart.service.js";
import { applyCouponCodeService } from "../promotion/coupon.code.service.js";
import { revealCouponCodeService } from "../promotion/coupon.offers.service.js";
import {
  addToWishListService,
  deleteFromWishListService,
  getWishListService,
} from "../cart/user.wishlist.service.js";

// ---- Profile --------------------------------------------------------------

// GET /api/v2/me/profile — data: the user document without password/tokens.
// (v1 /user/profile nests the whole service result in data; v2 unwraps it.)
export const getProfileV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await profileFetchService({ userId: req.user.userId, role: "USER" })),
);

// PATCH /api/v2/me/profile { email?, name?, mobileNumber?, pinCode? }
// data: the saved fields, or null when nothing changed.
export const updateProfileV2 = asyncHandler(async (req, res) => {
  const { email, name, mobileNumber, pinCode } = req.body || {};
  return sendServiceResultV2(
    res,
    await updateProfileService({ userId: req.user.userId, email, name, mobileNumber, pinCode }),
  );
});

// ---- Addresses ------------------------------------------------------------

// GET /api/v2/me/addresses
export const listAddressesV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await getSavedAddressService({ userId: req.user.userId })),
);

// POST /api/v2/me/addresses — same body as v1 /user/address/create; 201.
export const createAddressV2 = asyncHandler(async (req, res) => {
  const {
    lat, long, placeId, formattedAddress, city, state, pinCode, landmark, flatOrFloorNumber,
    addressType, isDefault, buildingName, street, floor, tower, fullName, mobileNumber,
  } = req.body || {};
  const result = await createAddressService({
    userId: req.user.userId,
    lat, long, placeId, formattedAddress, city, state, pinCode, landmark, flatOrFloorNumber,
    addressType, isDefault, buildingName, street, floor, tower, fullName, mobileNumber,
  });
  return sendServiceResultV2(res, result, { status: 201 });
});

// PATCH /api/v2/me/addresses/:addressId — same fields as v1 /user/address/update.
export const updateAddressV2 = asyncHandler(async (req, res) => {
  const { lat, long, city, state, pinCode, formattedAddress, placeId, landmark, flatOrFloorNumber } = req.body || {};
  return sendServiceResultV2(
    res,
    await updatedAddressService({
      userId: req.user.userId,
      addressId: req.params.addressId,
      lat, long, city, state, pinCode, formattedAddress, placeId, landmark, flatOrFloorNumber,
    }),
  );
});

// DELETE /api/v2/me/addresses/:addressId
export const deleteAddressV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(
    res,
    await deleteSavedAddressService({ userId: req.user.userId, addressId: req.params.addressId }),
  ),
);

// POST /api/v2/me/addresses/search { userSearchInput }
export const searchAddressesV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(
    res,
    await getSearchSuggestionsService({ userId: req.user.userId, userSearchInput: req.body?.userSearchInput }),
  ),
);

// POST /api/v2/me/addresses/suggestions { lat, long }
export const addressSuggestionsV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(
    res,
    await getAddressSuggestionsService({ userId: req.user.userId, lat: req.body?.lat, long: req.body?.long }),
  ),
);

// ---- Cart -----------------------------------------------------------------

// GET /api/v2/me/cart
export const getCartV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await getCartService({ userId: req.user.userId })),
);

// POST /api/v2/me/cart/items { productId, quantity?, variant?, image? }
export const addCartItemV2 = asyncHandler(async (req, res) => {
  const { productId, quantity, variant, image } = req.body || {};
  return sendServiceResultV2(
    res,
    await addToCartService({
      userId: req.user.userId,
      productId,
      productQuanity: Number(quantity || 1),
      variant: variant || "N/A",
      image,
    }),
  );
});

// PATCH /api/v2/me/cart/items/:productId { action: "add" | "sub", quantity?, variant?, image? }
export const updateCartItemV2 = asyncHandler(async (req, res) => {
  const { action, quantity, variant, image } = req.body || {};
  if (action !== "add" && action !== "sub") throw new ValidationError('action must be "add" or "sub"');
  return sendServiceResultV2(
    res,
    await cartQuantityService({
      userId: req.user.userId,
      productId: req.params.productId,
      quantity: quantity || 1,
      action,
      variant,
      image,
    }),
  );
});

// DELETE /api/v2/me/cart/items/:productId?variant=
export const removeCartItemV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(
    res,
    await cartQuantityService({
      userId: req.user.userId,
      productId: req.params.productId,
      action: "remove",
      variant: req.query.variant,
    }),
  ),
);

// DELETE /api/v2/me/cart — empties the cart, gift wrap and coupon.
export const clearCartV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await clearCartService({ userId: req.user.userId })),
);

// POST /api/v2/me/cart/merge { guestItems: [] }
export const mergeGuestCartV2 = asyncHandler(async (req, res) => {
  const { guestItems } = req.body || {};
  if (!Array.isArray(guestItems)) throw new ValidationError("guestItems must be an array");
  return sendServiceResultV2(res, await mergeGuestCartService({ userId: req.user.userId, guestItems }));
});

// PUT /api/v2/me/cart/gift-wrap { selected, noteOptions? } — data: null.
export const setGiftWrapV2 = asyncHandler(async (req, res) => {
  const { selected, noteOptions } = req.body || {};
  const result = await toggleGiftWrapService({ userId: req.user.userId, selected, noteOptions });
  return sendServiceResultV2(res, { ...result, data: null });
});

// POST /api/v2/me/cart/coupon { couponCodeName, email?, mobile? } — applies and stores it on the cart.
export const applyCartCouponV2 = asyncHandler(async (req, res) => {
  const { couponCodeName, email, mobile, paymentMethod, appliedOffers } = req.body || {};
  return sendServiceResultV2(
    res,
    await applyCouponCodeService({ userId: req.user.userId, couponCodeName, email, mobile, paymentMethod, appliedOffers }),
  );
});

// POST /api/v2/me/coupons/reveal { couponId, mobile? }
export const revealCouponV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(
    res,
    await revealCouponCodeService({ userId: req.user.userId, couponId: req.body?.couponId, mobile: req.body?.mobile }),
  ),
);

// ---- Wishlist -------------------------------------------------------------

// GET /api/v2/me/wishlist
export const getWishlistV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await getWishListService(req.user.userId)),
);

// POST /api/v2/me/wishlist/items { productId }
export const addWishlistItemV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await addToWishListService(req.user.userId, req.body?.productId)),
);

// DELETE /api/v2/me/wishlist/items/:productId
export const removeWishlistItemV2 = asyncHandler(async (req, res) =>
  sendServiceResultV2(res, await deleteFromWishListService(req.user.userId, req.params.productId)),
);
