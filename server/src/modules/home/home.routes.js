// Home page APIs, mounted at /api/v2. Only data that belongs to the home page;
// products, categories, cart and so on are in routes/v2/shared/.
//   GET /home                 first screen in one call (hero, offers, products, stats ...)
//   GET /home/seo             admin SEO override for "/", or data:null
//   GET /home/hero-banner     v1 /hero-banner/active
//   GET /home/offers          v1 /promotions/display/home (?lite=1 / ?dedupe=1)
//   GET /home/stats           v1 /stats/public
//   GET /home/photo-reviews   v1 /stats/photo-reviews
//   GET /home/testimonials    v1 /testimonials
//   GET /home/google-reviews  v1 /google-reviews
import { publicCache } from "../../shared/middleware/publicCache.middleware.js";
import { Router } from "express";
import {
  homeV2,
  homeSeoV2,
  homeHeroV2,
  homeOffersV2,
  homeStatsV2,
  homePhotoReviewsV2,
  homeTestimonialsV2,
  homeGoogleReviewsV2,
} from "./index.js";

const homeRouter = Router();
homeRouter.get("/home", homeV2);
homeRouter.get("/home/seo", publicCache, homeSeoV2);
homeRouter.get("/home/hero-banner", homeHeroV2);
homeRouter.get("/home/offers", homeOffersV2);
homeRouter.get("/home/stats", publicCache, homeStatsV2);
homeRouter.get("/home/photo-reviews", publicCache, homePhotoReviewsV2);
homeRouter.get("/home/testimonials", publicCache, homeTestimonialsV2);
homeRouter.get("/home/google-reviews", publicCache, homeGoogleReviewsV2);
export default homeRouter;
