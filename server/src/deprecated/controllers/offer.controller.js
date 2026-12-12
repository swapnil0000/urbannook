// v1 offer controller, used by the DEPRECATED route deprecated/routes/offer.route.js.
// Thin wrapper over services/offer.service.js (shared with
// GET /api/v2/content/offers/:type); the v1 response shape is kept exactly.
import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { getPublicOffer } from "../../modules/promotion/offer.service.js";

// Public: GET /offers/:type — generic reader for any simple singleton offer
// type registered in utils/offer.util.js (currently gift_wrap).
const getOfferByTypeController = asyncHandler(async (req, res) => {
  const config = await getPublicOffer(req.params.type);
  if (!config) return res.status(404).json(new ApiRes(404, "Unknown offer type", null, false));
  return res.status(200).json(new ApiRes(200, "OK", config, true));
});

export { getOfferByTypeController };
