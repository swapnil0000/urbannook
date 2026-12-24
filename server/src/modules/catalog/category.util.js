// Category pages are built from what the shop actually shows: each published
// product's `productCategory`. An admin Category document (matched by
// categoryId, else by name) adds the image and display order. SEO for the
// page comes from Admin → SEO Pages (GET /seo?path=/category/<slug>).
// Products that were never linked to an admin Category still get a page.
// After them come the collection pages (buildCollections below): one per
// franchise and "Anime Katana", built from variants, not whole products.

import { SERIES, seriesOf, soleSeriesOf } from "./series.util.js";

// URL slug: lowercase words joined by "-" ("Pen Stand" → "pen-stand").
// Admin slugs use "_" ("wall_hangings"); both normalise to the same value.
export const toCategorySlug = (s = "") =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// A category page with fewer sellable items than this is "thin" and noindex.
export const MIN_INDEXABLE_ITEMS = 3;

// Variants that are actually on sale (admin can hide one with isActive:false).
export const activeVariants = (p) =>
  (p?.variantDetails || []).filter((v) => v && v.isActive !== false);

/**
 * @param {object[]} products  published, non-addon products
 * @param {object[]} categoryDocs  admin Category documents
 * @returns {object[]} one entry per productCategory, ordered by admin displayOrder then name
 */
export const buildCategories = (products, categoryDocs = []) => {
  const docs = categoryDocs.filter((c) => c && c.isActive !== false);
  const byId = new Map(docs.filter((c) => c.categoryId).map((c) => [c.categoryId, c]));
  const bySlug = new Map(docs.map((c) => [toCategorySlug(c.slug || c.name), c]));

  const out = new Map();
  for (const p of products) {
    if (!p?.productCategory) continue;
    const slug = toCategorySlug(p.productCategory);
    if (!slug) continue;
    const doc = byId.get(p.categoryId) || bySlug.get(slug);
    if (!out.has(slug)) {
      out.set(slug, {
        slug,
        name: p.productCategory,
        image: doc?.image || "",
        displayOrder: doc?.displayOrder ?? Number.MAX_SAFE_INTEGER,
        productIds: [],
        itemCount: 0,
      });
    }
    const entry = out.get(slug);
    entry.productIds.push(p.productId);
    entry.itemCount += activeVariants(p).length || 1;
  }

  const categories = [...out.values()]
    .map((c) => ({ ...c, kind: "category", indexable: c.itemCount >= MIN_INDEXABLE_ITEMS, ...buildSubcategories(c, products, docOf(byId, products, c) || bySlug.get(c.slug)) }))
    .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  const taken = new Set(categories.map((c) => c.slug));
  return [...categories, ...buildCollections(products).filter((c) => !taken.has(c.slug))];
};

// The admin Category doc of a built category: by slug first, else by the
// categoryId its products carry (a category whose doc slug differs from the
// product text, e.g. doc "lamps" for products "Lamp").
const docOf = (byId, products, c) => {
  const ids = new Set(c.productIds);
  const p = products.find((x) => ids.has(x.productId) && x.categoryId && byId.has(x.categoryId));
  return p ? byId.get(p.categoryId) : null;
};

/**
 * Sub-category pages (/category/<cat>/<sub>), straight from the admin Category
 * doc's `subcategories` (Admin → Categories): adding, renaming or reordering a
 * sub there needs no code change here. A product belongs to a sub when its
 * productSubCategory TEXT (or the sub's slug) matches the sub (same rule as
 * promotions, which also match by name). Only subs that have published
 * products are listed. The URL slug comes from the sub's NAME (renames keep the
 * admin slug as an identity, so "Brake Caliper Lamp" → "Desk Lamps" keeps
 * slug brake_caliper_lamp; the URL still reads desk-lamps); old URL slugs of
 * renamed subs (admin `previousUrlSlugs`) redirect to the current one.
 * Off unless the admin turned on `showSubcategories` for the category (Admin →
 * Categories): then its sub pages, the sub chips on its page, its Shop All
 * phone rows (one per sub) and its sitemap entries appear together. Every
 * other category stays exactly as before.
 * @returns {{ subcategories: object[] }}
 */
