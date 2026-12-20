import { useState } from 'react';
import { useGetAvailableCouponsQuery } from '../store/api/userApi';
import { useUI } from '../hooks/useRedux';
import { calcLocalDiscount } from '../utils/couponDiscount';
import CouponInput from './CouponInput';

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

// Coupons listed before "Show all": keeps the card short, every coupon is one tap away.
const COLLAPSED = 2;

// Ticket notches are cut out of the card with a mask, so they show the real page background.
const NOTCH = 'radial-gradient(circle 7px at 100% 50%, #0000 97%, #000) right / 51% 100% no-repeat, linear-gradient(#000, #000) left / 51% 100% no-repeat';
const ticketMask = { WebkitMask: NOTCH, mask: NOTCH };

/**
 * The "Coupons" card on the "How would you like to pay?" screen. Prepaid goes straight to Razorpay Magic, so this
 * is the only place to pick a coupon before paying: a code box, then the coupons that exist for this cart as
 * tickets. Nothing applies by itself, only when the shopper taps Apply. A coupon the cart does not qualify for
 * yet stays visible but locked, with how much more to add.
 */
const CheckoutCouponTickets = ({ appliedCoupon, discount = 0, cartTotal = 0, isGuest, userId, items, guestEmail, guestMobile, onApplied, onRemove }) => {
  const { data, isLoading } = useGetAvailableCouponsQuery({ userId, items });
  const { showNotification } = useUI();
  const [applying, setApplying] = useState(null);
  const [all, setAll] = useState(false);

  const coupons = (data?.data || [])
    .map((c) => {
      const shortfall = Math.max(0, (c.minCartValue || 0) - cartTotal);
      const savings = calcLocalDiscount(c, cartTotal);
      return { ...c, shortfall, savings, eligible: shortfall === 0 && savings > 0 };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.savings - a.savings || a.shortfall - b.shortfall);

  const apply = async (coupon) => {
    if (applying || appliedCoupon) return;
    // greyed-out coupon: tell the shopper why instead of applying it (or hiding it)
    if (!coupon.eligible) {
      showNotification(
        coupon.shortfall > 0
          ? `This order doesn't satisfy the coupon conditions - add ${inr(coupon.shortfall)} more to use ${coupon.code}`
          : "This order doesn't satisfy the coupon conditions",
        'error',
      );
      return;
    }
    setApplying(coupon.code);
    try {
      if (isGuest) {
        onApplied({ code: coupon.code, discount: coupon.savings, couponData: coupon });
        showNotification(`Coupon applied! You save ${inr(coupon.savings)}`, 'success');
      } else {
        // the server validates and prices it; onApplied stores the result on the cart
        await onApplied({ code: coupon.code });
      }
    } catch (err) {
      showNotification(err?.data?.message || 'Could not apply coupon', 'error');
    } finally {
      setApplying(null);
    }
  };

  const card = 'mt-4 rounded-2xl border border-gray-200 bg-white p-4';

  if (appliedCoupon) {
    return (
      <section className={card} aria-label="Coupons">
        <h2 className="text-[17px] font-bold leading-none text-ink">Coupons</h2>
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-gray-50 px-3.5 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-emerald-500 text-emerald-600">
            <i className="fa-solid fa-check text-[12px]" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold text-ink">{discount > 0 ? `${inr(discount)} saved with ${appliedCoupon}` : `${appliedCoupon} applied`}</p>
            <p className="text-[12px] text-gray-500">Coupon applied</p>
          </div>
          <button type="button" onClick={onRemove} className="min-h-10 px-1 text-[12px] font-extrabold uppercase tracking-wider text-rose-500">Remove</button>
        </div>
      </section>
    );
  }

  const shown = all ? coupons : coupons.slice(0, COLLAPSED);

  return (
    <section className={card} aria-label="Coupons">
      <h2 className="text-[17px] font-bold leading-none text-ink">Coupons</h2>
      <CouponInput
        key="pay-choice-code"
        appliedCoupon={appliedCoupon}
        discount={discount}
        isGuest={isGuest}
        cartTotal={cartTotal}
        guestEmail={guestEmail}
        guestMobile={guestMobile}
        items={items}
        onCouponApplied={onApplied}
        onCouponRemoved={onRemove}
      />

      {!isLoading && coupons.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[13px] font-semibold text-gray-500">Available Coupons</p>
          <div className="space-y-2.5">
            {shown.map((c) => {
              const stub = c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `${inr(c.discountValue)} OFF`;
              const desc = c.discountType === 'PERCENTAGE'
                ? `${c.discountValue}% off${c.maxDiscountCap ? ` up to ${inr(c.maxDiscountCap)}` : ''}${c.minCartValue > 0 ? ` on orders above ${inr(c.minCartValue)}` : ''}`
                : `Flat ${inr(c.discountValue)} off${c.minCartValue > 0 ? ` on orders above ${inr(c.minCartValue)}` : ''}`;
              return (
                <button
                  key={c.id || c.code}
                  type="button"
                  onClick={() => apply(c)}
                  disabled={!!applying}
                  style={ticketMask}
                  className={`flex w-full items-stretch overflow-hidden border border-brand/30 bg-white text-left ${c.eligible ? 'disabled:opacity-70' : 'opacity-60 grayscale'}`}
                  aria-label={`${stub}. Coupon code ${c.code}. ${desc}.${c.eligible ? ' Tap to apply' : ` Add ${inr(c.shortfall)} more to use it`}`}
                >
                  <span className="flex w-9 shrink-0 items-center justify-center bg-brand text-white">
                    <span className="whitespace-nowrap text-[11px] font-extrabold tracking-wider" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>{stub}</span>
                  </span>
                  <span className="min-w-0 flex-1 px-3.5 py-2.5">
                    <span className="flex items-start justify-between gap-2">
                      <span className="truncate font-mono text-[17px] font-bold leading-tight tracking-wide text-ink">{c.code}</span>
                      <span className="shrink-0 text-[13px] font-extrabold uppercase tracking-wider text-rose-500">
                        {applying === c.code ? <i className="fa-solid fa-spinner fa-spin" aria-label="Applying" /> : 'Apply'}
                      </span>
                    </span>
                    <span className="my-1.5 block border-t-2 border-dotted border-gray-300" aria-hidden="true" />
                    <span className="block text-[13px] leading-snug text-ink">{desc}</span>
                    {!c.eligible && c.shortfall > 0 && <span className="mt-0.5 block text-[12px] font-semibold text-rose-500">Add {inr(c.shortfall)} more to use this</span>}
                    {c.eligible && c.savings > 0 && <span className="mt-0.5 block text-[12px] font-semibold text-emerald-600">You save {inr(c.savings)} on this order</span>}
                  </span>
                </button>
              );
            })}
          </div>
          {coupons.length > COLLAPSED && (
            <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-2 flex min-h-11 w-full items-center justify-center gap-1.5 text-[13px] font-bold text-brand">
              {all ? 'Show fewer' : `Show all ${coupons.length} coupons`}
              <i className={`fa-solid fa-chevron-down text-[10px] transition-transform ${all ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default CheckoutCouponTickets;
