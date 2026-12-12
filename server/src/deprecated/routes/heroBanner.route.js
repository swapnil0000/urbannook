import { Router } from "express";
import { getActiveHeroBannerController } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

// Public, unauthenticated, read-only. Writes happen only from the admin repo
// (/admin/hero-banner), same collection.
// Deprecated: successor GET /api/v2/home/hero-banner.
const heroBannerRouter = Router();
heroBannerRouter.get("/hero-banner/active", deprecated("/api/v2/home/hero-banner"), getActiveHeroBannerController);

export default heroBannerRouter;
