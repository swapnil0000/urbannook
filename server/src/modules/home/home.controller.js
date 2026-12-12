// Home page controllers (API v2). Thin: they call the same services as the
// deprecated v1 routes, so cache rules are unchanged (System Guide section 7).
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2 } from "../../shared/utils/apiV2.js";
import { toProductCards, toProductGrid } from "../catalog/productCard.util.js";
import { stripSheetData, packCards } from "../promotion/cardTable.util.js";
import { getHomePhotoReviews } from "../catalog/photoReviews.util.js";
import { getHomeContent, getActiveHeroBanner, HOME_PRODUCTS_PER_PAGE } from "./home.service.js";
import { buildHomeComboDisplay } from "../promotion/promotion.controller.js";
import { getPublicStats } from "../catalog/stats.service.js";
import { getSeoPage } from "../content/seo.service.js";
import { getApprovedTestimonialsService } from "../catalog/testimonial.service.js";
import { getGoogleReviewsService } from "../content/googleReviews.service.js";

export const homeV2 = asyncHandler(async (_req, res) => {
  const { productsPage, featuredPage, hero, comboOffers, testimonials, freeShipping, stats } = await getHomeContent();
  const { pagination } = productsPage;
  return sendV2(res, {
    hero,
    featured: featuredPage ? toProductCards(featuredPage.products) : null,
    products: {
      items: toProductGrid(productsPage.products),
      pagination: {
        page: pagination.currentPage,
        limit: HOME_PRODUCTS_PER_PAGE,
        count: pagination.count,
        total: pagination.totalProducts,
        totalPages: pagination.totalPages,
      },
    },
    comboOffers: comboOffers ? comboOffers.combos : null,
    testimonials: testimonials ? testimonials.testimonials : null,
    freeShipping,
    stats,
  });
});

export const homeSeoV2 = asyncHandler(async (_req, res) => sendV2(res, await getSeoPage("/")));

export const homeHeroV2 = asyncHandler(async (_req, res) => {
  const data = await getActiveHeroBanner();
  res.set("Cache-Control", "public, max-age=60");
  return sendV2(res, data);
});

export const homeOffersV2 = asyncHandler(async (req, res) => {
  const data = await buildHomeComboDisplay();
  const out = req.query.lite === "1" ? stripSheetData(data) : req.query.dedupe === "1" ? packCards(data) : data;
  return sendV2(res, out);
});

export const homeStatsV2 = asyncHandler(async (_req, res) => sendV2(res, await getPublicStats()));

export const homePhotoReviewsV2 = asyncHandler(async (_req, res) => sendV2(res, await getHomePhotoReviews()));

export const homeTestimonialsV2 = asyncHandler(async (_req, res) => {
  const { data } = await getApprovedTestimonialsService();
  return sendV2(res, data?.testimonials || []);
});

export const homeGoogleReviewsV2 = asyncHandler(async (_req, res) => sendV2(res, await getGoogleReviewsService()));
