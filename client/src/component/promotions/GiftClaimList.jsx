import { useEffect, useState } from 'react';
import { useGiftClaims } from '../../hooks/useGiftClaims';
import { useChristmasEffects } from '../festive/christmas/xmasEffects';
import { GiftIcon, OfferCard } from '../festive/christmas/ChristmasOffers';
import { useChristmasOffers } from '../festive/christmas/useChristmasOffers';

// "Mystery gift on every product above ₹1,450" -> "Mystery gift": the condition is already met, so only the gift is named
const shortGiftName = (name) => String(name || '')
  .replace(/^free\s+/i, '')
  .replace(/\s+(on|for|with|above|over|worth)\s+.*$/i, '')
  .replace(/^./, (c) => c.toUpperCase());

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

const GiftThumb = ({ image, size = 'h-11 w-11' }) => (image ? (
  <span className={`grid ${size} shrink-0 place-items-center overflow-hidden border border-star/50 bg-white`}>
    <img src={image} alt="" className="h-full w-full object-cover" />
  </span>
) : null); // no photo = no placeholder gift icon (kept the card compact)

// A gift the shopper took off is never put back by itself (kept for this browser session only).
const OPT_OUT_KEY = 'un_gift_optout';
const giftKey = (g) => `${g.promotionId}:${g.productId}`;
const readOptOut = () => {
  try { return new Set(JSON.parse(sessionStorage.getItem(OPT_OUT_KEY) || '[]')); } catch { return new Set(); }
};
const writeOptOut = (set) => {
  try { sessionStorage.setItem(OPT_OUT_KEY, JSON.stringify([...set])); } catch { /* private mode: only this page forgets */ }
};
// gifts this page already tried to claim, so a claim the server rejects is not retried in a loop
const attempted = new Set();

/** "Pick your free variant": every variant the offer allows; the chosen one is claimed with the button below. */
const VariantChoices = ({ options, value, onChange }) => {
  // up to 3 choices sit in ONE row (picture on top); more wrap two per row
  const row = options.length <= 3;
  return (
  <div className={`mt-1.5 grid gap-1.5 ${row ? (options.length === 3 ? 'grid-cols-3' : options.length === 2 ? 'grid-cols-2' : 'grid-cols-1') : 'grid-cols-2'}`} role="radiogroup" aria-label="Choose your free item">
    {options.map((o) => (
      <button
        key={o.sku}
        type="button"
        role="radio"
        aria-checked={value === o.sku}
        disabled={!o.available}
        onClick={() => onChange(o.sku)}
        className={`flex min-w-0 gap-1.5 border p-1 transition-colors items-center text-left ${value === o.sku ? 'border-brand bg-brand/5' : 'border-hair bg-white'} ${o.available ? 'hover:border-brand' : 'cursor-not-allowed opacity-45'}`}
      >
        <span className={`shrink-0 overflow-hidden bg-surface ${row ? 'h-8 w-8' : 'h-9 w-9'}`}>{o.image && <img src={o.image} alt="" className="h-full w-full object-cover" />}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[11px] font-semibold leading-tight text-ink">{row ? String(o.variantName || '').replace(/\s*posters?$/i, '') : o.variantName}</span>
          <span className="block text-[10.5px] tabular-nums text-faint">{o.available ? inr(o.price) : 'Sold out'}</span>
        </span>
      </button>
    ))}
  </div>
  );
};

/**
 * Free gifts in the cart, straight from the server's evaluation of the cart:
 *  - a gift with nothing to choose is claimed for the shopper as soon as it is unlocked and shown as one
 *    small "Free gift applied" line (₹0, Remove). A shopper who removes it is not given it again;
 *  - a "pick one" gift still shows the card where the free item is chosen, then claimed with the button;
 *  - a gift that is out of stock, or whose claim the server did not accept, keeps the manual Claim card.
 * Paid products are separate cart items and are never touched by any of this.
 *
 * @param {boolean} [readOnly] checkout summary: show claimed gifts only, no actions
 * @param {boolean} [hideClaimed] don't list gifts that are already claimed (their "Free gift applied" line);
 *   auto-claiming and the cards that need the shopper (pick one, out of stock) still work
 */
