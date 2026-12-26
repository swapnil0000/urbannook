import { isVariantOutOfStock } from './variantStock';

// "Complete the set" (product page + cart drawer): the companions the admin picks per product
// (Products → edit → Combo / Buy-Together). No discount of its own.

const MAX_COMPANIONS = 2; // same cap as the admin picker

/** One companion as an add-to-cart row: its cheapest design in stock, or null when there is none. */
const toCard = (product) => {
  if (!product || (product.productStatus && product.productStatus !== 'in_stock')) return null;
  const variant = (product.variantDetails || [])
    .filter((v) => v.isActive !== false && Number(v.variantPrice) > 0 && !isVariantOutOfStock(v))
    .sort((a, b) => a.variantPrice - b.variantPrice)[0];
  if (!variant) return null;
  return {
    productId: String(product.productId),
    productName: product.productName,
    variantName: variant.variantName,
    sku: variant.sku,
    price: Number(variant.variantPrice),
    image: variant.variantImage?.[0] || product.productImg,
  };
};

/** Companion products of everything in the cart, in cart order, each once. */
export const companionProducts = (cartIds = [], catalog = []) => {
  const byId = new Map(catalog.map((p) => [String(p.productId), p]));
  const ids = cartIds.flatMap((id) => byId.get(String(id))?.comboProductIds || []);
  return [...new Set(ids.map(String))].map((id) => byId.get(id)).filter(Boolean);
};

/**
 * Rows to offer: not in the cart already, in stock, and not something a live offer the shopper
 * qualifies for already gives free or cheaper (that offer has its own row and price).
 */
export const setCompanions = ({ products = [], cartIds = [], promotions = [] }) => {
  const offers = promotions.filter((p) => p.qualifying);
  // A server from before this field (client deploys first, or a server-only rollback): can't tell, so show nothing.
  if (offers.some((p) => !Array.isArray(p.rewardProductIds))) return [];
  const skip = new Set([...cartIds.map(String), ...offers.flatMap((p) => p.rewardProductIds)]);
  return products.filter((p) => !skip.has(String(p?.productId))).map(toCard).filter(Boolean).slice(0, MAX_COMPANIONS);
};
