import { Router } from "express";
import { reviewImageUpload as upload } from "../../shared/middleware/reviewUpload.middleware.js";
import {
  getTestimonials,
  getGoogleReviews,
  submitTestimonial,
  submitProductReview,
  updateProductReview,
  getProductReviews,
  getPendingReviews,
  handleReviewApproval,
} from "../../modules/catalog/index.js";
import { testimonialRateLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { sanitizeTestimonialInput } from "../../shared/middleware/sanitization.middleware.js";
import { authGuardService, optionalAuthGuard } from "../../modules/user/index.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const testimonialRouter = Router();

// Global testimonials (homepage)
// The two public GETs below are DEPRECATED (API v2 successors in
// modules/content/content.routes.js: /api/v2/home/testimonials and
// /api/v2/home/google-reviews). This file is NOT moved to v1-deprecated/
// because it also holds the POST, user review and admin routes, which have no
// v2 successor yet; only these GETs send the Deprecation + Link headers.
testimonialRouter.get("/testimonials", deprecated("/api/v2/home/testimonials"), getTestimonials);
testimonialRouter.get("/google-reviews", deprecated("/api/v2/home/google-reviews"), getGoogleReviews);
testimonialRouter.post("/testimonials", testimonialRateLimiter, sanitizeTestimonialInput, submitTestimonial);

// Product-specific reviews
testimonialRouter.post("/specific/review", deprecated("/api/v2/reviews"), authGuardService("USER"), upload.array("images", 3), submitProductReview);
testimonialRouter.patch("/specific/review/:reviewId", deprecated("/api/v2/reviews/{reviewId}"), authGuardService("USER"), upload.array("images", 3), updateProductReview);
testimonialRouter.get("/specific/review", deprecated("/api/v2/products/{productId}/reviews"), optionalAuthGuard("USER"), getProductReviews);

// Admin routes
testimonialRouter.get("/admin/reviews/pending", authGuardService("Admin"), getPendingReviews);
testimonialRouter.patch("/admin/reviews/:reviewId", authGuardService("Admin"), handleReviewApproval);

export default testimonialRouter;
