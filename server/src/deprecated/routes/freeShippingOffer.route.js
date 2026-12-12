// DEPRECATED v1 free-shipping route. Moved here from
// routes/freeShippingOffer.route.js when the public content reads got API v2
// successors; kept working for old clients, never deleted.
// Successor (modules/content/content.routes.js):
//   GET /free-shipping-offer -> GET /api/v2/free-shipping
import { Router } from "express";
import { getFreeShippingConfigController } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const freeShippingOfferRouter = Router();
freeShippingOfferRouter.get("/free-shipping-offer", deprecated("/api/v2/free-shipping"), getFreeShippingConfigController);

export default freeShippingOfferRouter;
