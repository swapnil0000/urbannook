/**
 * Which variant of a product a cart / order line means.
 *
 * Lines used to be matched by exact variantName only. When a variant was renamed in the admin
 * (e.g. "Yoriichi LED Katana" → "Yoriichi LED (Red) Katana") or a name differed only in spacing,
 * old carts matched nothing and order creation silently took the FIRST variant's price, skipped
 * the stock check and stored no sku. Now:
 *   1. sku (stable, sent by the client / stored in the cart) wins;
 *   2. else the exact name;
 *   3. else the same name ignoring case and spacing ("( Blue )" = "(Blue)"), if exactly one matches;
 *   4. else nothing — the caller must refuse the line (never guess another variant).
 */
export const normVariantName = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim();

const NO_VARIANT = new Set(["", "n/a", "standard variant"]);

/** True when the line names no specific variant (single-design products, legacy "N/A"). */
export const isNoVariant = (name) => NO_VARIANT.has(normVariantName(name));

/** The product's variant for { sku, name }, or null. Never falls back to another variant. */
export function findVariant(product, { sku, name } = {}) {
  const list = Array.isArray(product?.variantDetails) ? product.variantDetails : [];
  if (!list.length) return null;
  if (sku) {
    const bySku = list.find((v) => v?.sku && v.sku === sku);
    if (bySku) return bySku;
  }
  if (name == null) return null;
  const exact = list.find((v) => v?.variantName === name);
  if (exact) return exact;
  if (isNoVariant(name)) return null;
  const n = normVariantName(name);
  const same = list.filter((v) => normVariantName(v?.variantName) === n);
  return same.length === 1 ? same[0] : null;
}

/**
 * The variant an order line must use, or throws a shopper-readable error when the line names a
 * variant this product no longer has. Lines with no variant ("N/A") on a product with variants
 * keep the old behaviour (first variant) — that is how single-design products are stored.
 */
export function resolveOrderVariant(product, { sku, name }, makeError) {
  const list = Array.isArray(product?.variantDetails) ? product.variantDetails : [];
  if (!list.length) return null;
  const v = findVariant(product, { sku, name });
  if (v) return v;
  if (isNoVariant(name)) return null; // no specific option chosen: caller keeps its single-design handling
  throw makeError(
    `"${product.productName}${name && !isNoVariant(name) ? ` — ${name}` : ""}" is no longer available in this option. ` +
      "Please remove it from your cart and add it again from the product page.",
  );
}
