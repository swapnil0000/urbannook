// SEO-page overrides (Admin > SEO), shared by the deprecated v1 GET /seo and
// GET /api/v2/content/seo-pages. Same apiCache key and 10-min TTL as before
// (System Guide section 7).
import SeoPage from "./seoPage.model.js";
import { apiCache } from "../../shared/cache/cache.manager.module.js";
import { normalizeSeoPath } from "./seoPath.js";

const PUBLIC_FIELDS =
  "-_id urlPath metaTitle metaDescription canonicalUrl robots ogTitle ogDescription ogImage introContent faqs customJsonLd updatedAt";

/** Active SEO overrides for one storefront URL path, or null when there are none. */
export const getSeoPage = async (rawPath) => {
  const urlPath = normalizeSeoPath(rawPath);
  const data = await apiCache.handle({ route: "seo", urlPath }, () =>
    SeoPage.findOne({ urlPath, isActive: true }).select(PUBLIC_FIELDS).lean(),
  );
  return data || null;
};
