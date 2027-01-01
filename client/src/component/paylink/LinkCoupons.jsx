import { useState } from "react";
import { rupees } from "./tileStyle";

const FIRST = 3;
const LINK = "min-h-11 text-[13px] sm:text-sm font-semibold underline text-ink rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 disabled:opacity-40";

/** Works on this cart now: stands out, one tap to apply. */
const Usable = ({ coupon: c, replace, busy, onApply }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-green-700 bg-green-50 p-3">
    <div className="min-w-0 flex-1">
      <p className="text-[15px] sm:text-lg font-bold leading-6 text-ink">{c.title}</p>
      <p className="break-all text-[13px] sm:text-sm font-semibold text-gray-700">{c.code}</p>
      <p className="text-[13px] sm:text-sm font-bold text-green-700">Saves {rupees(c.saving)} on this order</p>
    </div>
    <button type="button" disabled={busy} aria-label={`Apply coupon ${c.code}`} onClick={() => onApply(c.code)}
      className="min-h-11 shrink-0 rounded-xl bg-green-700 px-5 text-[13px] sm:text-sm font-bold text-white hover:bg-green-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 disabled:opacity-40">
      {replace ? "Use this" : "Apply"}
    </button>
  </div>
);

/** Needs a bigger cart: greyed with a lock, only the amount still to add stands out. */
const Locked = ({ coupon: c }) => {
  const inCart = c.minimum - c.missing; // not a number when the server does not send the minimum
  return (
    <div className="overflow-hidden rounded-xl border border-gray-300 bg-gray-100">
      <div className="flex items-center gap-3 p-3 text-gray-600">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] sm:text-sm font-bold">{c.title}</p>
          <p className="break-all text-[13px] sm:text-sm">{c.code}</p>
        </div>
        <span className="shrink-0 text-xs font-semibold">Locked</span>
      </div>
      <div className="border-t border-gray-300 bg-white px-3 py-2">
        <p className="text-sm sm:text-base font-bold text-ink">Add <span className="text-[15px] sm:text-lg text-green-700">{rupees(c.missing)}</span> more to unlock</p>
        {inCart >= 0 && (
          <>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200" aria-hidden="true">
              <div className="h-full w-full origin-left rounded-full bg-green-700 transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${inCart / c.minimum})` }} />
            </div>
            <p className="mt-1 text-xs text-gray-700">{rupees(inCart)} of {rupees(c.minimum)} in your cart</p>
          </>
        )}
      </div>
    </div>
  );
};

/** The coupon on the order, then the ones this customer can use now, then those that need a bigger cart. `children`: the box to type a code. */
const LinkCoupons = ({ applied, discount, coupons = [], clash = [], busy, onApply, onRemove, children }) => {
  const [all, setAll] = useState(false);
  const others = coupons.filter((c) => c.code !== applied);
  return (
    <section aria-label="Coupons" className="space-y-3 border-t border-gray-200 pt-4">
      <h3 className="text-[15px] sm:text-lg font-bold text-ink">Coupons</h3>
      {applied ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-green-700 bg-green-50 px-3 py-1">
          <p className="min-w-0 text-sm sm:text-base text-green-800"><b className="break-all">{applied}</b> applied: you save <b>{rupees(discount)}</b></p>
          <button type="button" disabled={busy} onClick={onRemove} aria-label={`Remove coupon ${applied}`} className={`${LINK} shrink-0`}>Remove</button>
        </div>
      ) : <p className="text-[13px] sm:text-sm text-gray-700">No coupon applied yet.{others.length > 1 ? " One coupon can be used per order." : ""}</p>}
      {others.length > 0 && (
        <ul className="space-y-2">
          {(all ? others : others.slice(0, FIRST)).map((c) => (
            <li key={c.code}>{c.missing > 0 ? <Locked coupon={c} /> : <Usable coupon={c} replace={Boolean(applied)} busy={busy} onApply={onApply} />}</li>
          ))}
        </ul>
      )}
      {others.length > FIRST && (
        <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className={LINK}>{all ? "Show fewer coupons" : `Show all ${others.length} coupons`}</button>
      )}
      {!applied && clash.length > 0 && others.some((c) => !c.missing) && <p className="text-xs text-gray-700">A coupon cannot be used together with: {clash.join(", ")}.</p>}
      {children}
    </section>
  );
};

export default LinkCoupons;
