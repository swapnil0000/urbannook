/**
 * The offers a payment link cart has not got yet, and what to add to get each one.
 * Only offers that adding items (or typing a coupon) really completes are listed: one that needs
 * another payment method, an account or a pincode, or that an offer already on the cart shuts out, is left out.
 */
import Product from "../catalog/product.model.js";
import { evaluateConditionTree, promotionCouponGateOk, quantityForConditionLeaf, resolveStacking } from "../promotion/promotionEngine.util.js";
import { buildPromotionDisplayList } from "../promotion/promotionPresentation.service.js";
import { attachRecommendations } from "../promotion/promotion.controller.js";

const MAX_OFFERS = 8;
const MAX_PRODUCTS = 12;
const TAXONOMY = { category: "productCategory", subcategory: "productSubCategory", tag: "tags" };
const ITEM_FIELDS = ["product", "productList", ...Object.keys(TAXONOMY)];

const leavesOf = (node) => (!node ? [] : node.op ? (node.children || []).flatMap(leavesOf) : [node]);

/** Can the condition still be met by putting more in the cart? */
const reachable = (node, ctx) => {
  if (evaluateConditionTree(node, ctx)) return true;
  if (node.op === "NOT") return false;
  if (node.op === "OR") return (node.children || []).some((c) => reachable(c, ctx));
  if (node.op) return (node.children || []).every((c) => reachable(c, ctx));
  const operator = node.operator || "gte";
  if (ITEM_FIELDS.includes(node.field)) {
    return ["gte", "eq", "between"].includes(operator) && quantityForConditionLeaf(node, ctx) < Number(node.minQuantity ?? 1);
  }
  return ["cartSubtotal", "cartQuantity"].includes(node.field) && operator === "gte";
};

/** The engine needs a product's category / tags to see that adding it counts. */
const withTaxonomy = async (ctx, promotions) => {
  const or = promotions.flatMap((p) => leavesOf(p.conditionTree)).filter((l) => TAXONOMY[l.field]).map((l) => ({ [TAXONOMY[l.field]]: l.value }));
  if (!or.length) return ctx;
  const found = await Product.find({ $or: or, productStatus: "in_stock" }, { productId: 1, productCategory: 1, productSubCategory: 1, tags: 1 }).lean();
  const meta = found.map((p) => [p.productId, { category: p.productCategory, subcategory: p.productSubCategory, tags: p.tags || [] }]);
  return { ...ctx, productMeta: new Map([...meta, ...ctx.productMeta]) };
};

/**
 * @param {(code: string) => Promise<boolean>} canUseCoupon  is this coupon open to this customer?
 */
export const buildNextOffers = async ({ promotions, matched, ctx: cartCtx, canUseCoupon }) => {
  const matchedIds = new Set(matched.map((p) => String(p._id)));
  const survivors = (p) => resolveStacking([...matched.filter((m) => String(m._id) !== String(p._id)), p]);
  const open = promotions.filter((p) => (p.placements?.includes("checkout") ?? true)
    && (promotionCouponGateOk(p, cartCtx)
      ? p.combinesWithCoupons !== false || !cartCtx.appliedCouponCode || Boolean(p.linkedCouponCode)
      // A coupon offer is listed once only its code is missing.
      : !cartCtx.appliedCouponCode && evaluateConditionTree(p.conditionTree, cartCtx))
    && reachable(p.conditionTree, cartCtx)
    && survivors(p).includes(p));

  const ctx = await withTaxonomy(cartCtx, open);
  const byId = new Map(open.map((p) => [String(p._id), p]));
  const shown = buildPromotionDisplayList(open, ctx, { placement: "checkout", appliedPromotionIds: matchedIds })
    .filter((m) => m.fullyFunctional && (m.couponCodeToEnter || m.rewardTargetPending || (!m.qualifying && m.progress)))
    .sort((a, b) => (b.progress?.fraction ?? 1) - (a.progress?.fraction ?? 1))
    .slice(0, MAX_OFFERS);
  // The shared text has none for "any 2 from a category"; without a text no products are looked up.
  for (const m of shown) {
    if (m.progressText || !m.progress || m.couponCodeToEnter || m.rewardTargetPending) continue;
    const { mode, target, current } = m.progress;
    m.progressText = mode === "quantity" ? `Add ${target - current} more of these items to unlock this offer.` : "Add eligible products to move closer to this offer.";
  }
  await attachRecommendations(shown, byId, ctx);

  const list = await Promise.all(shown.map(async (m) => {
    const promotion = byId.get(m.id);
    const products = m.couponCodeToEnter ? [] : m.recommendedProducts
      .filter((c) => c.price > 0)
      .slice(0, MAX_PRODUCTS)
      .map((c) => ({ productId: c.productId, sku: c.sku || "", variant: c.variantName || "", name: c.productName, image: c.image, price: c.price, offerPrice: c.offerPrice ?? null }));
    let text = m.progressText;
    if (m.couponCodeToEnter) {
      if (!(await canUseCoupon(m.couponCodeToEnter))) return null;
      text = `Use coupon ${m.couponCodeToEnter} to get it.`;
    } else if (m.rewardTargetPending) {
      text = `Add one of these to get ${m.savingsText || "this offer"}.`;
    }
    // One product completes it: name it.
    const names = [...new Set(products.map((p) => p.name))];
    if (names.length === 1 && text) text = text.replace(/of (this item|these items)/, names[0]).replace("one of these", names[0]);
    // Nothing left in stock that would complete it.
    const needsProduct = m.rewardTargetPending || (!m.couponCodeToEnter && leavesOf(promotion.conditionTree).some((l) => ITEM_FIELDS.includes(l.field) && !evaluateConditionTree(l, ctx)));
    if (!text || (needsProduct && !products.length)) return null;
    const left = survivors(promotion);
    return {
      id: m.id,
      title: m.title,
      reward: promotion.rewards?.[0]?.label || m.savingsText || "",
      text,
      coupon: m.couponCodeToEnter || null,
      progress: m.couponCodeToEnter ? null : m.rewardTargetPending ? 0.9 : m.progress.fraction,
      products,
      // The cart already earned it and some of these cost nothing: the page shows it beside the items.
      freePick: Boolean(m.rewardTargetPending) && products.some((p) => p.offerPrice === 0),
      // The two cannot be had together: say so before the customer adds anything.
      replaces: matched.filter((x) => !left.includes(x) && String(x._id) !== m.id).map((x) => x.name),
    };
  }));
  return list.filter(Boolean);
};
