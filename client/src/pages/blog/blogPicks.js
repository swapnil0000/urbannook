import { isVariantOutOfStock } from '../../utils/variantStock';

// The exact variants a blog post is about, as shoppable picks, used by every
// product block on the post (strip, sidebar, end card, sticky bar and the
// "Shop the pieces in this story" grid).
//
// - A product with variants listed in post.skus shows those variants, in the
//   order the post lists them: a "Carnage" story shows the Carnage figure, not
//   the first variant of the action-figure product (once the Zoro Asura statue).
// - A product with none of its variants listed shows its first in-stock
//   variant, after the listed ones.
// - Hidden variants (isActive:false) never show.
export const toPicks = (products = [], skus = [], limit = 6) => {
  const order = new Map(skus.map((s, i) => [String(s).toUpperCase(), i]));
  const listed = [];
  const fallback = [];
  for (const p of products) {
    const active = (p.variantDetails || []).filter((v) => v && v.isActive !== false);
    const linked = active.filter((v) => order.has(String(v.sku || '').toUpperCase()));
    const chosen = linked.length ? linked : [active.find((v) => !isVariantOutOfStock(v)) || active[0]].filter(Boolean);
    for (const v of chosen) {
      const pick = {
        key: `${p.productId}-${v.sku}`,
        productId: p.productId,
        sku: v.sku,
        name: v.variantName || p.productName,
        productName: p.productName,
        image: v.variantImage?.[0] || p.productImg || '/assets/logo.webp',
        secondaryImage: v.variantImage?.[1] || null,
        price: Number(v.variantPrice) || 0,
        mrp: Number(v.variantMrp) || 0,
        oos: isVariantOutOfStock(v),
        href: v.sku ? `/product/${p.productId}/${encodeURIComponent(v.sku)}` : `/product/${p.productId}`,
      };
      if (linked.length) listed.push([order.get(String(v.sku).toUpperCase()), pick]);
      else fallback.push(pick);
    }
  }
  listed.sort((a, b) => a[0] - b[0]);
  return [...listed.map(([, pick]) => pick), ...fallback].slice(0, limit);
};
