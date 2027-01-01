import { rupees } from "./tileStyle";

const Tick = () => (
  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    <path d="M4 10.5l4 4 8-9" />
  </svg>
);

const Line = ({ label, children, className = "text-ink" }) => (
  <div className={`flex items-baseline justify-between gap-4 text-[15px] sm:text-lg ${className}`}>
    <span className="min-w-0 break-words">{label}</span><span className="shrink-0 font-bold tabular-nums">{children}</span>
  </div>
);

// One line per offer: what the right side already says is left out of the name.
const shortName = (name) => String(name).replace(/:\s*choose any one$/i, "").replace(/\s+FREE$/i, "");

/** Text size follows importance: the total, then the sums, then the offers. The sum first (items − offers − coupon + delivery = total), then the offers in it. `children`: the coupons. */
const Bill = ({ price, itemsTotal, cod, busy, children }) => {
  const { offers = [], coupon, discount = 0, shipping, codFee = 0, amount, payNow } = price;
  // Worked back from the server's total, so the lines always add up to it.
  const offerSaving = Math.max(0, itemsTotal + shipping + codFee - discount - amount);
  const saved = offerSaving + discount;

  return (
    <section aria-label="Price details" className={`space-y-4 rounded-xl border border-gray-200 p-4 transition-opacity motion-reduce:transition-none ${busy ? "opacity-60" : ""}`}>
      <h2 className="text-base sm:text-xl font-bold text-ink">Price details</h2>
      <div className="space-y-3">
        <Line label="Item total">{rupees(itemsTotal)}</Line>
        {offerSaving > 0 && <Line label="Offer discount" className="text-green-700">−{rupees(offerSaving)}</Line>}
        {coupon && (
          <Line className="text-green-700" label={`Coupon ${coupon}`}>−{rupees(discount)}</Line>
        )}
        <Line label="Delivery">{shipping ? rupees(shipping) : <span className="text-green-700">Free</span>}</Line>
        {codFee > 0 && <Line label="COD fee">{rupees(codFee)}</Line>}
      </div>
      <div role="status" className="border-t border-gray-200 pt-4">
        <div className="flex items-baseline justify-between gap-4 text-ink">
          <span className="text-base sm:text-2xl font-bold">Total</span>
          <span className="text-2xl sm:text-4xl font-bold tabular-nums">{rupees(amount)}</span>
        </div>
        {saved > 0 && <p className="mt-3 rounded-lg bg-green-700 px-3 py-2 text-center text-[15px] sm:text-lg font-bold text-white">You save {rupees(saved)} on this order</p>}
      </div>
      {cod && (
        <p className="text-sm sm:text-base text-ink">Cash on delivery: pay <b>{rupees(payNow)}</b> now and <b>{rupees(amount - payNow)}</b> when it arrives.</p>
      )}
      {offers.length > 0 && (
        <div className="rounded-xl bg-green-50 px-3 py-2 text-green-800">
          <h3 className="text-sm sm:text-base font-bold">Offers applied</h3>
          <ul className="mt-1 space-y-1 text-[13px] sm:text-sm">
            {offers.map((o) => (
              <li key={o.name} className="flex items-center gap-1.5">
                <Tick />
                <span className="min-w-0 flex-1 truncate" title={o.name}>{shortName(o.name)}</span>
                <span className="shrink-0 font-bold tabular-nums">{o.saving > 0 ? `−${rupees(o.saving)}` : o.freeDelivery ? "Free delivery" : "Free gift"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children}
    </section>
  );
};

export default Bill;
