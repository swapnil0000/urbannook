// Public store stats (orders, reviews, members), shared by the deprecated v1
// GET /stats/public and GET /api/v2/content/stats. Query moved here from
// routes/stats.route.js unchanged. Not server-cached (it never was).
//
// Real paid orders that weren't cancelled/refunded: website + Instagram (the
// admin panel's collection — read here without a model, count only). Team
// test orders are left out, same rule as the admin's "Exclude testing"
// (utils/testIdentities.js). Order `status` is PAYMENT state
// (PAID/FAILED/CREATED).
// Also the review count + average (approved product reviews and testimonials —
// what the site shows) and sign-ups minus testers, for the homepage tiles and
// the login card.
import mongoose from "mongoose";
import Order from "../order/order.model.js";
import Coupon from "../promotion/coupon.model.js";
import User from "../user/user.model.js";
import Testimonial from "./testimonial.model.js";
import ProductReview from "./product.specific.testimonial.model.js";
import { excludeTestOrdersMatch, testUsersMatch } from "../order/testIdentities.js";

const LIVE = { status: "PAID", resolutionStatus: { $nin: ["CANCELLED", "REFUNDED"] } };

/** { totalOrders, totalReviews, avgRating (2 decimals or null), members } */
export const getPublicStats = async () => {
  const internal = await Coupon.find({ isInternal: true }, { couponId: 1 }).lean();
  const real = { ...LIVE, ...excludeTestOrdersMatch(internal.map((c) => c.couponId)) };
  const ratings = { $group: { _id: null, n: { $sum: 1 }, sum: { $sum: "$rating" } } };
  const [web, instagram, users, testUsers, [pr], [tm]] = await Promise.all([
    Order.countDocuments(real),
    mongoose.connection.db.collection("instagramorders").countDocuments(real),
    User.estimatedDocumentCount(),
    User.countDocuments(testUsersMatch()),
    ProductReview.aggregate([{ $match: { isApproved: true } }, ratings]),
    Testimonial.aggregate([{ $match: { isApproved: true } }, ratings]),
  ]);
  const totalReviews = (pr?.n || 0) + (tm?.n || 0);
  const ratingSum = (pr?.sum || 0) + (tm?.sum || 0);
  return {
    totalOrders: web + instagram,
    totalReviews,
    avgRating: totalReviews ? Math.round((ratingSum / totalReviews) * 100) / 100 : null,
    members: Math.max(0, users - testUsers),
  };
};
