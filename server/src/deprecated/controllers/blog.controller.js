// v1 blog controllers, used by the DEPRECATED route deprecated/routes/blog.route.js.
// Thin wrappers: the queries live in services/blog.service.js, shared with
// GET /api/v2/content/blog-posts. The v1 response shape is kept exactly.
import { ApiRes } from "../../shared/utils/index.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { NotFoundError } from "../../shared/utils/errors.js";
import { parseBlogListQuery, listPublishedBlogPosts, getPublishedBlogPost } from "../../modules/content/blog.service.js";

// GET /blog?product=<productId>&sku=<SKU>&series=<slug>&limit= — newest first.
const listBlogPosts = asyncHandler(async (req, res) => {
  const data = await listPublishedBlogPosts(parseBlogListQuery(req.query));
  return res.status(200).json(new ApiRes(200, "Blog posts", data, true));
});

// GET /blog/:slug — one published post with products, videoId and photo reviews.
const blogPostDetails = asyncHandler(async (req, res) => {
  const data = await getPublishedBlogPost(req.params.slug);
  if (!data) throw new NotFoundError("Post doesn't exist");
  return res.status(200).json(new ApiRes(200, "Blog post", data, true));
});

export { listBlogPosts, blogPostDetails };
