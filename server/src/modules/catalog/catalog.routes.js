// Products and categories: data used by many pages, so it is named after the
// data, not a page. "by-tag" is declared before ":productId" so it is not read
// as an id.
import { publicCache } from "../../shared/middleware/publicCache.middleware.js";
import { Router } from "express";
import {
  listProductsV2,
  productsByTagV2,
  productDetailsV2,
  listCategoriesV2,
  categoryDetailsV2,
} from "./index.js";

const catalogRouter = Router();
catalogRouter.get("/products", publicCache, listProductsV2);
catalogRouter.get("/products/by-tag", publicCache, productsByTagV2);
catalogRouter.get("/products/:productId", publicCache, productDetailsV2);
catalogRouter.get("/categories", publicCache, listCategoriesV2);
catalogRouter.get("/categories/:slug", publicCache, categoryDetailsV2);
export default catalogRouter;
