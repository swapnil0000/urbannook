// One product's data. Used by the product page and by sheets elsewhere, so it is
// named after the data, not the page. Middleware is the same as each v1 twin.
//   GET   /products/:productId/reviews        v1 GET /specific/review?productId=
//   GET   /products/:productId/photo-reviews  v1 GET /stats/photo-reviews?productId=
//   GET   /products/:productId/offers         v1 GET /promotions/display/product/:id
//   POST  /reviews                            v1 POST /specific/review
//   PATCH /reviews/:reviewId                  v1 PATCH /specific/review/:reviewId
//   GET   /free-shipping                      v1 GET /free-shipping-offer
//   GET   /blog-posts, /blog-posts/:slug      v1 GET /blog, /blog/:slug
import { publicCache } from "../../shared/middleware/publicCache.middleware.js";
import { Router } from "express";
import { authGuardService, optionalAuthGuard } from "../user/index.js";
import { noStore } from "../../shared/middleware/noStore.middleware.js";
import { reviewImageUpload } from "../../shared/middleware/reviewUpload.middleware.js";
import {
  submitProductReview,
  updateProductReview,
  productReviewsV2,
  productPhotoReviewsV2,
  freeShippingV2,
} from "./index.js";
import { getProductDisplayController } from "../promotion/index.js";
import { listBlogPostsV2, blogPostV2 } from "../content/index.js";

const productExtrasRouter = Router();
// noStore: the answer depends on who is signed in (own review, canReview).
productExtrasRouter.get("/products/:productId/reviews", noStore, optionalAuthGuard("USER"), productReviewsV2);
productExtrasRouter.get("/products/:productId/photo-reviews", publicCache, productPhotoReviewsV2);
productExtrasRouter.get("/products/:productId/offers", getProductDisplayController);
productExtrasRouter.post("/reviews", authGuardService("USER"), reviewImageUpload.array("images", 3), submitProductReview);
productExtrasRouter.patch("/reviews/:reviewId", authGuardService("USER"), reviewImageUpload.array("images", 3), updateProductReview);
productExtrasRouter.get("/free-shipping", freeShippingV2);
productExtrasRouter.get("/blog-posts", publicCache, listBlogPostsV2);
productExtrasRouter.get("/blog-posts/:slug", publicCache, blogPostV2);
export default productExtrasRouter;
