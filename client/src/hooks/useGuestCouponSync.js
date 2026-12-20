import { useEffect, useRef } from 'react';
import { evaluateGuestCoupon } from '../utils/couponDiscount';

const DEBOUNCE_MS = 250;
const hasIdentity = (email, mobile) => /\S+@\S+\.\S+/.test(email || '') || /^[6-9]\d{9}$/.test(mobile || '');

/**
 * Keeps a GUEST's applied coupon honest. A guest's discount is worked out in the browser when the coupon is applied,
 * and the code (not its amount) survives a reload or a trip back to the cart, so without this a cart change leaves
 * "applied" on screen with a stale or zero amount. Whenever the cart changes it looks the coupon up again and either
 * reports its real worth (`onValid(discount)`) or reports why it no longer fits (`onInvalid(reason)`).
 *
 * Typing an email or mobile does NOT re-run it (it only runs on cart / coupon changes, debounced). A coupon assigned
 * to a person comes back only for that person's email or mobile, so when the contact details were there on the last
 * run and are blank now, "not found" is not taken to mean "gone": the server re-checks at payment anyway.
 *
 * @param {object} p
 * @param {boolean} p.enabled     guest, a coupon applied, a cart to price (and not the site-offer coupon, which has its own sync)
 * @param {string}  p.code        the applied coupon code
 * @param {number}  p.cartTotal   what the coupon is worth against: the cart total after offers
 * @param {Array}   p.items       [{ productId }] of the cart (coupon product gates are checked against these)
 * @param {string}  p.email       the guest's typed email (read on each run, never a trigger)
 * @param {string}  p.mobile      the guest's typed mobile (same)
 * @param {Function} p.lookup     (args) => ({ unwrap(): Promise<{ data: coupon[] }> }): the coupon lookup mutation
 * @param {Function} p.onValid    (discount: number) => void
 * @param {Function} p.onInvalid  (reason: string) => void
 */
export function useGuestCouponSync({ enabled, code, cartTotal, items, email, mobile, lookup, onValid, onInvalid }) {
  const latest = useRef({});
  latest.current = { email, mobile, lookup, onValid, onInvalid };
  const hadIdentity = useRef(false);

  useEffect(() => {
    if (!enabled || !code) return undefined;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const { email: e, mobile: m, lookup: find, onValid: valid, onInvalid: invalid } = latest.current;
      const identityNow = hasIdentity(e, m);
      const identityBefore = hadIdentity.current;
      hadIdentity.current = identityNow;
      try {
        const res = await find({ code, email: e?.trim() || undefined, mobile: m?.trim() || undefined, items }).unwrap();
        if (cancelled) return;
        const found = (res?.data || [])[0];
        if (!found && identityBefore && !identityNow) return; // contact details cleared since last time: can't tell
        const verdict = evaluateGuestCoupon(found, cartTotal);
        if (verdict.ok) valid(verdict.discount);
        else invalid(verdict.reason);
      } catch {
        /* offline / server hiccup: keep showing what we have, the server re-checks at payment anyway */
      }
    }, DEBOUNCE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [enabled, code, cartTotal, items]);
}

export default useGuestCouponSync;
