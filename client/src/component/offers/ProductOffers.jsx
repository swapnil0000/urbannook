import { useState } from 'react';
import { useGetProductPromotionsQuery, useGetCouponOffersQuery } from '../../store/api/userApi';
import { useAuth } from '../../hooks/useRedux';
import CouponRevealModal from './CouponRevealModal';
import { couponFitsProducts } from '../../utils/couponFit';
import CartValueGift from './CartValueGift';
import { cartValueTarget } from '../../utils/offerBadge';
import { useChristmasOffers } from '../festive/christmas/useChristmasOffers';
import '../festive/christmas/christmasPdp.css';

// Offers this product takes part in, shown on the product page before anything
// is in the cart. Data: GET /promotions/display/product/:id (already sanitized
// by promotionPresentation.service.js), prefetched on the server for product
// pages (entry-server.jsx) so the block is in the HTML and never shifts the
// layout when it arrives.

// Server-side presentation text: "progressText" talks about the cart ("Add 1
// more of this item…"), which reads wrong on a page where the trigger is a
// different product, so it is not shown here.
// `onApply(promotionId)`: the product page adds this product if needed and
// opens the offer sheet (PromotionUnlockSheet) to add the reward.
/**
 * The offer that gives this offer's reward instead, for the current cart: the
 * cart already qualifies for `p` but has nothing to add for it, because a
 * bigger step of the same ladder took over (2 LED: "Buy 2" replaces "Buy 1"),
 * or another ladder's offer already owns the stand (2 wooden + 1 LED — one
 * offer per product). Only grouped offers count, so an unrelated live offer
 * (the mystery gift) is never named as the holder. null = nothing in the way.
 */
const offerInstead = (p, cartPromotions) => {
  const live = cartPromotions.find((c) => c.id === p.id);
  if (!live || !live.qualifying || live.applied || live.rewardTargetPending) return null;
  const holds = (c) => c.id !== p.id && c.group && c.qualifying && (c.applied || c.rewardTargetPending);
  const sameLadder = cartPromotions.find((c) => holds(c) && c.group === live.group);
  if (sameLadder) return { promo: sameLadder, upgrade: true };
  const other = cartPromotions.find((c) => holds(c) && c.group !== live.group);
  return other ? { promo: other, upgrade: false } : null;
};

// Chips shown in the row; the rest sit behind "+N more" in the offers sheet.
const MAX_CHIPS = 3;
// A free gift or an offer the shopper applies themselves has no choice to make in the sheet.
const isDirect = (p) => p.displayType === 'free_gift' || p.applyMode === 'manual';

const openSheet = (promotionIds, tab, productId) => window.dispatchEvent(
  new CustomEvent('un:open-offer-sheet', { detail: { promotionIds, autoAdd: false, tab, productId } }),
);

