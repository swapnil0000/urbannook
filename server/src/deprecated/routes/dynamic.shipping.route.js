// DEPRECATED v1 shipping-rate route. Moved here from routes/dynamic.shipping.route.js
// when the cart got API v2 successors (Phase 4b); kept working for old
// clients, never deleted. Response unchanged.
// Successor (modules/promotion/checkout.routes.js):
//   POST /sp-rate/cal -> POST /api/v2/shipping/rates
import express from "express";
import { dynamicShippingCal } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const dynamicShippingRouter = express.Router();

dynamicShippingRouter.post("/sp-rate/cal", deprecated("/api/v2/shipping/rates"), dynamicShippingCal);

export default dynamicShippingRouter;
