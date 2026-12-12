// DEPRECATED v1 site-campaign routes. Moved here from
// routes/siteCampaign.route.js when the public content reads got API v2
// successors; kept working for old clients and old preview links, never
// deleted. Public, unauthenticated, read-only. Writes happen only from the
// admin repo (/admin/site-campaigns), same collection.
// Successors (modules/content/content.routes.js):
//   GET /site-campaign/active      -> GET /api/v2/content/site-campaigns/active
//   GET /site-campaign/preview/:id -> GET /api/v2/content/site-campaigns/:id/preview
import { Router } from "express";
import { getActiveSiteCampaignController, getSiteCampaignPreviewController } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const siteCampaignRouter = Router();
siteCampaignRouter.get("/site-campaign/active", deprecated("/api/v2/content/site-campaigns/active"), getActiveSiteCampaignController);
siteCampaignRouter.get("/site-campaign/preview/:id", deprecated("/api/v2/content/site-campaigns/{id}/preview"), getSiteCampaignPreviewController);

export default siteCampaignRouter;
