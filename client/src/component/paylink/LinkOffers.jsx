import { useState } from "react";
import { Row, Tile } from "./tiles";
import { addButton, rupees } from "./tileStyle";

const FIRST = 2; // the rest open on "Show all"

/** An offer the cart has not got yet: how far it is, and the products that complete it. */
const NextOffer = ({ offer, open, onToggle, onAdd, onCoupon, onBrowse, busy }) => (
  <li className="rounded-xl border border-gray-200 p-3">
    <p className="text-sm sm:text-base font-bold text-ink break-words">{offer.title}</p>
    {offer.reward && offer.reward !== offer.title && <p className="text-[13px] sm:text-sm font-bold text-green-700 break-words">{offer.reward}</p>}
    {offer.progress != null && (
      <div className="mt-2 h-1.5 rounded-full bg-gray-200 overflow-hidden" aria-hidden="true">
        <div className="h-full w-full origin-left rounded-full bg-green-700 transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${offer.progress})` }} />
      </div>
    )}
    <p className="mt-2 text-[13px] sm:text-sm font-semibold text-ink">{offer.text}</p>
    {offer.replaces.length > 0 && <p className="mt-1 text-xs text-gray-600">You will get this in place of: {offer.replaces.join(", ")}.</p>}
    {offer.coupon && (
      <button type="button" disabled={busy} onClick={() => onCoupon(offer.coupon)} className={`${addButton} mt-2`}>Apply {offer.coupon}</button>
    )}
    {!offer.coupon && !offer.products.length && (
      <button type="button" onClick={onBrowse} className={`${addButton} mt-2`}>Browse products</button>
    )}
    {offer.products.length > 0 && (
      <>
        <button type="button" aria-expanded={open} onClick={onToggle} className="min-h-11 text-[13px] sm:text-sm font-semibold underline text-ink rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50">
          {open ? "Hide products" : `See what to add (${offer.products.length})`}
        </button>
        {open && (
          <Row label={`Products for ${offer.title}`}>
            {offer.products.map((p) => (
              <Tile key={`${p.productId}|${p.sku || p.variant}`} name={[p.name, p.variant].filter(Boolean).join(" · ")} sources={[p.image]}
                price={p.offerPrice == null ? rupees(p.price) : <>{p.offerPrice > 0 ? rupees(p.offerPrice) : "Free"} <s className="text-xs font-normal text-gray-600">{rupees(p.price)}</s></>}>
                <button type="button" disabled={busy} aria-label={`Add ${[p.name, p.variant].filter(Boolean).join(", ")}`} className={addButton}
                  onClick={() => onAdd({ productId: p.productId, sku: p.sku, variant: p.variant })}>
                  Add
                </button>
              </Tile>
            ))}
          </Row>
        )}
      </>
    )}
  </li>
);

/** The offers still to get and what to add for each (Bill lists the applied ones). The server works them out after every change. */
const LinkOffers = ({ hasApplied, next = [], onAdd, onCoupon, onBrowse, busy }) => {
  const [all, setAll] = useState(false);
  const [toggled, setToggled] = useState({}); // by offer id
  if (!next.length) return null;
  const isOpen = (o) => Boolean(toggled[o.id]);

  return (
    <section aria-label="Offers you can get" className={`transition-opacity motion-reduce:transition-none ${busy ? "opacity-60" : ""}`}>
      <h2 className="text-base sm:text-xl font-bold text-ink">{hasApplied ? "More offers you can get" : "Offers you can get"}</h2>
      <ul className="mt-2 space-y-2">
        {(all ? next : next.slice(0, FIRST)).map((o) => (
          <NextOffer key={o.id} offer={o} open={isOpen(o)} busy={busy} onAdd={onAdd} onCoupon={onCoupon} onBrowse={onBrowse}
            onToggle={() => setToggled((t) => ({ ...t, [o.id]: !isOpen(o) }))} />
        ))}
      </ul>
      {next.length > FIRST && (
        <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className="min-h-11 text-[13px] sm:text-sm font-semibold underline text-ink rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50">
          {all ? "Show fewer offers" : `Show all ${next.length} offers`}
        </button>
      )}
    </section>
  );
};

export default LinkOffers;
