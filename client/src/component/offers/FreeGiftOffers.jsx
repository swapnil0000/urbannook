import { useEffect, useState } from 'react';
import { useGiftClaims } from '../../hooks/useGiftClaims';
import { track } from '../../utils/analytics';

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
const cleanName = (n) => String(n || '').replace(/^free\s+/i, '').replace(/\s*[:-]\s*choose.*$/i, '').replace(/^./, (c) => c.toUpperCase());

/**
 * Free "pick one" gifts the cart has unlocked (e.g. the free poster set: choose a size), as cards on the offers
 * page. Tap a card -> a small sheet asks which one (size); "Apply free gift" claims it (same claim as the cart /
 * checkout, so the server still decides what is really free).
 */
const GiftSheet = ({ gift, onClose }) => {
  const { claim, unclaim } = useGiftClaims();
  const [sku, setSku] = useState(gift.variantSku || '');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const apply = () => {
    if (!sku) return;
    claim(gift, sku);
    track('free_gift_apply', { placement: 'offers_page', sku });
    setDone(true);
  };
  const picked = (gift.options || []).find((o) => o.sku === sku);

  return (
    <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/55 sm:items-center" onClick={onClose} role="dialog" aria-modal="true" aria-label="Choose your free gift">
      <div className="w-full max-w-[460px] bg-[#faf1e8] p-4 shadow-2xl sm:p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="gl-lbl text-[10.5px] text-brand">✦ FREE GIFT</p>
            <h2 className="mt-0.5 text-[18px] font-extrabold leading-tight text-ink">{done ? 'Free gift applied' : `${cleanName(gift.name)}: pick your size`}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-ink shadow-sm">✕</button>
        </div>

        {done ? (
          <div className="mt-3 bg-white p-3 text-[13.5px] text-ink">
            <p className="font-bold text-save">✓ {picked?.variantName} added free (₹0)</p>
            <p className="mt-1 text-ink/70">It stays in your cart and is applied at checkout.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={onClose} className="h-10 flex-1 border border-ink/15 bg-white text-[13px] font-semibold">Keep browsing</button>
              <a href="/checkout" className="grid h-10 flex-1 place-items-center bg-ink text-[13px] font-semibold text-paper">Checkout</a>
            </div>
            <button type="button" onClick={() => { unclaim({ ...gift, variantSku: sku }); setDone(false); }} className="mt-2 text-[12px] text-muted underline underline-offset-2">Remove gift</button>
          </div>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Choose your free item">
              {gift.options.map((o) => (
                <button
                  key={o.sku}
                  type="button"
                  role="radio"
                  aria-checked={sku === o.sku}
                  disabled={!o.available}
                  onClick={() => setSku(o.sku)}
                  className={`relative bg-white p-1.5 text-left transition ${sku === o.sku ? 'ring-2 ring-brand' : 'ring-1 ring-ink/10'} ${o.available ? '' : 'cursor-not-allowed opacity-45'}`}
                >
                  <span className="block aspect-square overflow-hidden bg-surface">{o.image && <img src={o.image} alt="" loading="lazy" className="h-full w-full object-cover" />}</span>
                  <span className="mt-1 block text-[12.5px] font-bold leading-tight text-ink">{o.variantName}</span>
                  <span className="block text-[11.5px] tabular-nums text-muted">{o.available ? <><b className="text-save">FREE</b> <s>{inr(o.price)}</s></> : 'Sold out'}</span>
                  {sku === o.sku && <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-brand text-[9px] font-bold text-white" aria-hidden="true">✓</span>}
                </button>
              ))}
            </div>
            <button type="button" onClick={apply} disabled={!sku} className="mt-3 flex h-11 w-full items-center justify-center bg-brand text-[13px] font-extrabold uppercase tracking-wide text-white hover:bg-brandHi disabled:cursor-not-allowed disabled:opacity-50">
              {sku ? 'Apply free gift' : 'Choose a size'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const FreeGiftOffers = ({ gifts }) => {
  const [open, setOpen] = useState(null); // gift key
  const gift = gifts.find((g) => g.key === open);
  if (!gifts.length) return null;
  return (
    <>
      {gifts.map((g) => {
        const on = g.claimedQuantity > 0;
        const thumb = g.image || g.options?.find((o) => o.image)?.image;
        return (
          <div key={g.key} className="flex min-h-[132px] gap-3 bg-white p-3 shadow-sm">
            {thumb && <img src={thumb} alt="" className="h-[104px] w-[104px] shrink-0 object-cover" />}
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="gl-lbl text-[10.5px] text-brand">✦ FREE GIFT</p>
              <p className="mt-0.5 line-clamp-2 text-[16px] font-extrabold leading-tight text-ink">{cleanName(g.name)}</p>
              <p className="mt-1 text-[12.5px] text-ink/65">{on ? `Applied: ${g.variantName || 'your pick'}` : 'Pick your size, it is free'}</p>
              <button
                type="button"
                onClick={() => { track('free_gift_open', { placement: 'offers_page' }); setOpen(g.key); }}
                className={`mt-auto h-8 self-start px-3 text-[12px] font-bold ${on ? 'border border-ink/20 bg-white text-ink' : 'bg-brand text-white hover:bg-brandHi'}`}
              >
                {on ? 'Change' : 'Choose size →'}
              </button>
            </div>
          </div>
        );
      })}
      {gift && <GiftSheet key={gift.key} gift={gift} onClose={() => setOpen(null)} />}
    </>
  );
};

export default FreeGiftOffers;
