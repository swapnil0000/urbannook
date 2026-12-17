import { useState } from 'react';
import { useGiftClaims } from '../../hooks/useGiftClaims';
import { useChristmasEffects } from '../festive/christmas/xmasEffects';
import { GiftIcon, OfferCard } from '../festive/christmas/ChristmasOffers';
import { useChristmasOffers } from '../festive/christmas/useChristmasOffers';

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;

const GiftThumb = ({ image, size = 'h-11 w-11' }) => (image ? (
  <span className={`grid ${size} shrink-0 place-items-center overflow-hidden border border-star/50 bg-white`}>
    <img src={image} alt="" className="h-full w-full object-cover" />
  </span>
) : null); // no photo = no placeholder gift icon (kept the card compact)

/** "Pick your free variant": every variant the offer allows; the chosen one is claimed with the button below. */
const VariantChoices = ({ options, value, onChange }) => (
  <div className="mt-2.5 grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Choose your free item">
    {options.map((o) => (
      <button
        key={o.sku}
        type="button"
        role="radio"
        aria-checked={value === o.sku}
        disabled={!o.available}
        onClick={() => onChange(o.sku)}
        className={`flex min-w-0 items-center gap-2 border p-1.5 text-left transition-colors ${value === o.sku ? 'border-brand bg-brand/5' : 'border-hair bg-white'} ${o.available ? 'hover:border-brand' : 'cursor-not-allowed opacity-45'}`}
      >
        <span className="h-9 w-9 shrink-0 overflow-hidden bg-surface">{o.image && <img src={o.image} alt="" className="h-full w-full object-cover" />}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[11px] font-semibold leading-tight text-ink">{o.variantName}</span>
          <span className="block text-[10.5px] tabular-nums text-faint">{o.available ? inr(o.price) : 'Sold out'}</span>
        </span>
      </button>
    ))}
  </div>
);

/**
 * Free gifts in the cart. Two states, both straight from the server's evaluation of the cart:
 *  - CLAIMABLE: a premium offer card with a "Claim Free Gift" button (nothing is ever added automatically);
 *  - CLAIMED: shown as a cart line - original price crossed out, ₹0 payable, FREE GIFT badge, Remove.
 * Paid products are separate cart items and are never touched by any of this.
 *
 * @param {boolean} [readOnly] checkout summary: show claimed gifts only, no actions
 */
const GiftClaimList = ({ className = '', readOnly = false }) => {
  const { claimable, claimed, claim, unclaim } = useGiftClaims();
  const christmas = useChristmasOffers(); // Christmas: the claim card is drawn as a "Christmas offers" box
  const { celebrate } = useChristmasEffects(); // Christmas only: confetti and a bell from the Claim button
  const [picked, setPicked] = useState({}); // gift key -> chosen variant sku (pick-one gifts)
  if (!claimed.length && (readOnly || !claimable.length)) return null;

  return (
    <div className={`space-y-2 ${className}`} aria-label="Free gifts">
      {christmas && claimed.map((g) => (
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

      {!christmas && claimed.map((g) => (
        <div key={g.key} className="flex items-center gap-3 border border-star/60 bg-gradient-to-r from-star/15 to-white p-2.5">
          <GiftThumb image={g.image} />
          <div className="min-w-0 flex-1">
            <span className="inline-block bg-brand px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">Free gift</span>
            <p className="mt-0.5 truncate text-[13px] font-bold text-ink" title={g.name}>{g.name}</p>
            {(g.image || g.choice) && g.variantName && <p className="truncate text-[11.5px] text-muted">{g.variantName}</p>}
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[11px] tabular-nums text-faint line-through">{inr(g.originalPrice * g.claimedQuantity)}</p>
            <p className="text-[15px] font-extrabold tabular-nums text-save">₹0</p>
            {!readOnly && <button type="button" onClick={() => unclaim(g)} className="mt-0.5 text-[11px] text-muted underline underline-offset-2 hover:text-brand">Remove</button>}
          </div>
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

      {!readOnly && !christmas && claimable.map((g) => (
        <div key={g.key} className="relative overflow-hidden border border-star/70 bg-gradient-to-br from-white via-white to-star/20 px-3 py-2 shadow-sm">
          <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brand via-star to-brand" aria-hidden="true" />
          <p className="gl-lbl text-[9.5px] text-brand" style={{ letterSpacing: '0.2em' }}>✦ Free gift unlocked</p>
          <div className="mt-1 flex items-center gap-2">
            <GiftThumb image={g.image} size="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-[12.5px] font-semibold leading-tight text-ink">{String(g.name || "").replace(/^free\s+/i, "").replace(/^./, (c) => c.toUpperCase())}</p>
              {g.image && g.variantName && <p className="truncate text-[11.5px] text-muted">{g.variantName}</p>}
              <p className="mt-1 flex items-baseline gap-2">
                {!g.choice && <span className="text-[12px] tabular-nums text-faint line-through">{inr(g.originalPrice * g.quantity)}</span>}
                <span className="text-[13px] font-extrabold text-save">₹0</span>
                {g.choice && <span className="text-[11.5px] text-muted">- choose any one</span>}
              </p>
            </div>
          </div>
          {g.choice && <VariantChoices options={g.options || []} value={picked[g.key] || ''} onChange={(sku) => setPicked((p) => ({ ...p, [g.key]: sku }))} />}
          <button
            type="button"
            onClick={(e) => { celebrate(['gift'], e); claim(g, g.choice ? picked[g.key] : undefined); }}
            disabled={!g.available || (g.choice && !picked[g.key])}
            className="mt-2 flex h-9 w-full items-center justify-center bg-ink text-[12px] font-semibold text-paper transition-colors hover:bg-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            {!g.available ? 'Currently out of stock' : g.choice && !picked[g.key] ? 'Choose your free item' : 'Claim Free Gift'}
          </button>
        </div>
      ))}
    </div>
  );
};

export default GiftClaimList;
