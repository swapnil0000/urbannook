// v1 SEO controller, used by the DEPRECATED route deprecated/routes/seo.route.js.
// Thin wrapper over services/seo.service.js (shared with
// GET /api/v2/content/seo-pages); the v1 response shape is kept exactly.
import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { getSeoPage } from "../../modules/content/seo.service.js";

// GET /seo?path=/category/anime — admin SEO overrides for one storefront URL,
// or data:null when there are none (the page then keeps its own SEO).
const getSeoData = asyncHandler(async (req, res) => {
  const data = await getSeoPage(req.query.path);
  return res.status(200).json(new ApiRes(200, data ? "SEO Data" : "No SEO data", data, true));
});

export { getSeoData };
