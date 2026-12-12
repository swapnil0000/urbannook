// DEPRECATED v1 stats route. Moved here from routes/stats.route.js when the
// public content reads got API v2 successors; kept working for old clients,
// never deleted. The query moved to services/stats.service.js; the v1
// response (and its 500 body) is kept exactly.
// Successor (modules/content/content.routes.js):
//   GET /stats/public        -> GET /api/v2/home/stats
//   GET /stats/photo-reviews -> GET /api/v2/home/photo-reviews
import { Router } from "express";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";
import { getPublicStats, getHomePhotoReviews, getPhotoReviewsFor } from "../../modules/catalog/index.js";

const statsRouter = Router();

// Approved reviews that have a photo (homepage wall, or ?productId= for the product page).
statsRouter.get("/stats/photo-reviews", deprecated("/api/v2/home/photo-reviews"), async (req, res) => {
  try {
    const { productId } = req.query;
    return res.status(200).json({ success: true, data: productId ? await getPhotoReviewsFor(String(productId)) : await getHomePhotoReviews() });
  } catch {
    return res.status(500).json({ success: false, message: "Failed to fetch photo reviews" });
  }
});

// Public endpoint - no auth required
statsRouter.get("/stats/public", deprecated("/api/v2/home/stats"), async (req, res) => {
  try {
    return res.status(200).json({ success: true, data: await getPublicStats() });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch stats",
    });
  }
});

export default statsRouter;
