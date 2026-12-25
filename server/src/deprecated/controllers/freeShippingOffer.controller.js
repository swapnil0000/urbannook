import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { getPublicFreeShippingConfig } from "../../modules/promotion/freeShippingOffer.util.js";

// Public: threshold + active flag only, used by the client to decide when
// to show "Free" instead of a shipping charge and how far the customer is
// from unlocking it (FreeShippingStrip.jsx). The old per-product/all-active
// "combo banner" endpoints (getBannerForProductController/
// getAllActiveBannersController) were deleted 2026-10-09 along with the rest
// of the legacy cart-rule/offers display stack — see freeShippingOffer.util.js.
const getFreeShippingConfigController = asyncHandler(async (_req, res) => {
  console.log(`[FreeShipping:HTTP] GET /free-shipping-offer`);
  const config = await getPublicFreeShippingConfig();
  // codFee rides along so checkout can show the COD fee from its first step
  // (before any address / shipping quote) without keeping its own copy of the
  // number. Same constant the order charge uses; free shipping waives it.
  return res.status(200).json(new ApiRes(200, "OK", config, true));
});

export { getFreeShippingConfigController };
