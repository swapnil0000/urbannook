// Product page only APIs, mounted at /api/v2.
//   GET /product/seo?path=/product/:id[/:sku]   admin SEO override, or data:null
// The product itself and its reviews, offers and so on are in routes/v2/shared/.
import { publicCache } from "../../shared/middleware/publicCache.middleware.js";
import { Router } from "express";
import { seoPageV2 } from "./index.js";

const productPageRouter = Router();
productPageRouter.get("/product/seo", publicCache, seoPageV2);
export default productPageRouter;
