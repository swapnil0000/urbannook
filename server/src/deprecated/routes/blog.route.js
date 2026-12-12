// DEPRECATED v1 blog routes. Moved here from routes/blog.route.js when the
// public content reads got API v2 successors; kept working for old clients
// (storefront, SSG), never deleted.
// Successors (modules/content/content.routes.js):
//   GET /blog       -> GET /api/v2/blog-posts
//   GET /blog/:slug -> GET /api/v2/blog-posts/:slug
import { Router } from "express";
import { listBlogPosts, blogPostDetails } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const blogRouter = Router();
blogRouter.get("/blog", deprecated("/api/v2/blog-posts"), listBlogPosts);
blogRouter.get("/blog/:slug", deprecated("/api/v2/blog-posts/{slug}"), blogPostDetails);
export default blogRouter;
