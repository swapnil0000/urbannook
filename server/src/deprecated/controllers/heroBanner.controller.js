import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { getActiveHeroBanner } from "../../modules/home/home.service.js";

// GET /hero-banner/active — the homepage hero slides that are live RIGHT NOW
// (enabled and inside their own optional start/end window, by server time), in
// the admin's order, or { slides: [] } so the storefront keeps its built-in hero.
// One tiny single-document read, no server cache: a slide that expires or is
// switched off disappears on the next request. Browsers keep it 60 s; the client
// (RTK) keeps it 5 min like the rest of the storefront data (System Guide §7).
export const getActiveHeroBannerController = asyncHandler(async (_req, res) => {
  const data = await getActiveHeroBanner();
  res.set("Cache-Control", "public, max-age=60");
  return res.status(200).json(new ApiRes(200, "Hero banner", data, true));
});
