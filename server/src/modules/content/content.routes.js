// API v2 content routes, mounted at /api/v2 (routes/v2.js).
// All public, no auth; read-only except POST /product-requests (rate limited). v1 predecessors are deprecated (see
// deprecated/routes/ and the GETs in deprecated/routes/testimonial.route.js).
import { Router } from "express";
import { seoPageV2, offerV2, activeSiteCampaignV2, siteCampaignPreviewV2 } from "./index.js";
import { createProductRequestV2, productRequestSchema } from "./productRequest.controller.js";
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { productRequestLimiter } from "../../shared/middleware/rateLimiter.middleware.js";

const contentV2Router = Router();
contentV2Router.get("/content/seo-pages", seoPageV2);
contentV2Router.get("/content/offers/:type", offerV2);
contentV2Router.get("/content/site-campaigns/active", activeSiteCampaignV2);
contentV2Router.get("/content/site-campaigns/:id/preview", siteCampaignPreviewV2);
contentV2Router.post("/product-requests", productRequestLimiter, validateRequest(productRequestSchema), createProductRequestV2);
export default contentV2Router;
