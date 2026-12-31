/**
 * The customer's cart on the payment link page: the team's lines with changed quantities, and added products.
 * Price, name and stock always come from the catalogue, never from the page.
 */
import Product from "../catalog/product.model.js";
import { resolveOrderVariant } from "../catalog/variantMatch.js";
import siteConfig from "../../shared/config/site.config.js";
import { ValidationError } from "../../shared/utils/errors.js";

const MAX_LINES = 10;
const MAX_QTY = 10;

/** Same product and design asked twice is one line; a stable order, so two requests can be compared. */
export const cleanExtras = (raw) => {
  if (raw == null) return [];
  if (!Array.isArray(raw) || raw.length > MAX_LINES) throw new ValidationError(`You can add up to ${MAX_LINES} more items.`);
  const byKey = new Map();
  for (const item of raw) {
    const productId = String(item?.productId || "");
    const sku = String(item?.sku || "");
    const variant = String(item?.variant || "");
    const quantity = Number(item?.quantity);
    if (!productId || !Number.isInteger(quantity) || quantity < 1) throw new ValidationError("Check the items you added.");
    const key = `${productId}|${sku || variant}`;
    const total = (byKey.get(key)?.quantity || 0) + quantity;
    if (total > MAX_QTY) throw new ValidationError(`You can add up to ${MAX_QTY} of one item.`);
    byKey.set(key, { productId, sku, variant, quantity: total });
  }
  return [...byKey.keys()].sort().map((k) => byKey.get(k));
};

/** Same cart, same key: two requests can be compared. */
export const cartKey = (lines) => lines.map((l) => `${l.productId}|${l.productSnapshot?.variantSku ?? ""}|${l.productSnapshot?.productName}|${l.productSnapshot?.quantity}`).sort().join(",");

/** The design the line is for. A product with designs never goes through without one. */
const designOf = (product, extra) => {
  const variants = product.variantDetails || [];
  if (!variants.length) return null;
  const found = resolveOrderVariant(product, { sku: extra.sku, name: extra.variant || "N/A" }, (m) => new ValidationError(m));
  const variant = found || (variants.length === 1 ? variants[0] : null);
  if (!variant || variant.isActive === false) throw new ValidationError(`Choose a design of "${product.productName}" again.`);
  return variant;
};

const keyOf = (productId, variant) => `${productId}|${variant?.sku || variant?.variantName || ""}`;

/** Order lines for the added products. `teamLines` (the link's own) use up stock too. */
export const buildExtraLines = async (raw, teamLines = []) => {
  const extras = cleanExtras(raw);
  if (!extras.length) return [];
  const products = await Product.find({
    productId: { $in: extras.map((e) => e.productId) }, productStatus: "in_stock", isPublished: { $ne: false },
  }).lean();

  // Counted by the design it resolves to, not by what the page sent.
  const byDesign = new Map();
  for (const extra of extras) {
    const product = products.find((p) => p.productId === extra.productId);
    if (!product) throw new ValidationError("One of the added items is no longer available.");
    const variant = designOf(product, extra);
    const key = keyOf(product.productId, variant);
    byDesign.set(key, { product, variant, quantity: (byDesign.get(key)?.quantity || 0) + extra.quantity });
  }

  return [...byDesign.values()].map(({ product, variant, quantity }) => {
    const label = [product.productName, variant?.variantName].filter(Boolean).join(" — ");
    if (quantity > MAX_QTY) throw new ValidationError(`You can add up to ${MAX_QTY} of one item.`);
    const taken = teamLines.reduce((n, line) => {
      const snap = line.productSnapshot || {};
      const same = line.productId === product.productId && (!variant || (snap.variantSku
        ? snap.variantSku === variant.sku
        : (snap.selectedVariant || "") === (variant.variantName || "")));
      return same ? n + (Number(snap.quantity) || 0) : n;
    }, 0);
    const left = variant?.variantQuantity;
    if (variant?.variantOutOfStock === true || (left != null && quantity + taken > left)) {
      throw new ValidationError(`"${label}" does not have that many in stock.`);
    }
    const price = Number(variant?.variantPrice || product.variantDetails?.[0]?.variantPrice || 0);
    if (!(price > 0)) throw new ValidationError(`"${label}" cannot be added here.`);
    return {
      productId: product.productId,
      productSnapshot: {
        productName: product.productName,
        productImg: variant?.variantImage?.[0] || product.productImg || siteConfig.fallbackProductImage,
        quantity,
        productCategory: product.productCategory,
        productSubCategory: product.productSubCategory,
        priceAtPurchase: price,
        originalUnitPrice: price,
        selectedVariant: variant?.variantName || "N/A",
        variantTitleTemplate: product.variantTitleTemplate || "",
        variantSku: variant?.sku || "",
        lineType: "PAID",
      },
    };
  });
};

const sameDesign = (a, b) => a.productId === b.productId && a.productSnapshot.selectedVariant === b.productSnapshot.selectedVariant;

/** Refuses what the website would: a product or design that is off sale, sold out or short. `only`: check just these of the lines. */
export const assertInStock = async (lines, only = lines) => {
  const products = await Product.find({ productId: { $in: only.map((l) => l.productId) } }).lean();
  for (const line of only) {
    const { selectedVariant, productName } = line.productSnapshot;
    const product = products.find((p) => p.productId === line.productId);
    if (!product && line.productId.startsWith("CUS-UN-")) continue; // a custom item has no stock
    const variant = product?.variantDetails?.find((v) => v.variantName === selectedVariant);
    const label = [productName, variant?.variantName].filter(Boolean).join(" — ");
    if ((product?.variantDetails?.length && !variant) || product?.productStatus !== "in_stock" || variant?.isActive === false
      || variant?.variantOutOfStock === true || (variant?.variantQuantity != null && variant.variantQuantity <= 0)) {
      throw new ValidationError(`"${label}" is out of stock.`);
    }
    if (variant?.variantQuantity != null && linesQuantity(lines.filter((l) => sameDesign(l, line))) > variant.variantQuantity) {
      throw new ValidationError(`"${label}" does not have that many in stock (${variant.variantQuantity} left).`);
    }
  }
};

/** The team's lines with the customer's quantities (`raw`: one per line, 0 removes it). Prices stay as on the link; more of an item must be in stock. */
export const editTeamLines = async (lines, raw) => {
  if (raw == null) return lines;
  if (!Array.isArray(raw) || raw.length !== lines.length) throw new ValidationError("Please reload the page and check your items.");
  const edited = lines.map((line, i) => {
    const quantity = raw[i];
    const was = line.productSnapshot.quantity;
    if (!Number.isInteger(quantity) || quantity < 0) throw new ValidationError("Check the quantity of your items.");
    if (quantity > was && !(line.productSnapshot.priceAtPurchase > 0)) throw new ValidationError("You cannot take more of a free item.");
    if (quantity > Math.max(MAX_QTY, was)) throw new ValidationError(`You can take up to ${MAX_QTY} of one item.`);
    return { line: { ...line, productSnapshot: { ...line.productSnapshot, quantity } }, more: quantity > was };
  });
  const kept = edited.map((e) => e.line).filter((l) => l.productSnapshot.quantity > 0);
  const more = edited.filter((e) => e.more).map((e) => e.line);
  if (more.length) await assertInStock(kept, more);
  return kept;
};

const linesQuantity = (lines) => lines.reduce((n, l) => n + l.productSnapshot.quantity, 0);

export const linesTotal = (lines) => lines.reduce((s, l) => s + l.productSnapshot.priceAtPurchase * l.productSnapshot.quantity, 0);
