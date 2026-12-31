/**
 * The website's offers on a payment link: the same Promotion Engine and the same
 * line helpers as guest checkout (rp.payment.controller.js guestCreateOrderController),
 * so keep the two in step. A line the team marked `noOffers`, and a custom item,
 * takes no part in any offer.
 */
import Product from "../catalog/product.model.js";
import {
  getActivePromotions, excludeUsageExhaustedPromotions, buildCartContext, evaluatePromotions,
  applyBestPromotionDiscount, createRuleBudgetTracker, withRuleBudget, spendRuleBudget, applicableCap,
  buildMaxDiscountAmountMap, clampCapToDiscountBudget, clampOrderDiscountToBudget,
  getDiscountCandidatesForItem,
} from "../promotion/promotionEngine.util.js";
import { buildGiftOrderLines } from "../promotion/giftClaims.service.js";
import { buildNextOffers } from "./paymentRequest.nextOffers.js";
import { ValidationError } from "../../shared/utils/errors.js";

const value = (lines) => lines.reduce((s, l) => s + l.productSnapshot.priceAtPurchase * l.productSnapshot.quantity, 0);

const assertAvailable = (product, variantName, qty) => {
  const v = product.variantDetails?.find((x) => x.variantName === variantName);
  if (v && (v.variantOutOfStock === true || (v.variantQuantity != null && qty > v.variantQuantity))) {
    throw new ValidationError("Out of stock");
  }
};

