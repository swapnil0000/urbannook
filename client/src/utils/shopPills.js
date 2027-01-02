import { CATEGORY_LABEL, CATEGORY_PRIORITY } from './categoryUrl';

// The shop's category chips, in ONE fixed order for every shop page (Shop All
// and each category): product categories, then collections, series, games.
// A fixed order means switching pages never reshuffles them.
const KIND_ORDER = { category: 0, collection: 1, series: 2, theme: 3, game: 4 };
// The header's categories (Gaming …) are offered here too while they are still small.
const inHeader = (c) => c.kind === 'category' && CATEGORY_PRIORITY.includes(c.name);

/** @param {object[]} pages GET /categories rows; `keepSlug` is included even if not indexable (the current page). */
export const shopPills = (pages = [], keepSlug = null) => pages
  .filter((c) => c.slug === keepSlug || ((c.indexable !== false || c.pinned || inHeader(c)) && c.itemCount > 0))
  .sort((a, b) => (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9));

// Anime Katana (a collection) is a kind of product, so it sits with the categories.
const byCategory = (c) => c.kind === 'category' || c.kind === 'collection';

/** ShopBrowse's Category and Series tabs. `slug` = the open page, null on Shop All. */
export const browseTabs = (pages = [], slug = null) => {
  const pills = shopPills(pages, slug);
  const chip = (c) => ({ key: c.slug, slug: c.slug, label: CATEGORY_LABEL[c.name] || c.name, to: `/category/${c.slug}`, active: c.slug === slug });
  const series = pills.filter((c) => !byCategory(c)).map(chip);
  return [
    { key: 'category', label: 'Category', navLabel: 'Shop categories', chips: [{ key: 'all', label: 'All', to: '/products', active: !slug }, ...pills.filter(byCategory).map(chip)] },
    ...(series.length ? [{ key: 'series', label: 'Series', navLabel: 'Shop series', chips: series }] : []),
  ];
};