export const buildSubcategories = (c, products, doc) => {
  if (!doc?.showSubcategories) return { subcategories: [] };
  const subs = (doc.subcategories || [])
    .map((s, i) => ({ s, i }))
    // 0 / unset = creation order (same as the admin Categories workspace)
    .sort((a, b) => (a.s.displayOrder || 1e9) - (b.s.displayOrder || 1e9) || a.i - b.i)
    .map(({ s }) => s)
    .filter((s) => s && s.name);
  const ids = new Set(c.productIds);
  const mine = products.filter((p) => ids.has(p.productId));
  const list = [];
  for (const s of subs) {
    const keys = new Set([toCategorySlug(s.name), toCategorySlug(s.slug)].filter(Boolean));
    const ps = mine.filter((p) => keys.has(toCategorySlug(p.productSubCategory)));
    if (!ps.length) continue;
    const slug = toCategorySlug(s.name);
    if (list.some((x) => x.slug === slug)) continue;
    const itemCount = ps.reduce((n, p) => n + (activeVariants(p).length || 1), 0);
    list.push({
      slug,
      name: s.name,
      matchKeys: [...keys],
      previousSlugs: (s.previousUrlSlugs || []).map(toCategorySlug).filter((x) => x && x !== slug),
      productIds: ps.map((p) => p.productId),
      itemCount,
      indexable: itemCount >= MIN_INDEXABLE_ITEMS,
    });
  }
  return { subcategories: list };
};

// Katana variants: the wooden and LED katana products (sub-category "katana" /
// "LED Katana"), minus the display stands that share the "katana" sub-category.
const isKatanaVariant = (p, v) =>
  /^(katana|led-?katana|ledkatana)$/.test(toCategorySlug(p.productSubCategory)) &&
  /katana|sword|blade/i.test(v.variantName || "") &&
  !/stand/i.test(v.variantName || "");

// The series set on the variant in Admin wins; without one it is read from the
// names (series.util.js). An admin-set series is `pinned`: its pill shows even
// while the page is too small to be indexed. A new name that is not on an anime
// product is a "theme", which keeps it out of the Anime menu.
const seriesMeta = (p, v) => {
  const typed = String(v.series || "").trim();
  const slug = toCategorySlug(typed);
  const known = slug
    ? SERIES.find((s) => s.slug === slug || toCategorySlug(s.name) === slug)
    : seriesOf(v.variantName) || soleSeriesOf(p.productName);
  const pinned = slug ? { pinned: true } : {};
  if (known) return { slug: known.slug, name: known.name, kind: known.kind === "game" ? "game" : "series", ...pinned };
  if (!slug) return null;
  return { slug, name: typed, kind: toCategorySlug(p.productCategory) === "anime" ? "series" : "theme", ...pinned };
};

/**
 * Collection pages that cut across products at the VARIANT level: one page per
 * franchise (Demon Slayer, One Piece, … and one for video games, see
 * series.util.js), plus "Anime Katana" (every wooden and LED katana). Same
 * shape as a category, plus `variantSkus`: categoryDetails returns only those
 * variants of each product, so the Demon Slayer page lists Zenitsu's wooden AND
 * LED katana but not Zoro's.
 */
export const buildCollections = (products) => {
  const out = new Map();
  const add = (meta, p, v) => {
    if (!out.has(meta.slug)) out.set(meta.slug, { ...meta, image: "", displayOrder: Number.MAX_SAFE_INTEGER, productIds: [], variantSkus: [], itemCount: 0 });
    const c = out.get(meta.slug);
    if (meta.pinned) c.pinned = true;
    // Any non-anime item makes it a theme, whatever the product order.
    if (meta.kind === "theme") c.kind = "theme";
    if (!c.productIds.includes(p.productId)) c.productIds.push(p.productId);
    c.variantSkus.push(v.sku);
    c.itemCount += 1;
  };
  for (const p of products) {
    for (const v of activeVariants(p)) {
      if (!v.sku) continue;
      if (isKatanaVariant(p, v)) add({ slug: "anime-katana", name: "Anime Katana", kind: "collection" }, p, v);
      // The variant's own name first. A product name is trusted only when it
      // names ONE series: an umbrella title listing several used to hand every
      // variant under it the first series mentioned.
      const meta = seriesMeta(p, v);
      if (meta) add(meta, p, v);
    }
  }
  return [...out.values()]
    .map((c) => ({ ...c, indexable: c.itemCount >= MIN_INDEXABLE_ITEMS }))
    .sort((a, b) => b.itemCount - a.itemCount || a.name.localeCompare(b.name));
};
