// The shop's category pills, in ONE fixed order for every shop page (Shop All
// and each category): product categories, then collections, series, games.
// A fixed order means switching pills never reshuffles the row.
const KIND_ORDER = { category: 0, collection: 1, series: 2, theme: 3, game: 4 };

/** @param {object[]} pages GET /categories rows; `keepSlug` is included even if not indexable (the current page). */
export const shopPills = (pages = [], keepSlug = null) => pages
  .filter((c) => c.slug === keepSlug || ((c.indexable !== false || c.pinned) && c.itemCount > 0))
  .sort((a, b) => (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9));

/** The same rows split the way every shop page shows them: where you are, then what narrows it. */
export const splitPills = (pills = []) => ({
  categories: pills.filter((c) => c.kind === 'category'),
  collections: pills.filter((c) => c.kind !== 'category'),
});
