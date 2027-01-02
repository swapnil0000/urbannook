import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { couponFitsProducts } from '../../../utils/couponFit';
import { useGetHomeComboOffersQuery, useGetCouponOffersQuery } from '../../../store/api/userApi';
import { useNewYearSale } from '../../../utils/newYearSale';

// The gift on every ₹999+ cart is a cart-level gift, not a combo card, so it gets its own first slide.
const pad = (n) => String(n).padStart(2, '0');

// the only part that re-renders every second
const Countdown = () => {
  const { live, d, h, m, s } = useNewYearSale();
  if (!live) return null;
  return <span className="shrink-0 whitespace-nowrap rounded-full bg-black/25 px-2.5 py-[3px] text-[11px] font-semibold tabular-nums text-white/80">Ends in <b className="text-star">{d > 0 ? `${d}d ` : ''}{pad(h)}:{pad(m)}:{pad(s)}</b></span>;
};

const GIFT_SLIDE = { id: 'gift-poster-set', title: 'Free poster set on every order ₹999+', tag: 'FREE GIFT', image: null };

/**
 * A thin auto-sliding strip under the product picture: every live offer, one at a time, each opening /offers.
 * Offers that involve THIS product come first. Reads the same live list as the Offers page, so it needs no upkeep.
 * Stops sliding while touched/hovered, and never slides for people who asked for reduced motion.
 */
const PdpOfferSlider = ({ productId, pinId = null, className = '' }) => {
  const { data } = useGetHomeComboOffersQuery();
  const { isAuthenticated, user } = useSelector((st) => st.auth);
  const { data: couponRes } = useGetCouponOffersQuery(isAuthenticated ? user?.userId || 'user' : 'guest');
  const slides = useMemo(() => {
    const combos = data?.data?.combos || [];
    const mine = (c) => c.primaryProductId === productId
      || (c.builder?.combos || []).some((b) => (b.slots || []).some((s) => (s.options || []).some((o) => o.productId === productId)));
    // pinId: this variant's own money-off offer goes first (right after the gift slide), then the rest of this product's
    const rank = (c) => (pinId && c.id === pinId ? 2 : Number(mine(c)));
    const sorted = [...combos].sort((a, b) => rank(b) - rank(a));
    return [
      GIFT_SLIDE,
      ...sorted.map((c) => ({ id: c.id, title: c.tagline || c.title, tag: /free/i.test(c.savingsLabel || c.benefit || '') ? 'FREE' : 'OFFER', image: c.rewardImage || c.productImage })),
      // coupons that work on this product (the code itself is released on the Offers page)
      ...(couponRes?.data || []).filter((o) => couponFitsProducts(o, [productId])).map((o) => ({ id: `coupon-${o.id}`, title: o.summary || o.headline, tag: 'COUPON', image: null })),
    ];
  }, [data, productId, pinId, couponRes]);

  const track = useRef(null);
  const paused = useRef(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => {
      const el = track.current;
      if (!el || !el.clientWidth || paused.current || document.hidden) return; // a hidden copy (other breakpoint) has no width
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 3200);
    return () => clearInterval(t);
  }, [slides.length]);

  if (slides.length < 2) return null;
  const onScroll = (e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));
  const hold = (v) => () => { paused.current = v; };

  return (
    <div className={`mt-3 overflow-hidden rounded-2xl border border-brand/20 bg-white shadow-[0_6px_18px_rgba(143,27,39,0.14)] ${className}`} aria-label="Live offers"
      onPointerEnter={hold(true)} onPointerLeave={hold(false)} onTouchStart={hold(true)} onTouchEnd={() => setTimeout(hold(false), 4000)}>
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-brand to-[#8f1b27] px-3 py-2">
        <span className="flex items-center gap-2 whitespace-nowrap font-archivo text-[12px] font-extrabold uppercase leading-none tracking-[0.1em] text-white"><span className="text-star">✦</span>New Year Sale is back</span>
        <Countdown />
      </div>
      <div ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto scrollbar-hide">
        {slides.map((s) => (
          <Link key={s.id} to="/offers" className="flex w-full shrink-0 snap-start items-center gap-3 px-3 py-3">
            {s.image
              ? <img src={s.image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg bg-[#f6efe6] object-cover ring-1 ring-black/10" />
              : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-brand/10 text-[22px] text-brand ring-1 ring-brand/20" aria-hidden="true"><i className={`fa-solid ${s.tag === 'COUPON' ? 'fa-ticket' : 'fa-gift'}`} /></span>}
            <span className="min-w-0 flex-1">
              <span className={`inline-block rounded px-1.5 py-[2px] text-[10px] font-extrabold uppercase leading-none tracking-[0.1em] text-white ${s.tag === 'OFFER' ? 'bg-[#e8590c]' : s.tag === 'COUPON' ? 'bg-ink' : 'bg-save'}`}>{s.tag}</span>
              <span className="mt-1 block text-[15px] font-extrabold leading-tight text-ink">{s.title}</span>
            </span>
            <i className="fa-solid fa-chevron-right shrink-0 text-xs text-ink/50" aria-hidden="true" />
          </Link>
        ))}
      </div>
      <div className="flex justify-center gap-1 pb-2.5" aria-hidden="true">
        {slides.map((s, i) => <span key={s.id} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-brand' : 'w-1.5 bg-ink/25'}`} />)}
      </div>
    </div>
  );
};

export default PdpOfferSlider;
