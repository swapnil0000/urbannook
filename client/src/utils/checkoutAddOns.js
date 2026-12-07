import { isVariantOutOfStock, allActiveVariantsOOS } from './variantStock';

/**
 * Add-ons offered on the "how would you like to pay?" screen: the admin-curated "You may also like" products of the
 * cart's main item, kept cheap (an impulse add next to a ₹1,500+ cart), in stock, and not already in the cart.
 * They are plain products at their normal price - no offer or discount is implied.
 */
export const ADDON_MAX_PRICE = 600;
export const ADDON_LIMIT = 3;

export const cartProductId = (item) => item?.mongoId || String(item?.id ?? '').split(':')[0];

/** The product whose recommendations to show: the dearest real (price > 0) line, never a free gift. */
export function anchorProductId(cartItems = []) {
  const paid = cartItems.filter((i) => Number(i?.price) > 0);
  if (paid.length === 0) return null;
  const top = paid.reduce((a, b) => (Number(b.price) > Number(a.price) ? b : a));
  return cartProductId(top) || null;
}

/** First active, in-stock variant (or the product itself when it has none), else null. */
function sellableVariant(product) {
  const variants = (product.variantDetails || []).filter((v) => v.isActive !== false);
  if (variants.length === 0) return null;
  return variants.find((v) => !isVariantOutOfStock(v) && Number(v.variantPrice) > 0) || null;
}

export function pickAddOns(product, cartItems = [], { maxPrice = ADDON_MAX_PRICE, limit = ADDON_LIMIT } = {}) {
  const inCart = new Set(cartItems.map(cartProductId));
  const out = [];
  for (const rec of product?.recommendedProductsDetails || []) {
    if (!rec?.productId || inCart.has(String(rec.productId))) continue;
    if (rec.productStatus === 'out_of_stock' || allActiveVariantsOOS(rec)) continue;
    const v = sellableVariant(rec);
    if (!v) continue;
    const price = Number(v.variantPrice);
    if (price > maxPrice) continue;
    out.push({
      productId: String(rec.productId),
      name: rec.productName,
      variant: v.variantName,
      price,
      image: v.variantImage?.[0] || null,
      sku: (v.sku || '').trim(),
      giftWrapEligible: !!rec.giftWrapEligible,
      hasOtherVariants: (rec.variantDetails || []).filter((x) => x.isActive !== false).length > 1,
    });
    if (out.length >= limit) break;
  }
  return out;
}
