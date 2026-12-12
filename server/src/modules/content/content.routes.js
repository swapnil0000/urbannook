// API v2 content routes, mounted at /api/v2 (routes/v2.js).
// All public, read-only, no auth. v1 predecessors are deprecated (see
// deprecated/routes/ and the GETs in deprecated/routes/testimonial.route.js).
import { Router } from "express";
import { seoPageV2, offerV2, activeSiteCampaignV2, siteCampaignPreviewV2 } from "./index.js";

const contentV2Router = Router();
contentV2Router.get("/content/seo-pages", seoPageV2);
contentV2Router.get("/content/offers/:type", offerV2);
contentV2Router.get("/content/site-campaigns/active", activeSiteCampaignV2);
contentV2Router.get("/content/site-campaigns/:id/preview", siteCampaignPreviewV2);
export default contentV2Router;
