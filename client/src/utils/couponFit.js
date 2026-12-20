/**
 * Does a public coupon (from POST /coupon/offers) apply to any of these products?
 * A coupon with no eligibleProductIds works on every product; otherwise at least one
 * of the given product ids must be on its list.
 */
export const couponFitsProducts = (offer, productIds = []) => {
  const eligible = offer?.eligibleProductIds || [];
  if (!eligible.length) return true;
  return productIds.some((id) => id != null && eligible.includes(String(id)));
};

/**
 * The product id of a cart line, the way the checkout page reads it. A line's `id` can be "productId:variant",
 * so a plain `i.id` would not match a coupon's eligibleProductIds for a variant product.
 */
export const cartLineProductId = (i) => String(i?.mongoId || i?.productId || String(i?.id ?? '').split(':')[0] || '');
