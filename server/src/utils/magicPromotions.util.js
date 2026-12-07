import mongoose from "mongoose";
import { buildCartContext, evaluatePromotions } from "./promotionEngine.util.js";
import Promotion from "../model/promotion.model.js";

/**
 * A promotion marked "does not combine with coupons" (combinesWithCoupons:false, no linkedCouponCode) is dropped by the
 * storefront engine when a coupon is applied. A Magic order cannot drop it: the promotion is already baked into the
 * order's line items, and Razorpay's modal applies a coupon on top. So for Magic the same rule is enforced the other
 * way round: the coupon is refused (and not listed) on an order that already carries such a promotion. Same test as
 * promotionEngine's promotionCombinesWithCouponsOk.
 */
export const promotionBlocksCoupon = (promotion) =>
  promotion?.combinesWithCoupons === false && !promotion?.linkedCouponCode;

/**
 * The first promotion on this order that refuses coupons, or null. Looks the promotions up by the ids snapshotted in
 * `order.appliedPromotions` (their current flags, even if the promotion has since ended). Never throws: an order
 * without promotions, an unreadable id or a lookup failure all mean "no block", so Magic keeps working as before.
 */
export const findCouponBlockingPromotion = async (order) => {
  const ids = (order?.appliedPromotions || [])
    .map((p) => String(p?.promotionId || ""))
    .filter((id) => mongoose.isValidObjectId(id));
  if (ids.length === 0) return null;
  try {
    const docs = await Promotion.find({ _id: { $in: ids } }, { name: 1, combinesWithCoupons: 1, linkedCouponCode: 1 }).lean();
    return docs.find(promotionBlocksCoupon) || null;
  } catch (err) {
    console.warn("[MAGIC] could not check the order's promotions for coupon rules:", err?.message);
    return null;
  }
};
/**
 * Which coupons the Razorpay Magic coupon sheet may list for ONE order.
 *
 * Razorpay renders whatever the Get Promotions callback returns, to whoever is
 * in the modal — there is no greying out. So the list must already be filtered
 * down to coupons this customer can really redeem on this order. `validate` is
 * the storefront's own eligibility check (validateNewCoupon), so the sheet can
 * never promise what Apply Promotions would refuse.
 *
 * Never listed, though still redeemable by typing the code (Apply Promotions
 * runs the same validation): hidden coupons. Never listed and never redeemable:
 * test and internal coupons.
 */
export const selectMagicSheetCoupons = async (coupons, validate) => {
  const out = [];
  for (const c of coupons) {
    if (!c?.code) continue;
    if (c.isHidden === true || c.isTest === true || c.isInternal === true) continue;
    if (c.discountType === "INTERNAL_TEST") continue;
    try {
      await validate(c);
      out.push(c);
    } catch {
      // Not redeemable by this customer on this order — keep it off their sheet.
    }
  }
  return out;
};

/**
 * Whose email / mobile a Magic coupon check is run against.
 *
 * Razorpay sends the `contact`/`email` typed in its modal — which we prefill
 * from what the customer already gave us at checkout, and which they may change.
 * Whatever Razorpay sends wins; anything it leaves out falls back to what we
 * already hold on the order, so a customer is never treated as anonymous just
 * because a callback carried no contact.
 *
 *  · signed-in order → the account's own identity ONLY (profile + WhatsApp-verified number + email, read from the
 *    user record). A number typed in the modal is unverified, so it never unlocks a coupon for a signed-in customer.
 *  · guest order     → typed-in contact, else the contact captured on the order.
 *
 * @param {object} p
 * @param {object} p.order           the Magic order ({ userId, isGuestOrder, guestInfo, senderMobile })
 * @param {string} [p.payloadEmail]
 * @param {string} [p.payloadMobile] already stripped to 10 digits
 * @param {{email: string|null, mobiles: string[]}} [p.account] from getUserCouponIdentity, signed-in orders only
 * @returns {{ email: string|null, mobile: string|string[]|null }}
 */
export const resolveMagicCouponIdentity = ({ order, payloadEmail, payloadMobile, account }) => {
  if (order?.userId && !order?.isGuestOrder && account) {
    return { email: account.email || null, mobile: [...new Set(account.mobiles || [])] };
  }
  return {
    email: payloadEmail || order?.guestInfo?.email || null,
    mobile: payloadMobile || order?.guestInfo?.mobile || order?.senderMobile || null,
  };
};

/**
 * Does applying `code` inside the Magic modal unlock free shipping on this order?
 *
 * Magic creates the order BEFORE the customer picks a coupon, so order-create never saw it and
 * the shipping callback (which charges the fee) can't know about it either. A free_shipping
 * Promotion linked to the coupon (linkedCouponCode) therefore has to be evaluated here, with
 * the coupon applied, over the order's own cart. Only promotions linked to this exact code are
 * candidates, so nothing else can change the answer.
 *
 * `promotions` = active promotions; `items` = [{productId, quantity, variantSku}].
 */
export const couponUnlocksFreeShipping = (promotions, code, items, { subtotal, productMeta, isGuest } = {}) => {
  const cleanCode = String(code || "").toUpperCase().trim();
  const linked = (promotions || []).filter(
    (p) => p.linkedCouponCode === cleanCode && (p.rewards || []).some((r) => r.type === "free_shipping"),
  );
  if (!cleanCode || !linked.length) return false;
  const ctx = buildCartContext(items, {
    subtotal,
    productMeta,
    customerType: isGuest ? "guest" : "registered",
    appliedCouponCode: cleanCode,
    paymentMethod: "PREPAID", // Magic is always paid online
  });
  return Boolean(evaluatePromotions(items, ctx, linked).freeShipping);
};
