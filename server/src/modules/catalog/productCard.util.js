// Product "card" for API v2 list views (grid, category page, header search,
// footer, cart drawer, home hero, PDP recommendations).
//
// Allow-list: only the fields named here are sent. A new field on the product
// model stays on the server until it is added here on purpose, so lists stay
// small and admin-only fields (tax codes, who edited) never leak. The full
// product is GET /api/v2/products/:productId.
const PRODUCT_FIELDS = [
  "productId", "productName", "productImg", "secondaryImages", "productCategory", "productSubCategory",
  "tags", "productStatus", "priority", "createdAt", "effectivePrice", "effectiveMrp", "color",
  "giftWrapEligible", "isCustomizable", "isCodAvailable", "variantTitleTemplate",
  "soldLast7Days", "soldRecent", "soldTotal",
  "comboProductIds", // cart drawer's "Complete the set"
];
const VARIANT_FIELDS = [
  "_id", "sku", "variantName", "variantPrice", "variantMrp", "variantImage", "variantType", "variantGroup",
  "variantSubTag", "series", "variantOutOfStock", "variantQuantity", "isActive",
  "soldLast7Days", "soldRecent", "soldTotal",
];
// Images per card: one per variant. A product with a single variant keeps its
// gallery (home hero tiles rotate it). The home carousel also rotates the first
// product's first-variant gallery, see toProductGrid.
const SECONDARY_IMAGES = 3;

const pick = (source, fields) =>
  Object.fromEntries(fields.filter((f) => source[f] !== undefined && source[f] !== "").map((f) => [f, source[f]]));

export const toProductCard = (p) => {
  if (!p || typeof p !== "object") return p;
  const out = pick(p, PRODUCT_FIELDS);
  if (Array.isArray(out.secondaryImages)) out.secondaryImages = out.secondaryImages.slice(0, SECONDARY_IMAGES);
  if (Array.isArray(p.variantDetails)) {
    const images = p.variantDetails.length === 1 ? Infinity : 1;
    out.variantDetails = p.variantDetails.map((v) => {
      const card = pick(v, VARIANT_FIELDS);
      if (Array.isArray(card.variantImage)) card.variantImage = card.variantImage.slice(0, images);
      return card;
    });
  }
  return out;
};

export const toProductCards = (list) => (Array.isArray(list) ? list.map(toProductCard) : []);

// Product page: the whole product, minus fields only the admin panel needs
// (who edited it, tax and catalogue codes).
const ADMIN_ONLY_FIELDS = ["contentUpdatedBy", "contentUpdatedAt", "updatedBy", "disableAutoPush", "hsnCode", "gstRate", "categoryCode", "familyCode"];

export const toProductDetail = (p) =>
  Object.fromEntries(Object.entries(p).filter(([field]) => !ADMIN_ONLY_FIELDS.includes(field)));

// A product grid page. On page 1 the first card keeps the whole gallery of its
// first variant: the home page's carousel shows the first product when the
// admin has set no hero slides and nothing is tagged featured.
export const toProductGrid = (list, page = 1) => {
  const cards = toProductCards(list);
  const gallery = list?.[0]?.variantDetails?.[0]?.variantImage;
  if (page === 1 && gallery && cards[0].variantDetails?.[0]) cards[0].variantDetails[0].variantImage = gallery;
  return cards;
};
