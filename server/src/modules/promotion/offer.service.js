// Public singleton-offer reader (currently gift_wrap), shared by the deprecated
// v1 GET /offers/:type and GET /api/v2/content/offers/:type. Not server-cached
// (it never was). The config itself comes from utils/offer.util.js, which
// checkout also uses as the source of truth.
import Product from "../catalog/product.model.js";
import { getPublicOfferConfig } from "./offer.util.js";

/**
 * Public config for one offer type, or null for an unknown type. For an
 * active gift wrap it also lists which products can be wrapped, so the
 * storefront knows for every cart line (display only: checkout re-derives
 * the charge from the products).
 */
export const getPublicOffer = async (type) => {
  const config = await getPublicOfferConfig(type);
  if (!config) return null;
  if (type === "gift_wrap" && config.isActive) {
    config.eligibleProductIds = await Product.distinct("productId", { giftWrapEligible: true });
  }
  return config;
};
