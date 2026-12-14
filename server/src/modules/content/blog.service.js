// Blog data layer, shared by the deprecated v1 /blog endpoints and
// GET /api/v2/content/blog-posts. Queries moved here from
// controller/blog.controller.js unchanged; same apiCache keys and 10-min TTL
// (System Guide section 7). Bodies are sanitised again on read.
import BlogPost from "./blogPost.model.js";
import Product from "../catalog/product.model.js";
import ProductReview from "../catalog/product.specific.testimonial.model.js";
import { apiCache } from "../../shared/cache/cache.manager.module.js";
import { cleanBlogHtml, youtubeId } from "./blogHtml.js";
import { SERIES, seriesOf } from "../catalog/series.util.js";

// The franchise a post is about (Demon Slayer, One Piece, … or a video game),
// from its title, else its tags when they name exactly one franchise — the same
// table as the /category/<series> collection pages, so a post links to its
// series page and shows under it. Posts about several franchises or none (gift
// guides tagged "demon slayer" and "one piece", lamps, desk decor) get null.
const postSeries = (post) => {
  const fromTags = [...new Set((post.tags || []).map((t) => seriesOf(t)).filter(Boolean))];
  const s = seriesOf(post.title) || (fromTags.length === 1 ? fromTags[0] : null);
  return s ? { slug: s.slug, name: s.name, kind: s.kind } : null;
};

const LIST_FIELDS = "-_id slug title excerpt coverImage coverAlt tags productIds skus author publishedAt updatedAt readingMinutes";
const PRODUCT_FIELDS = "-_id productId productName productCategory variantDetails tags isPublished";

// Live = published and its publish time has come. Admin → Blog can schedule a
// post by giving it a future publishedAt: it stays hidden here (and so out of
// the nightly SSG pages and sitemap) until then. The 10-min API cache means a
// scheduled post can show up to ~10 min after its time.
const live = () => ({ status: "published", publishedAt: { $lte: new Date() } });

// Posts with no SKUs are about the whole product (e.g. a buying guide).
const NO_SKUS = { $or: [{ skus: { $exists: false } }, { skus: { $size: 0 } }] };

/** Validates raw query params (?product&sku&series&limit) into list options. */
export const parseBlogListQuery = (query = {}) => ({
  product: /^[a-zA-Z0-9_-]{1,64}$/.test(String(query.product || "")) ? String(query.product) : null,
  sku: /^[a-zA-Z0-9_-]{1,40}$/.test(String(query.sku || "")) ? String(query.sku).toUpperCase() : null,
  limit: Math.min(Math.max(parseInt(query.limit, 10) || 50, 1), 100),
  // A series filter for a page that is no franchise (/category/decor) gives no posts.
  series: query.series === undefined ? null : String(query.series).slice(0, 40),
});

/**
 * Published posts, newest first, each with its `series`. With series: only
 * that franchise's posts. With sku: posts linked to that variant; if none,
 * the product's general posts. With product only: the product's general
 * posts, so a character's story never shows on another character's page.
 */
export const listPublishedBlogPosts = ({ product, sku, series, limit }) => {
  const find = (filter) => BlogPost.find({ ...live(), ...filter })
    .select(LIST_FIELDS).sort({ publishedAt: -1 }).limit(limit).lean();
  return apiCache.handle({ route: "blog:list", product, sku, series, limit }, async () => {
    const withSeries = (posts) => posts.map((p) => ({ ...p, series: postSeries(p) }));
    if (series !== null) {
      if (!SERIES.some((s) => s.slug === series)) return [];
      // Few posts in all: read them all, keep this franchise's, newest first.
      const all = withSeries(await BlogPost.find(live()).select(LIST_FIELDS).sort({ publishedAt: -1 }).lean());
      return all.filter((p) => p.series?.slug === series).slice(0, limit);
    }
    if (sku) {
      const forSku = await find({ skus: sku });
      if (forSku.length || !product) return withSeries(forSku);
    }
    return withSeries(await find(product ? { productIds: product, ...NO_SKUS } : {}));
  });
};

/**
 * One published post with its linked products, a YouTube id (videoId) and up
 * to 8 approved customer reviews with photos (first name only). null when the
 * post does not exist or is not published.
 */
export const getPublishedBlogPost = (rawSlug) => {
  const slug = String(rawSlug || "").toLowerCase().slice(0, 100);
  return apiCache.handle({ route: "blog:post", slug }, async () => {
    const post = await BlogPost.findOne({ slug, ...live() }).select("-_id -__v -updatedBy").lean();
    if (!post) return null;
    const products = post.productIds?.length
      ? await Product.find({ productId: { $in: post.productIds }, isPublished: true }).select(PRODUCT_FIELDS).lean()
      : [];
    const reviews = post.productIds?.length
      ? await ProductReview.find({
          productId: { $in: post.productIds }, isApproved: true,
          $or: [{ "imageUrls.0": { $exists: true } }, { imageUrl: { $nin: [null, ""] } }],
        }).select("-_id productId userName rating desc imageUrl imageUrls createdAt").sort({ rating: -1, createdAt: -1 }).limit(8).lean()
      : [];
    const order = new Map((post.productIds || []).map((id, i) => [id, i]));
    return {
      ...post,
      videoId: youtubeId(post.videoUrl) || null,
      series: postSeries(post),
      reviews: reviews.map((r) => ({
        productId: r.productId,
        name: String(r.userName || "").trim().split(/\s+/)[0] || "Customer",
        rating: r.rating,
        text: r.desc,
        images: (r.imageUrls?.length ? r.imageUrls : [r.imageUrl]).filter((u) => /^https:\/\//.test(u || "")).slice(0, 3),
      })).filter((r) => r.images.length),
      contentHtml: cleanBlogHtml(post.contentHtml || ""),
      products: products.sort((a, b) => order.get(a.productId) - order.get(b.productId)),
    };
  });
};
