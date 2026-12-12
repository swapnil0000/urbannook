// v1 site-campaign controllers, used by the DEPRECATED route
// deprecated/routes/siteCampaign.route.js. Thin wrappers over
// services/siteCampaign.service.js (shared with
// GET /api/v2/content/site-campaigns/*); the v1 response shape is kept exactly.
import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { getActiveSiteCampaign, getSiteCampaignPreview } from "../../modules/content/siteCampaign.service.js";

// Public, read-only: GET /site-campaign/active.
//
// Eligibility is decided on the server clock on every request — a campaign
// past its endsAt simply stops matching. Never cached (Cloudflare doesn't
// cache /api, and this sets no-store itself). `serverTime` lets the client
// schedule an in-session expiry/countdown without trusting its own clock.
const getActiveSiteCampaignController = asyncHandler(async (_req, res) => {
  res.set("Cache-Control", "no-store");
  const data = await getActiveSiteCampaign(new Date());
  return res.status(200).json(new ApiRes(200, "OK", data, true));
});

// GET /site-campaign/preview/:id?key=… — what an admin sees BEFORE publishing.
// Protected by the campaign's own random previewKey; 404 when it does not match.
const getSiteCampaignPreviewController = asyncHandler(async (req, res) => {
  res.set("Cache-Control", "no-store");
  const data = await getSiteCampaignPreview(req.params.id, req.query.key);
  if (!data) return res.status(404).json(new ApiRes(404, "Not found", null, false));
  return res.status(200).json(new ApiRes(200, "OK", data, true));
});

export { getActiveSiteCampaignController, getSiteCampaignPreviewController };
