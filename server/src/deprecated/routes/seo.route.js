// DEPRECATED v1 SEO route. Moved here from routes/seo.route.js when the public
// content reads got API v2 successors; kept working for old clients (the
// storefront and its build-time prerender), never deleted.
// Successor (modules/content/content.routes.js):
//   GET /seo?path= -> GET /api/v2/content/seo-pages?path=
import { Router } from "express";
import { getSeoData } from "../controllers/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const seoRouter = Router();
seoRouter.get("/seo", deprecated("/api/v2/content/seo-pages"), getSeoData);
export default seoRouter;