const GiftClaimList = ({ className = '', readOnly = false, hideClaimed = false }) => {
  const christmas = useChristmasOffers(); // Christmas: the claim card is drawn as a "Christmas offers" box
  const { celebrate } = useChristmasEffects(); // Christmas only: confetti and a bell from the Claim button
  const { claimable, claimed, claim, unclaim, isFetching } = useGiftClaims();
  const [picked, setPicked] = useState({}); // gift key -> chosen variant sku (pick-one gifts)

  const optedOut = readOptOut();
  const autoClaimable = (g) => !readOnly && !g.choice && g.available && !optedOut.has(giftKey(g));

  useEffect(() => {
    if (readOnly) return;
    const live = new Set([...claimable, ...claimed].map(giftKey));
    attempted.forEach((k) => { if (!live.has(k)) attempted.delete(k); });
    claimable.forEach((g) => {
      if (!autoClaimable(g) || attempted.has(giftKey(g))) return;
      attempted.add(giftKey(g));
      claim(g);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claimable, claimed, readOnly]);

  const remove = (g) => {
    const out = readOptOut();
    out.add(giftKey(g));
    writeOptOut(out);
    unclaim(g);
  };

  // cards still to be shown: a pick-one gift, an unavailable one, one the shopper removed, or one the
  // server did not take after we claimed it. A gift being claimed right now shows nothing (no flash).
  const cards = claimable.filter((g) => !autoClaimable(g) || (attempted.has(giftKey(g)) && !isFetching));
  if ((!claimed.length || hideClaimed) && (readOnly || !cards.length)) return null;

  return (
    <div className={`space-y-2 ${className}`} aria-label="Free gifts">
      {christmas && !hideClaimed && claimed.map((g) => (
        <div key={g.key} className="xmo-line xmo-line-claimed">
          {g.image ? <span className="xmo-line-thumb"><img src={g.image} alt="" /></span> : <GiftIcon />}
          <span className="xmo-line-name" title={g.name}>
            <span className="xmo-line-sub">Free gift · claimed</span>
            {g.name}{g.variantName && g.image ? ` · ${g.variantName}` : ''}
          </span>
          <span className="xmo-line-was">{inr(g.originalPrice * g.claimedQuantity)}</span>
          <span className="xmo-line-price">₹0</span>
          {!readOnly && <button type="button" onClick={() => unclaim(g)} className="xmo-line-remove">Remove</button>}
        </div>
      ))}

      {!christmas && !hideClaimed && claimed.map((g) => (
        <div key={g.key} className="flex items-center gap-3 border border-star/60 bg-gradient-to-r from-star/15 to-white p-2.5">
          <GiftThumb image={g.image} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold leading-tight text-ink" title={g.name}>
              {shortGiftName(g.name)}{g.variantName && g.choice ? ` · ${g.variantName}` : ''}
            </p>
            <p className="text-[11px] font-semibold leading-tight text-save">✓ Free gift applied</p>
          </div>
          <span className="shrink-0 text-[11px] tabular-nums text-faint line-through">{inr(g.originalPrice * g.claimedQuantity)}</span>
          <span className="shrink-0 text-[13px] font-extrabold tabular-nums text-save">₹0</span>
          {!readOnly && <button type="button" onClick={() => remove(g)} className="shrink-0 text-[11px] text-muted underline underline-offset-2 hover:text-brand">Remove</button>}
        </div>
      ))}

      {!readOnly && christmas && claimable.map((g) => {
        const name = String(g.name || "").replace(/^free\s+/i, "").replace(/^./, (c) => c.toUpperCase());
        const blocked = !g.available || (g.choice && !picked[g.key]);
        return (
          <div key={g.key}>
            <div className="xmo-line">
              <GiftIcon />
              <span className="xmo-line-name" title={name}>{name}</span>
              <span className="xmo-line-price">₹0</span>
              <button
                type="button"
                onClick={(e) => { celebrate(["gift"], e); claim(g, g.choice ? picked[g.key] : undefined); }}
                disabled={blocked}
                className="xmo-btn"
              >
                {!g.available ? "Out of stock" : g.choice && !picked[g.key] ? "Choose one" : "Claim"}
              </button>
            </div>
            {g.choice && (
              <div className="xmo-line-picks">
                <div className="xmo-row" style={{ marginTop: 0 }} role="radiogroup" aria-label="Choose your free item">
                  {(g.options || []).map((o) => (
                    <div key={o.sku} className="xmo-cell" style={o.available ? undefined : { opacity: 0.45 }}>
                      <OfferCard title={o.variantName} image={o.image} on={(picked[g.key] || "") === o.sku} onClick={() => o.available && setPicked((p) => ({ ...p, [g.key]: o.sku }))} />
                      <span className="xmo-price">{o.available ? inr(o.price) : "Sold out"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {!readOnly && !christmas && (() => {
        // plain gifts (in stock, nothing to pick) are shown as ONE compact card with a single button;
        // pick-one and out-of-stock gifts keep their own card because they need the shopper
        const simple = claimable.filter((g) => g.available && !g.choice);
        const special = claimable.filter((g) => !(g.available && !g.choice));
        const worth = simple.reduce((sum, g) => sum + (Number(g.originalPrice) || 0) * (Number(g.quantity) || 1), 0);
        const giftName = (g) => String(g.name || '').replace(/^free\s+/i, '').replace(/^./, (c) => c.toUpperCase());
        return (
          <>
            {simple.length > 0 && (
              <div className="relative overflow-hidden border border-star/70 bg-gradient-to-br from-white via-white to-star/20 shadow-sm">
                <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brand via-star to-brand" aria-hidden="true" />
                <div className="flex items-center justify-between gap-2 px-3 pt-3">
                  <p className="gl-lbl text-[9.5px] text-brand" style={{ letterSpacing: '0.2em' }}>
                    ✦ {simple.length > 1 ? `${simple.length} free gifts unlocked` : 'Free gift unlocked'}
                  </p>
                  {worth > 0 && <span className="text-[11px] font-semibold tabular-nums text-save">worth {inr(worth)}</span>}
                </div>
                <ul className="mt-1 px-3">
                  {simple.map((g) => (
                    <li key={g.key} className="flex items-center gap-2 border-t border-hair/60 py-1.5 first:border-t-0">
                      <GiftThumb image={g.image} size="h-8 w-8" />
                      <span className="min-w-0 flex-1 text-[12.5px] font-semibold leading-tight text-ink">{giftName(g)}</span>
                      <span className="shrink-0 text-[11px] tabular-nums text-faint line-through">{inr(g.originalPrice * g.quantity)}</span>
                      <span className="shrink-0 text-[12.5px] font-extrabold tabular-nums text-save">₹0</span>
                    </li>
                  ))}
                </ul>
                <div className="px-3 pb-3 pt-1.5">
                  <button
                    type="button"
                    onClick={(e) => { celebrate(['gift'], e); simple.forEach((g) => claim(g)); }}
                    className="flex h-9 w-full items-center justify-center bg-ink text-[12px] font-semibold text-paper transition-colors hover:bg-brand"
                  >
                    {simple.length > 1 ? `Claim all ${simple.length} gifts` : 'Claim free gift'}
                  </button>
                </div>
              </div>
            )}
            {special.map((g) => (
              <div key={g.key} className="relative overflow-hidden border border-star/70 bg-gradient-to-br from-white via-white to-star/20 px-2.5 py-2 shadow-sm">
                <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brand via-star to-brand" aria-hidden="true" />
                {g.choice ? (
                  <p className="flex items-baseline gap-1.5"><span className="gl-lbl text-[9.5px] text-brand" style={{ letterSpacing: '0.16em' }}>✦ FREE GIFT</span><span className="line-clamp-1 text-[12.5px] font-semibold text-ink">{giftName(g)}</span></p>
                ) : <p className="gl-lbl text-[9.5px] text-brand" style={{ letterSpacing: '0.2em' }}>✦ Free gift unlocked</p>}
                {!g.choice && <div className="mt-1 flex items-center gap-2">
                  <GiftThumb image={g.image} size="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-[12.5px] font-semibold leading-tight text-ink">{giftName(g)}</p>
                    {g.image && g.variantName && <p className="truncate text-[11.5px] text-muted">{g.variantName}</p>}
                    <p className="mt-1 flex items-baseline gap-2">
                      {!g.choice && <span className="text-[12px] tabular-nums text-faint line-through">{inr(g.originalPrice * g.quantity)}</span>}
                      <span className="text-[13px] font-extrabold text-save">₹0</span>
                      {g.choice && <span className="text-[11.5px] text-muted">- choose any one</span>}
                    </p>
                  </div>
                </div>}
                {g.choice && <VariantChoices options={g.options || []} value={picked[g.key] || ''} onChange={(sku) => setPicked((p) => ({ ...p, [g.key]: sku }))} />}
                <button
                  type="button"
                  onClick={(e) => { celebrate(['gift'], e); claim(g, g.choice ? picked[g.key] : undefined); }}
                  disabled={!g.available || (g.choice && !picked[g.key])}
                  className="mt-1.5 flex h-8 w-full items-center justify-center bg-ink text-[12px] font-semibold text-paper transition-colors hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {!g.available ? 'Currently out of stock' : g.choice && !picked[g.key] ? 'Choose your free item' : 'Claim Free Gift'}
                </button>
              </div>
            ))}
          </>
        );
      })()}
    </div>
  );
};

export default GiftClaimList;
