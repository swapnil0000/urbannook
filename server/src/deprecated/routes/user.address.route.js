// DEPRECATED v1 address routes. Moved here from routes/user.address.route.js
// when the signed-in customer resources got API v2 successors (Phase 4b); kept
// working for old clients, never deleted. Responses are unchanged.
// Successors (modules/user/me.routes.js):
//   GET  /user/address/saved      -> GET    /api/v2/me/addresses
//   POST /user/address/create     -> POST   /api/v2/me/addresses
//   POST /user/address/update     -> PATCH  /api/v2/me/addresses/{addressId}
//   POST /user/address/delete     -> DELETE /api/v2/me/addresses/{addressId}
//   POST /user/address/search     -> POST   /api/v2/me/addresses/search
//   POST /user/address/suggestion -> POST   /api/v2/me/addresses/suggestions
// Note: none of these writes has CSRF protection; v2 keeps the same middleware
// so clients can switch without other changes.
import { Router } from "express";
import {
  userAddressUpdate,
  userCreateAddress,
  userAddressSuggestionFromLatLngController,
  userAddressSearchFromInputController,
  userSavedAddressController,
  userDeleteSavedAddressController,
} from "../controllers/index.js";
import { authGuardService } from "../../modules/user/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const userAddressRouter = Router();

userAddressRouter.get(
  "/user/address/saved",
  deprecated("/api/v2/me/addresses"),
  authGuardService("USER"),
  userSavedAddressController,
);
userAddressRouter.post(
  "/user/address/search",
  deprecated("/api/v2/me/addresses/search"),
  authGuardService("USER"),
  userAddressSearchFromInputController,
);
userAddressRouter.post(
  "/user/address/delete",
  deprecated("/api/v2/me/addresses/{addressId}"),
  authGuardService("USER"),
  userDeleteSavedAddressController,
);
userAddressRouter.post(
  "/user/address/suggestion",
  deprecated("/api/v2/me/addresses/suggestions"),
  authGuardService("USER"),
  userAddressSuggestionFromLatLngController,
);
userAddressRouter.post(
  "/user/address/create",
  deprecated("/api/v2/me/addresses"),
  authGuardService("USER"),
  userCreateAddress,
);
userAddressRouter.post(
  "/user/address/update",
  deprecated("/api/v2/me/addresses/{addressId}"),
  authGuardService("USER"),
  userAddressUpdate,
);

export default userAddressRouter;