export const applyOffers = async (input, { email = "", mobile = "", couponCode = null, paymentMethod, address, gifts: asked = [] } = {}) => {
  const {
    capDiscountedQuantity, applyCheapestItemReward, buildPromotionalGiftSummary,
  } = await import("./rp.payment.controller.js");

  const lines = input.map((l) => ({ ...l, productSnapshot: { originalUnitPrice: l.productSnapshot.priceAtPurchase, ...l.productSnapshot } }));
  const products = await Product.find({ productId: { $in: lines.map((l) => l.productId) } }).lean();
  const productOf = new Map(products.map((p) => [p.productId, p]));
  const orderItems = [];
  const outside = [];
  for (const { noOffers, ...line } of lines) {
    const product = productOf.get(line.productId);
    if (noOffers || !product) { outside.push(line); continue; }
    const s = line.productSnapshot;
    const variantSku = s.variantSku
      || product.variantDetails?.find((v) => v.variantName === s.selectedVariant)?.sku || "";
    orderItems.push({ ...line, variantSku });
  }

  const promotions = await excludeUsageExhaustedPromotions(await getActivePromotions(), { email, mobile });
  const productMeta = new Map(products.map((p) => [p.productId, { category: p.productCategory, subcategory: p.productSubCategory, tags: p.tags || [] }]));
  const cart = orderItems.map((oi) => ({ productId: oi.productId, quantity: oi.productSnapshot.quantity, variantSku: oi.variantSku }));
  const ctx = buildCartContext(cart, {
    subtotal: value(orderItems),
    productMeta,
    customerType: "guest",
    deliveryAddress: address?.pinCode ? { pincode: String(address.pinCode), state: address.state || null, country: "India" } : null,
    appliedCouponCode: couponCode,
    paymentMethod: paymentMethod === "COD" ? "COD" : "PREPAID",
    // The link page has no Apply button, so "tap to apply" offers are applied for the customer.
    appliedOffers: promotions.filter((p) => p.applyMode === "manual").map((p) => String(p._id)),
  });
  // Nothing on the link can take part in an offer.
  const result = evaluatePromotions(cart, ctx, orderItems.length ? promotions : []);

  const budgets = createRuleBudgetTracker(result.discountCandidatesByProduct);
  const maxByPromotion = buildMaxDiscountAmountMap(result.matchedPromotions);
  const saved = new Map();
  const touched = new Map();
  const note = (id, line, qty) => {
    if (!id || qty <= 0) return;
    const byProduct = touched.get(id) || new Map();
    byProduct.set(line.productId, { productName: line.productSnapshot.productName, quantity: (byProduct.get(line.productId)?.quantity || 0) + qty });
    touched.set(id, byProduct);
  };

  const split = [];
  for (const oi of orderItems) {
    const candidates = withRuleBudget(getDiscountCandidatesForItem(result.discountCandidatesByProduct, oi.productId, oi.variantSku), budgets);
    if (!candidates?.length) continue;
    const full = oi.productSnapshot.priceAtPurchase;
    const lower = applyBestPromotionDiscount(full, candidates);
    const id = candidates[0]?.ruleId;
    const cap = clampCapToDiscountBudget(applicableCap(candidates), full - lower, id, saved, maxByPromotion);
    if (!(cap > 0)) continue;
    const units = Math.min(oi.productSnapshot.quantity, cap);
    if (id && (full - lower) * units > 0) saved.set(id, (saved.get(id) || 0) + (full - lower) * units);
    note(id, oi, units);
    const rest = capDiscountedQuantity(oi, full, lower, cap);
    spendRuleBudget(candidates, budgets, units);
    if (rest) split.push(rest);
    if (oi.productSnapshot.priceAtPurchase === 0) oi.productSnapshot.isPromotionalGift = true;
  }
  orderItems.push(...split);
  applyCheapestItemReward(orderItems, result.cheapestItemAdjustments, result.matchedPromotions, saved, result.discountCandidatesByProduct, maxByPromotion);

  // "No offers on this item" also means no free unit of it.
  const excluded = new Set(lines.filter((l) => l.noOffers).map((l) => l.productId));
  const loadProduct = (id) => Product.findOne({ productId: id, productStatus: "in_stock" }).lean();
  const gifts = [];
  const giftChoices = [];
  for (const g of result.freeGifts.filter((x) => x.targetProductId && !excluded.has(x.targetProductId))) {
    // A "choose any one" gift: the design the customer picked, else the first one in stock.
    const product = g.chooseVariant && !g.targetVariantSku ? productOf.get(g.targetProductId) || (await loadProduct(g.targetProductId)) : null;
    const inCart = (v) => [...outside, ...orderItems].filter((l) => l.productId === g.targetProductId && l.productSnapshot.selectedVariant === v.variantName).reduce((n, l) => n + l.productSnapshot.quantity, 0);
    const open = (product?.variantDetails || []).filter((v) => v.sku && v.isActive !== false && v.variantOutOfStock !== true && (v.variantQuantity == null || v.variantQuantity >= (g.quantity || 1) + inCart(v)));
    const wanted = asked.find((a) => a.promotionId === g.promotionId && a.productId === g.targetProductId)?.sku;
    const chosen = open.find((v) => v.sku === wanted) || open[0];
    gifts.push(chosen ? { ...g, targetVariantSku: chosen.sku } : g);
    if (chosen) {
      giftChoices.push({
        promotionId: g.promotionId, productId: g.targetProductId, name: product.productName, sku: chosen.sku,
        options: open.map((v) => ({ sku: v.sku, variant: v.variantName, image: v.variantImage?.[0] || product.productImg || "" })),
      });
    }
  }
  orderItems.push(...(await buildGiftOrderLines({
    gifts,
    products,
    orderItems,
    // Counted only for stock: a gift cannot take what a line outside the offers already has.
    otherItems: outside,
    claimMode: false,
    loadProduct,
    assertAvailable,
    onIssued: (g, product, qty) => note(g.promotionId, { productId: product.productId, productSnapshot: { productName: product.productName } }, qty),
  })));

  let orderDiscount = 0;
  if (result.orderLevelDiscounts?.length) {
    const amounts = result.orderLevelDiscounts.map((d) => (d.type === "percent_off_order" ? value(orderItems) * (Number(d.value) / 100) : Number(d.value)));
    orderDiscount = Math.round(Math.min(Math.max(...amounts, 0), value(orderItems)));
    const id = result.orderLevelDiscounts[amounts.indexOf(Math.max(...amounts))]?.promotionId;
    if (orderDiscount > 0) {
      orderDiscount = clampOrderDiscountToBudget(orderDiscount, id, saved, maxByPromotion);
      if (orderDiscount > 0 && id) saved.set(id, (saved.get(id) || 0) + orderDiscount);
    }
  }

  const all = [...outside, ...orderItems.map(({ variantSku, noOffers, ...l }) => l)];
  for (const l of all) {
    if (!l.productSnapshot.lineType) l.productSnapshot.lineType = "PAID";
  }

  const appliedPromotions = result.matchedPromotions.map((p) => ({
    promotionId: String(p._id), name: p.name, rewardTypes: [...new Set((p.rewards || []).map((r) => r.type))],
    discountAmount: Math.round(saved.get(String(p._id)) || 0),
    discountedProducts: [...(touched.get(String(p._id))?.entries() || [])].map(([productId, v]) => ({ productId, ...v })),
  }));

  return {
    lines: all,
    orderDiscount,
    // Offers on this cart that a coupon would switch off.
    couponClash: result.matchedPromotions.filter((p) => p.combinesWithCoupons === false && !p.linkedCouponCode).map((p) => p.name),
    freeShipping: result.freeShipping,
    appliedPromotions,
    promotionalGifts: buildPromotionalGiftSummary(orderItems, result),
    giftChoices,
    grossSubtotal: Math.round(value(input)),
    // Worked out only when asked for: pressing Pay does not need it.
    nextOffers: (canUseCoupon) => buildNextOffers({ promotions, matched: result.matchedPromotions, ctx, canUseCoupon }),
  };
};