const ProductOffers = ({ productId, className = '', onApply, disabled = false, cartTotal = 0, appliedIds = [], cartPromotions = [], showOffers = true, showCoupons = false }) => {
  const { data } = useGetProductPromotionsQuery(productId, { skip: !productId });
  const christmas = useChristmasOffers(); // Christmas: chips in the crimson and cream of the cart's offers box
  const { user, isAuthenticated } = useAuth();
  const { data: couponRes } = useGetCouponOffersQuery(isAuthenticated ? user?.userId || 'user' : 'guest', { skip: !showCoupons });
  const [revealing, setRevealing] = useState(null);
  // the admin switches the offers and the coupons of a product page independently (sections.offers / sections.coupons)
  const all = (showOffers ? data?.data?.promotions || [] : [])
    .filter((p) => p.fullyFunctional !== false)
    .sort((a, b) => (a.displayRank ?? 99) - (b.displayRank ?? 99));
  const gifts = all.filter((p) => p.displayType === 'free_gift' && cartValueTarget(p) != null).slice(0, 1);
  // 4 = a gift plus a full 3-step ladder (Buy 1 / 2 / 3 katanas). Offers the cart can still use first.
  const offers = all.filter((p) => !gifts.includes(p)).slice(0, 4)
    .map((p) => ({ p, instead: offerInstead(p, cartPromotions) }))
    .sort((a, b) => Boolean(a.instead) - Boolean(b.instead));
  // Only coupons that work on THIS product (a lamp-only coupon never shows on a katana).
  const coupons = showCoupons ? (couponRes?.data || []).filter((o) => couponFitsProducts(o, [productId])) : [];
  if (!offers.length && !gifts.length && !coupons.length) return null;

  const sheetIds = offers.filter(({ p }) => !isDirect(p)).map(({ p }) => p.id);
  const canSheet = sheetIds.length > 0;
  const chips = [
    ...offers.map(({ p, instead }) => ({ kind: 'offer', key: p.id, p, instead })),
    ...coupons.map((o) => ({ kind: 'coupon', key: o.id, o })),
  ];
  const shown = canSheet ? chips.slice(0, MAX_CHIPS) : chips;
  const more = chips.length - shown.length;

  const palette = christmas
    ? { chip: 'border-[#d9b9a0] bg-[#f7e8d3] text-[#5b1c24]', tag: 'text-[#b3303f]', cta: 'bg-[#c53545] text-[#fde0c4]', label: 'text-[#7a5a45]', link: 'text-[#b3303f]' }
    : { chip: 'border-star/50 bg-star/10 text-ink', tag: 'text-brand', cta: 'bg-ink text-paper', label: 'text-muted', link: 'text-brand' };
  const chipBase = `gl-press flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap border px-3.5 text-[13px] font-semibold ${palette.chip}`;

  // a chip that cannot do anything (an out-of-stock gift, or an applied gift with no list to open) is shown disabled
  const inertOffer = ({ p }) => (isDirect(p) && !appliedIds.includes(p.id) ? !onApply || disabled : !canSheet);
  const tapOffer = ({ p }) => {
    // a gift / "apply yourself" offer applies on tap, once; after that (it shows ✓ APPLIED) a tap opens the list instead of doing nothing
    if (isDirect(p) && !appliedIds.includes(p.id)) { if (onApply && !disabled) onApply(p.id); return; }
    if (canSheet) openSheet(sheetIds, 'offers', productId);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {gifts.map((g) => <CartValueGift key={g.id} promo={g} target={cartValueTarget(g)} cartTotal={cartTotal} />)}
      {chips.length > 0 && (
        <div aria-label="Offers on this product">
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className={`gl-lbl text-[11px] ${palette.label}`}>{chips.length === 1 ? 'Offer for you' : 'Offers for you'}</p>
            {canSheet && (
              <button type="button" onClick={() => openSheet(sheetIds, 'offers', productId)} className={`min-h-11 text-[13px] font-bold ${palette.link}`}>View all</button>
            )}
          </div>
          {/* one swipeable line instead of a tall box; the sheet holds the full list */}
          <div className="gl-hscroll -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5">
            {shown.map((c) => c.kind === 'offer' ? (
              <button
                key={c.key}
                type="button"
                onClick={() => tapOffer(c)}
                disabled={inertOffer(c)}
                title={c.p.title}
                className={`${chipBase} ${c.instead || inertOffer(c) ? 'opacity-70' : ''} disabled:cursor-default`}
              >
                {appliedIds.includes(c.p.id)
                  ? <span className="text-[11px] font-extrabold text-save">✓ APPLIED</span>
                  : c.p.badge && <span className={`text-[11px] font-extrabold ${palette.tag}`}>{c.p.badge === '100% OFF' ? 'FREE' : c.p.badge}</span>}
                <span className="max-w-[170px] truncate">{c.p.rewardLabel || c.p.title}</span>
              </button>
            ) : (
              <button key={c.key} type="button" onClick={() => setRevealing(c.o)} className={chipBase} aria-label={`${c.o.headline}, coupon. Get code`}>
                <span className={`text-[11px] font-extrabold ${palette.tag}`}>{c.o.discountType === 'PERCENTAGE' ? `${c.o.discountValue}% OFF` : `₹${Number(c.o.discountValue).toLocaleString('en-IN')} OFF`}</span>
                <span>Coupon</span>
              </button>
            ))}
            {more > 0 && (
              <button type="button" onClick={() => openSheet(sheetIds, coupons.length && more <= coupons.length ? 'coupons' : 'offers', productId)} className={`flex min-h-11 shrink-0 items-center gap-1 whitespace-nowrap px-4 text-[13px] font-bold ${palette.cta}`}>
                +{more} more <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
      {revealing && <CouponRevealModal offer={revealing} onClose={() => setRevealing(null)} />}
    </div>
  );
};

export default ProductOffers;
