// A flat "₹N off" that only some variants of a product get (condition and reward are the same
// `productList` of variant SKUs, 1 unit is enough). The PDP offers API is asked per product, so
// without this the page cannot tell which variant the offer is for and shows nothing next to the price.

const toId = (v) => String(v ?? "");

/**
 * @returns {{ skus: string[], flatOff: number } | null}
 *   skus = the variants of `productId` that get the offer, flatOff = rupees off per unit.
 *   null when the promotion is not of that simple shape (the page then shows it as before).
 */
export function variantOfferFor(promotion, productId) {
  const tree = promotion?.conditionTree;
  const rewards = promotion?.rewards || [];
  if (!tree || tree.field !== "productList" || Number(tree.minQuantity || 1) > 1) return null;
  if (rewards.length !== 1 || rewards[0].type !== "flat_off_product") return null;
  const reward = rewards[0];
  const flatOff = Number(reward.value);
  if (!(flatOff > 0) || reward.targetScope?.field !== "productList") return null;

  const pid = toId(productId);
  const skusOf = (items) => (items || [])
    .filter((it) => toId(it.productId) === pid && toId(it.variantSku).trim())
    .map((it) => toId(it.variantSku).trim());
  const inCondition = new Set(skusOf(tree.items));
  // only the variants that are both in the condition and in the reward get the money off
  const skus = skusOf(reward.targetScope.items).filter((s) => inCondition.has(s));
  return skus.length ? { skus: [...new Set(skus)], flatOff } : null;
}

/** Adds `variantOffer` to the display entries that have one. */
export function withVariantOffers(displayList, promotions, productId) {
  const byId = new Map((promotions || []).map((p) => [toId(p._id), p]));
  return displayList.map((entry) => {
    const variantOffer = variantOfferFor(byId.get(toId(entry.id)), productId);
    return variantOffer ? { ...entry, variantOffer } : entry;
  });
}
