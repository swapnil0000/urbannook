import { useDispatch, useSelector } from 'react-redux';
import { applyOffer, removeOffer } from '../../store/slices/cartSlice';
import { offerLabel } from '../../utils/manualOfferLabel';

/**
 * Offers the shopper applies themselves (admin applyMode "manual", e.g. ₹100 off a
 * katana): one row each with Apply / Remove, in the cart drawer and at checkout.
 * Applying only records the choice (cart.appliedOffers); every pricing call and the
 * order send it, and the server decides whether the cart qualifies.
 *
 * `promotions`: the display list of that surface (cart or checkout).
 */

const ManualOfferList = ({ promotions = [], className = '' }) => {
  const dispatch = useDispatch();
  const appliedOffers = useSelector((s) => s.cart.appliedOffers) || [];
  const rows = promotions.filter((p) => p.applyMode === 'manual' && p.fullyFunctional !== false && (p.qualifying || appliedOffers.includes(p.id)));
  if (!rows.length) return null;
  return (
    <div className={`space-y-2 ${className}`}>
      {rows.map((p) => {
        const on = appliedOffers.includes(p.id);
        // applied but not counted (e.g. COD on a prepaid-only offer): say why
        const note = on && !p.applied ? (p.progressText || 'Not available for this cart') : p.title;
        return (
          <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-sale/25 bg-sale/[0.06] px-3 py-2">
            <div className="min-w-0">
              <p className="text-[13px] font-extrabold leading-snug text-sale">{offerLabel(p)}</p>
              {note && <p className="truncate text-[11px] text-muted" title={note}>{note}</p>}
            </div>
            {on ? (
              <button type="button" onClick={() => dispatch(removeOffer(p.id))} className="shrink-0 text-[12px] font-bold text-ink underline underline-offset-2 hover:text-brand">
                {p.applied ? 'Applied · Remove' : 'Remove'}
              </button>
            ) : (
              <button type="button" onClick={() => dispatch(applyOffer(p.id))} className="h-8 shrink-0 rounded-lg bg-ink px-3.5 text-[12px] font-bold text-paper transition-colors hover:bg-brand">
                Apply
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ManualOfferList;
