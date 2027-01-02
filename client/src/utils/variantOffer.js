// A flat "₹N off" that only some variants get (server: modules/promotion/variantOffer.util.js puts it on the
// PDP offers API as `variantOffer: { skus, flatOff }`). Returns what to show next to the selected variant's price.
export function pickVariantOffer(promotions, sku, price) {
  const p = sku ? (promotions || []).find((x) => x?.variantOffer?.skus?.includes(sku)) : null;
  const off = Number(p?.variantOffer?.flatOff);
  const base = Number(price);
  if (!p || !(off > 0) || !(base > off)) return null;
  return { id: p.id, flatOff: off, offerPrice: base - off };
}
