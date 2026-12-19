import { Link } from 'react-router-dom';
import { isOfferLive, offerAmountLabel, offerConditionLabel } from '../config/siteOffer';
import useOfferTerms from '../hooks/useOfferTerms';

/**
 * Site offer strip for checkout — tells a shopper which code to use and applies
 * it in one tap. Checkout is a light surface, so this uses the light palette
 * with the popup's brand accent, so the two still read as one offer.
 */

const SiteOfferBanner = ({
  cartTotal = 0,
  onApply,
  isApplying = false,
  appliedCoupon = null,
}) => {
  // Live coupon terms — never the bundled defaults, so the code shown here is
  // always the one checkout will actually accept.
  const { terms } = useOfferTerms();

  // Hooks must run unconditionally, so these gates come after the hook call.
  //
  // This now lives at the top of the checkout page rather than inside the
  // "Available coupons" sheet, so it no longer sits next to CouponList's card
  // for the same offer and needs no de-duplication. `isOfferLive()` removes it
  // on its own the moment the campaign window closes.
  if (!isOfferLive() || terms.available === false) return null;

  const code = terms.couponCode;
  const amount = offerAmountLabel(terms);
  // Short on purpose: this strip is one line on a phone, and "on orders above ₹1,900" was cut off after "above".
  const condition = terms.minCartValue > 0
    ? `Above ₹${Number(terms.minCartValue).toLocaleString('en-IN')}`
    : offerConditionLabel(terms);

  // Below the minimum this coupon applies for ₹0, which reads as a broken
  // offer. Show the gap instead — it doubles as a nudge to add one more item.
  const minCart = terms.minCartValue || 0;
  const shortfall = Math.max(0, minCart - (cartTotal || 0));

  // The cart holds one coupon at a time. Once this one is on, the button stops
  // being an action — and while a different coupon is on, applying this would
  // silently swap it, so that is blocked too rather than left to guesswork.
  const isApplied = !!appliedCoupon && appliedCoupon === code;
  const otherCouponApplied = !!appliedCoupon && appliedCoupon !== code;
  const eligible = shortfall === 0 && !isApplied && !otherCouponApplied;

  return (
    <div className="rounded-xl border border-brand/25 bg-gradient-to-br from-brand/[0.06] via-white to-white px-3.5 py-3">
      <div className="flex items-center gap-3">
        <i className="fa-solid fa-ticket text-brand text-base shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-extrabold leading-tight text-ink">{amount} OFF</p>
          <p className="truncate text-[11.5px] font-semibold leading-tight text-gray-500">{condition}</p>
        </div>
        <span className="shrink-0 rounded-md border border-dashed border-brand/60 bg-white/80 px-2 py-1.5 font-mono text-[12px] font-bold tracking-[0.08em] text-ink">{code}</span>
        <button
          type="button"
          onClick={() => onApply?.(code)}
          disabled={!eligible || isApplying}
          className={`shrink-0 h-8 rounded-lg px-3.5 text-[11px] font-bold uppercase tracking-wider transition-all disabled:cursor-not-allowed ${
            isApplied ? 'bg-emerald-600 text-white disabled:opacity-100' : 'bg-ink text-white hover:bg-ink disabled:opacity-40'
          }`}
        >
          {isApplying ? <i className="fa-solid fa-spinner fa-spin" /> : isApplied ? <><i className="fa-solid fa-check mr-1" />Applied</> : 'Apply'}
        </button>
      </div>

      {isApplied ? (
        <p className="mt-2 text-[12px] font-semibold text-emerald-700">Discount applied to your order</p>
      ) : otherCouponApplied ? (
        <p className="mt-2 text-[12px] font-semibold text-brand">{appliedCoupon} is already applied - remove it to use this offer</p>
      ) : (
        shortfall > 0 && (
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-brand">Add ₹{shortfall.toLocaleString('en-IN')} more to use this offer</p>
            {/* the shopper is on the last step: one small way back to add the missing amount */}
            <Link to="/products" className="shrink-0 text-[11.5px] font-bold text-ink underline underline-offset-2">View products</Link>
          </div>
        )
      )}
    </div>
  );
};

export default SiteOfferBanner;
