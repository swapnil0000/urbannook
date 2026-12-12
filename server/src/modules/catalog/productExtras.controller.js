// What hangs off one product (reviews, customer photos, offers) and the small
// shared reads the product page and others use. Thin: the services and cache
// rules are the same as the v1 routes.
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2, sendServiceResultV2 } from "../../shared/utils/apiV2.js";
import { getProductReviewsService } from "./testimonial.service.js";
import { getPhotoReviewsFor } from "./photoReviews.util.js";
import { getPublicFreeShippingConfig } from "../promotion/freeShippingOffer.util.js";

// A reviewer's userId is only sent back to that reviewer (the page uses it to
// show "Edit" on their own review).
export const toPublicReview = (review, viewerId) => {
  const { userId, updatedAt, email, ...rest } = review;
  return viewerId && userId === viewerId ? { ...rest, userId } : rest;
};

export const productReviewsV2 = asyncHandler(async (req, res) => {
  const viewerId = req.user?.userId;
  const result = await getProductReviewsService(String(req.params.productId), viewerId);
  if (result.data?.reviews) {
    result.data = { ...result.data, reviews: result.data.reviews.map((r) => toPublicReview(r, viewerId)) };
  }
  return sendServiceResultV2(res, result);
});

export const productPhotoReviewsV2 = asyncHandler(async (req, res) => {
  const data = await getPhotoReviewsFor(String(req.params.productId));
  return sendV2(res, data?.reviews ? { ...data, reviews: data.reviews.map((r) => toPublicReview(r)) } : data);
});

export const freeShippingV2 = asyncHandler(async (_req, res) => sendV2(res, await getPublicFreeShippingConfig()));
