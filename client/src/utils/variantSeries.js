// Series buttons on the all-designs page (/products/:productId). Only the
// Series saved on the variant in Admin counts here: nothing is guessed from names.
const slugOf = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const variantSeriesSlug = (variant) => slugOf(variant?.series);

// [{ slug, name, count }], biggest series first.
export const variantSeries = (variants = []) => {
  const found = new Map();
  variants.forEach((v) => {
    const slug = variantSeriesSlug(v);
    if (!slug) return;
    const entry = found.get(slug) || { slug, name: String(v.series).trim(), count: 0 };
    entry.count += 1;
    found.set(slug, entry);
  });
  return [...found.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};
