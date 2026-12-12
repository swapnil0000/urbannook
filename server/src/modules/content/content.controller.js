// API v2 content controllers not yet moved into the page/shared structure
// (blog, SEO by path, free shipping, offers, site campaigns).
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2 } from "../../shared/utils/apiV2.js";
import { NotFoundError } from "../../shared/utils/errors.js";
import { parseBlogListQuery, listPublishedBlogPosts, getPublishedBlogPost } from "./blog.service.js";
import { getSeoPage } from "./seo.service.js";
import { getPublicOffer } from "../promotion/offer.service.js";
import { getActiveSiteCampaign, getSiteCampaignPreview } from "./siteCampaign.service.js";

// ---------------------------------------------------------------------------
// Public content reads (Phase 4a). Successors of deprecated v1 endpoints
// (deprecated/routes/ and the GETs in deprecated/routes/testimonial.route.js). Each
// reuses the v1 service, so cache rules are unchanged (System Guide section 7).
// ---------------------------------------------------------------------------

// GET /api/v2/blog-posts?product&sku&series&limit — data: [] of posts
// (no bodies), meta.count. apiCache 10 min, same keys as v1 /blog.
export const listBlogPostsV2 = asyncHandler(async (req, res) => {
  const posts = await listPublishedBlogPosts(parseBlogListQuery(req.query));
  return sendV2(res, posts);
});

// GET /api/v2/blog-posts/:slug — one published post; 404 NOT_FOUND otherwise.
export const blogPostV2 = asyncHandler(async (req, res) => {
  const post = await getPublishedBlogPost(req.params.slug);
  if (!post) throw new NotFoundError("Post doesn't exist");
  return sendV2(res, post);
});

// GET /api/v2/content/seo-pages?path=/category/anime — admin SEO overrides
// for one storefront URL, or data:null when there are none. apiCache 10 min.
export const seoPageV2 = asyncHandler(async (req, res) => sendV2(res, await getSeoPage(req.query.path)));

// GET /api/v2/content/offers/:type — public config of a singleton offer
// (gift_wrap); 404 NOT_FOUND for an unknown type. Not cached.
export const offerV2 = asyncHandler(async (req, res) => {
  const offer = await getPublicOffer(req.params.type);
  if (!offer) throw new NotFoundError("Unknown offer type");
  return sendV2(res, offer);
});

// GET /api/v2/content/site-campaigns/active — { campaign | null, serverTime }.
// Decided on the server clock every request; never cached (no-store).
export const activeSiteCampaignV2 = asyncHandler(async (_req, res) => {
  res.set("Cache-Control", "no-store");
  return sendV2(res, await getActiveSiteCampaign(new Date()));
});

// GET /api/v2/content/site-campaigns/:id/preview?key= — admin preview; 404
// NOT_FOUND unless the key matches the campaign's previewKey. no-store.
export const siteCampaignPreviewV2 = asyncHandler(async (req, res) => {
  res.set("Cache-Control", "no-store");
  const data = await getSiteCampaignPreview(req.params.id, req.query.key);
  if (!data) throw new NotFoundError("Not found");
  return sendV2(res, data);
});
