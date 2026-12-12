// DEPRECATED v1 offer route. Moved here from routes/offer.route.js when the
// public content reads got API v2 successors; kept working for old clients,
// never deleted.
// Successor (modules/content/content.routes.js):
//   GET /offers/:type -> GET /api/v2/content/offers/:type
import { Router } from "express";
import { getOfferByTypeController } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const offerRouter = Router();
offerRouter.get("/offers/:type", deprecated("/api/v2/content/offers/{type}"), getOfferByTypeController);

export default offerRouter;
