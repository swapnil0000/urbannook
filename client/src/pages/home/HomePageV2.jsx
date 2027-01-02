import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addItem } from '../../store/slices/cartSlice';
import { setShowCartModal } from '../../store/slices/uiSlice';
import SEOHead from '../../component/SEOHead';
import HomeProductCard from '../../component/HomeProductCard';
import { OfferCard } from '../../component/ComboOfferSection';
import CoverflowCarousel from '../../component/CoverflowCarousel';
import { Reveal, Stagger, StaggerItem, TextReveal, motion, AnimatePresence, MotionRoot } from '../../component/motion';
import { productImg, firstVariant, inr } from '../../utils/productCardData';
import { categoryPath, sortByCategoryPriority, CATEGORY_LABEL } from '../../utils/categoryUrl';
import { trackAddToCart, trackViewItemList, trackSelectItem } from '../../utils/analytics';
import { useRecentlyViewed } from '../../utils/recentlyViewed';
import { reviewPhotos } from '../../utils/mediaCuration';
import ShopProductCard from '../../component/ShopProductCard';
import { useNewYearSale } from '../../utils/newYearSale';
import { useGetProductsQuery, useGetFeaturedProductsQuery } from '../../store/api/productsApi';
import { useGetHomeComboOffersQuery } from '../../store/api/userApi';
import { getSupportWhatsAppUrl, onSupportWhatsAppClick, WA_SOURCE } from '../../utils/contactHelper';
import { useGetPublicStatsQuery, useGetPhotoReviewsQuery, ordersShown, shownCount, shownRating } from '../../store/api/statsApi';

/* ─────────────────────────────────────────────────────────────────────────────
   Home page v2 ("Light Lab"): a dark, product-led page built around interaction.
   - Hero: the newest lamp, live. Pick a colour, pick a light mode, add to cart without leaving the page.
   - Shop by obsession: big category tiles with a hover spotlight.
   - Deal wall: the live combo offers (same cards + builder as /offers).
   - Bestsellers bento, New drops scroller with progress, proof (stats + reviews).
   Same data hooks as the old page (HomePage.jsx is kept for rollback: pages/index.js).
   ───────────────────────────────────────────────────────────────────────────── */

const MotionImg = motion.img;

const productList = (res) => res?.data?.products || res?.data?.listofPublishedProducts || [];
const pad = (n) => String(n).padStart(2, '0');
const onImgErr = (e) => { e.currentTarget.src = '/assets/logo.webp'; };

// Ambient light tint behind the lamp for each light mode (the lamp has cool / normal / warm LEDs).
const MODES = [
  { id: 'cool', label: 'Cool', glow: '188,216,255' },
  { id: 'normal', label: 'Normal', glow: '255,236,200' },
  { id: 'warm', label: 'Warm', glow: '255,170,80' },
];

const Label = ({ children, className = '' }) => <p className={`gl-lbl text-[11px] ${className}`}>{children}</p>;

const SectionHead = ({ kicker, title, to, cta = 'View all', dark }) => (
  <Reveal className="mb-6 flex items-end justify-between gap-4 md:mb-9">
    <div>
      <Label className="text-brand">{kicker}</Label>
      <h2 className={`mt-1.5 font-archivo text-[28px] font-extrabold leading-[1.02] tracking-tight md:text-[44px] ${dark ? 'text-paper' : 'text-ink'}`}>{title}</h2>
    </div>
    {to && <Link to={to} className={`gl-lbl shrink-0 border-b pb-0.5 text-[10px] transition-colors ${dark ? 'border-paper/40 text-paper/80 hover:border-paper hover:text-paper' : 'border-ink/40 text-ink hover:border-brand hover:text-brand'}`}>{cta} →</Link>}
  </Reveal>
);

/* ══ 1. HERO: the newest lamp, configurable ══════════════════════════════════ */
const IconTruck = () => <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7" /><circle cx="7.5" cy="17" r="1.8" /><circle cx="17" cy="17" r="1.8" /></svg>;
const IconBox = () => <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></svg>;
const IconShield = () => <svg viewBox="0 0 24 24" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2.2 2.2L15.5 10" /></svg>;

// The studio scene (lamps, vase, books, table) is one picture with the text removed: /assets/woven/hero-desktop.webp (1670x792)
// and hero-mobile.webp (941x642). Everything written on it is real HTML, sized in cqw (1cqw = 1% of the scene width)
// so the text keeps the proportions of the original design at every screen size.
const LightLab = ({ product, onAdd }) => {
  const variants = product?.variantDetails || [];
  const [vi, setVi] = useState(0);
  const [mode, setMode] = useState('normal');
  const [added, setAdded] = useState(false);
  const v = variants[vi] || firstVariant(product);
  const price = v?.variantPrice;
  const mrp = v?.variantMrp;
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const soldOut = v?.variantStock === 0 || v?.inStock === false;
  const tint = MODES.find((m) => m.id === mode).glow;

  useEffect(() => { if (!added) return undefined; const t = setTimeout(() => setAdded(false), 1800); return () => clearTimeout(t); }, [added]);
  const onKey = (e) => {
    if (e.key === 'ArrowRight') setVi((i) => (i + 1) % variants.length);
    if (e.key === 'ArrowLeft') setVi((i) => (i - 1 + variants.length) % variants.length);
  };

  if (!product) return <div className="min-h-[560px] bg-[#170b05] md:min-h-[680px]" aria-hidden="true" />;

  return (
    <section className="relative isolate overflow-hidden bg-[#170b05] text-paper" aria-label="Newest lamp">
      {/* the scene + its text. Mobile: text on top (left aligned), scene below. Desktop: text written over the scene. */}
      <div className="relative mx-auto flex max-w-[1920px] flex-col-reverse [container-type:inline-size] md:block">
        <div className="relative">
          <picture>
            <source media="(min-width: 768px)" srcSet="/assets/woven/hero-desktop.webp" width="1670" height="792" />
            <img src="/assets/woven/hero-mobile.webp" width="941" height="642" alt="" aria-hidden="true" fetchPriority="high" decoding="async" className="block h-auto w-full" />
          </picture>
          {/* light mood tints the whole scene */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-[background,opacity] duration-700"
            style={{ background: `rgb(${tint})`, opacity: mode === 'normal' ? 0 : 0.35 }} />
          {/* fade the scene into the page colour: top (mobile only, where the text sits above) and bottom (into the colour strip) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[14%] bg-gradient-to-t from-transparent to-[#170b05] md:hidden" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[16%] bg-gradient-to-b from-transparent to-[#170b05]" />
        </div>

        <div className="relative z-[1] px-[5cqw] pb-[1cqw] pt-[8cqw] text-left md:absolute md:left-0 md:top-[29.5%] md:w-[46%] md:p-0 md:pl-[5.7%]">
          {/* the big word, running top to bottom down the right edge on mobile (on desktop it is already in the picture) */}
          <div aria-hidden="true" className="pointer-events-none absolute right-[1cqw] top-0 select-none font-archivo text-[20cqw] font-black leading-none tracking-[-0.02em] [writing-mode:vertical-rl] md:hidden" style={{ color: 'rgba(255,214,170,0.09)' }}>{(product.productName || '').split(' ')[0].toUpperCase()}</div>
          <p className="gl-lbl relative text-[3.2cqw] text-[#fbeed8]/80 md:text-[1.2cqw]">01 — New drop</p>
          <h2 className="relative mt-[1.5cqw] max-w-[70cqw] font-archivo text-[11cqw] font-black leading-[0.93] tracking-tight text-[#fbeed8] md:mt-[0.5cqw] md:max-w-[28cqw] md:text-[4.1cqw]">{product.productName}</h2>
          <p className="relative mt-[3cqw] max-w-[88cqw] text-[3.7cqw] leading-[1.4] text-[#fbeed8]/85 md:mt-[1.1cqw] md:max-w-[26cqw] md:text-[1.32cqw] md:leading-[1.35]">A woven shade that glows like a lantern. Three light tones, your choice of colour, printed the day you order.</p>
          <Link to={`/products/${product.productId}`} className="group relative mt-[3.5cqw] inline-flex items-center gap-[1cqw] text-[3.9cqw] font-bold text-[#fbeed8] md:mt-[1.2cqw] md:text-[1.45cqw]">
            <span className="border-b-2 border-[#fbeed8]/80 pb-[0.3cqw] group-hover:border-white">See all details</span><span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
          <ul className="relative mt-[4.5cqw] flex items-center gap-[2.4cqw] text-[2.7cqw] leading-tight text-[#fbeed8]/80 md:mt-[1.7cqw] md:gap-[0.8cqw] md:text-[0.88cqw]">
            <li className="flex items-center gap-[1.2cqw] md:gap-[0.4cqw]"><span className="h-[5cqw] w-[5cqw] md:h-[1.5cqw] md:w-[1.5cqw]"><IconTruck /></span>Ships in 48h</li>
            <li aria-hidden="true" className="h-[5cqw] w-px bg-white/25 md:h-[2cqw]" />
            <li className="flex items-center gap-[1.2cqw] md:gap-[0.4cqw]"><span className="h-[5cqw] w-[5cqw] md:h-[1.5cqw] md:w-[1.5cqw]"><IconBox /></span>Partial COD</li>
            <li aria-hidden="true" className="h-[5cqw] w-px bg-white/25 md:h-[2cqw]" />
            <li className="flex items-center gap-[1.2cqw] md:gap-[0.4cqw]"><span className="h-[5cqw] w-[5cqw] md:h-[1.5cqw] md:w-[1.5cqw]"><IconShield /></span><span className="text-left">Free replacement<br />if damaged</span></li>
          </ul>
        </div>
      </div>

      {/* colours, mood, price, cart */}
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-5 px-5 pb-8 pt-2 md:grid-cols-[auto_1fr_auto] md:gap-8 md:px-10 md:pb-10">
        <div className="text-center font-archivo text-[20px] font-extrabold leading-tight text-[#fbeed8] md:text-left md:text-[22px]">
          Available in<br />{variants.length || 6} colours
        </div>
        <div className="flex flex-nowrap items-center justify-center gap-2 md:flex-wrap md:justify-start md:gap-2.5" role="radiogroup" aria-label="Colour" onKeyDown={onKey}>
          {variants.map((x, i) => (
            <button key={x.variantName || i} type="button" role="radio" aria-checked={i === vi} aria-label={x.variantName} title={x.variantName?.replace(/ Woven Table Lamp$/i, '')}
              onClick={() => setVi(i)}
              className={`gl-press relative aspect-[60/68] min-w-0 max-w-[68px] flex-1 overflow-hidden rounded-xl border bg-black/30 transition-all md:h-[76px] md:w-[68px] md:flex-none md:rounded-2xl ${i === vi ? 'border-[#f5d98a] shadow-[0_0_0_2px_rgba(245,217,138,0.55)]' : 'border-white/15 opacity-80 hover:border-white/50 hover:opacity-100'}`}>
              <img src={x.variantImage?.[0]} alt="" loading="lazy" decoding="async" onError={onImgErr} className="h-full w-full object-cover" />
            </button>
          ))}
          <span className="ml-1 hidden text-[12.5px] text-paper/60 md:inline">{v?.variantName?.replace(/ Woven Table Lamp$/i, '')}</span>
        </div>
        <div className="flex flex-col items-center gap-3 md:items-end">
          <div className="inline-flex rounded-full border border-white/15 bg-black/30 p-1" role="radiogroup" aria-label="Light mood">
            {MODES.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}
                className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${mode === m.id ? 'bg-paper text-ink' : 'text-paper/70 hover:text-paper'}`}>
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: `rgb(${m.glow})` }} />{m.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-2">
              <span className="font-archivo text-[28px] font-extrabold leading-none tabular-nums">{inr(price)}</span>
              {mrp > price && <span className="text-[13px] text-paper/45 line-through">{inr(mrp)}</span>}
              {off > 0 && <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[10.5px] font-bold text-white">{off}% OFF</span>}
            </div>
            <button type="button" disabled={soldOut} onClick={() => { onAdd(product, v); setAdded(true); }}
              className="gl-press rounded-full bg-[#fbeed8] px-6 py-3 text-[14px] font-bold text-ink shadow-[0_10px_30px_rgba(0,0,0,0.4)] transition-colors hover:bg-white disabled:opacity-50">
              {soldOut ? 'Sold out' : added ? '✓ Added' : 'Add to cart'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ══ 1b. Real reviews with photos, right under the hero (trust before the scroll) ═══════════════ */
// Full-bleed photo wall. Each photo is shown at its OWN proportions (measured before the wall renders), so a wide katana
// is not cropped into a tall tile. Photos where the product is hard to see are left out (ids below, checked by eye 2 Jan 2027).
const WALL_COUNT = 18;
const WALL_SKIP = new Set([
  '6aecee6ffe92b286d2f3bc1f', '6ac70d5b818ee7a3df2c6ca2', '6ab97b8857fa8f67a04edbf7', '6a92e5219d60912882796f66', '6a92e4f89d60912882796f0d',
  '6a0df1ff7c7dc90d0107874d', '6a0dc0c593527ea37ced63ff', '69e5023103c5df3cca447743', '69e5022903c5df3cca447717', '69c8da812c00eb67d7b3a93e',
]);
const RATIO_MIN = 0.72; // width / height, kept inside this range so no tile is a sliver
const RATIO_MAX = 1.5;

/** width/height of each image once it has loaded ({} while measuring). Gives up on a slow or broken image after 3 s. */
const useRatios = (urls) => {
  const key = urls.join('|');
  const [ratios, setRatios] = useState({ key: '', map: {} });
  useEffect(() => {
    if (!urls.length) return undefined;
    let live = true;
    const map = {};
    let left = urls.length;
    const done = () => { left -= 1; if (left <= 0 && live) setRatios({ key, map }); };
    const timer = setTimeout(() => { if (live) setRatios({ key, map: { ...map } }); left = Infinity; }, 3000);
    urls.forEach((u) => {
      const im = new Image();
      im.onload = () => { if (im.naturalHeight) map[u] = im.naturalWidth / im.naturalHeight; done(); };
      im.onerror = done;
      im.src = u;
    });
    return () => { live = false; clearTimeout(timer); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return ratios.key === key ? ratios.map : null;
};

const MOBILE_WALL = 8; // photos shown on a phone before "See more" (desktop shows the whole wall)
const PhotoReviews = ({ stats }) => {
  const { data } = useGetPhotoReviewsQuery();
  const [open, setOpen] = useState(false);
  const cards = useMemo(() => reviewPhotos(data?.data?.reviews || [])
    .filter(({ review }) => !WALL_SKIP.has(String(review.id)))
    .reduce((acc, { image, review }) => {
      if (!acc.some((c) => c.review === review)) acc.push({ image, review }); // one photo per review
      return acc;
    }, []).slice(0, WALL_COUNT), [data]);
  const ratios = useRatios(cards.map((c) => c.image));
  // Nothing at all if there are no photo reviews; while loading, a skeleton wall (no layout jump once the real one appears).
  if (data && !cards.length) return null;
  const ready = data && ratios;
  const cols = 'gap-2 [column-count:2] md:gap-3 md:[column-count:4] xl:[column-count:6]';
  const pad = 'px-2 md:px-3';
  const chips = [
    [shownRating(stats), 'rating'],
    [`${shownCount(stats, 'totalReviews')}+`, 'reviews'],
    [`${ordersShown(stats?.totalOrders).toLocaleString('en-IN')}+`, 'orders delivered'],
  ];
  return (
    <section className="border-b border-ink/10 bg-white py-8 md:py-12" aria-label="Customer photos and reviews">
      <div className={`${pad} mb-5 md:mb-7`}>
        <Label className="text-brand">Why you can trust us</Label>
        <h2 className="mt-1.5 max-w-[760px] font-archivo text-[26px] font-extrabold leading-[1.02] tracking-tight text-ink md:text-[44px]">Don't take our word for it. Take theirs.</h2>
        <div className="mt-3 md:flex md:flex-wrap md:items-center md:gap-2">
          {/* three compact chips side by side on a phone; pills in one row on desktop */}
          <div className="grid grid-cols-3 gap-1.5 md:contents">
            {chips.map(([n, l]) => (
              <span key={l} className="flex flex-col items-center justify-center rounded-xl border border-ink/15 bg-paper px-1.5 py-2 text-center leading-tight md:inline-flex md:flex-row md:items-baseline md:gap-1.5 md:rounded-full md:px-3.5 md:py-1.5">
                <b className="font-archivo text-[15px] text-ink md:text-[16px]">{l === 'rating' && <span className="mr-0.5 text-star">★</span>}{n}</b>
                <span className="mt-0.5 text-[10.5px] text-muted md:mt-0 md:text-[12.5px]">{l === 'orders delivered' ? 'delivered' : l}</span>
              </span>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 md:contents">
            <span className="text-[11.5px] text-muted md:text-[12.5px]">· every photo is from a real customer</span>
            <Link to="/products" className="gl-lbl shrink-0 border-b border-ink/40 pb-0.5 text-[10px] text-ink transition-colors hover:border-brand hover:text-brand md:ml-auto">Shop what they bought →</Link>
          </div>
        </div>
      </div>
      <div className={`${pad} ${cols}`}>
        {!ready && Array.from({ length: 12 }).map((_, i) => <div key={i} className={`${['aspect-[3/4]', 'aspect-square', 'aspect-[4/5]', 'aspect-[5/4]'][i % 4]} mb-2 animate-pulse break-inside-avoid rounded-xl bg-ink/5 md:mb-3`} />)}
        {ready && cards.filter(({ image }) => ratios[image]).map(({ image, review }, i) => {
          const r = Math.min(RATIO_MAX, Math.max(RATIO_MIN, ratios[image]));
          const tall = r < 0.95;
          return (
            <Link key={review.id} to={review.productId ? `/products/${review.productId}` : '/products'}
              style={{ aspectRatio: r }} className={`group relative mb-2 block break-inside-avoid overflow-hidden rounded-xl bg-ink md:mb-3 ${!open && i >= MOBILE_WALL ? 'hidden md:block' : ''}`}>
              <img src={image} alt={`${review.userName} with ${review.productName || 'UrbanNook'}`} decoding="async" onError={onImgErr}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-2.5 md:p-3">
                <span className="block text-[10.5px] tracking-widest text-star" aria-label={`${review.rating} out of 5`}>{'★'.repeat(Math.max(1, Math.min(5, review.rating || 5)))}</span>
                {tall && review.desc && <span className="mt-0.5 block line-clamp-2 text-[11.5px] leading-snug text-white/90">{review.desc}</span>}
                <span className="mt-0.5 block truncate text-[11.5px] font-semibold text-white">{review.userName}</span>
                {review.productName && <span className="gl-lbl block truncate text-[8px] text-white/60">{review.productName}</span>}
              </span>
            </Link>
          );
        })}
      </div>
      {ready && !open && cards.length > MOBILE_WALL && (
        <div className="mt-2 px-2 md:hidden">
          <button type="button" onClick={() => setOpen(true)} className="gl-press w-full rounded-full border border-ink/20 bg-paper py-3 text-[14px] font-bold text-ink">See more reviews ↓</button>
        </div>
      )}
    </section>
  );
};

/* ══ 1c. Pick up where you left off (returning visitors only, read from this device) ═══════════ */
const RecentlyViewed = ({ products }) => {
  const ids = useRecentlyViewed();
  const items = ids.map((id) => products.find((p) => p.productId === id)).filter(Boolean).slice(0, 6);
  if (!items.length) return null;
  return (
    <section className="bg-paper py-8 md:py-12" aria-label="Recently viewed">
      <div className="mx-auto max-w-[1280px] px-5">
        <Reveal className="mb-4 flex items-end justify-between gap-3">
          <div>
            <Label className="text-brand">Welcome back</Label>
            <h2 className="mt-1 font-archivo text-[22px] font-extrabold leading-tight text-ink md:text-[32px]">Pick up where you left off</h2>
          </div>
        </Reveal>
        <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 gl-hscroll md:gap-4">
          {items.map((p, i) => (
            <div key={p.productId} className="w-[44vw] max-w-[230px] shrink-0 snap-start md:w-[220px]"><HomeProductCard p={p} index={i} listId="home_recent" listName="Recently viewed" /></div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ══ 2. Shop by obsession ════════════════════════════════════════════════════ */
const CategoryTiles = ({ products }) => {
  const cats = useMemo(() => {
    const seen = [];
    products.forEach((p) => {
      if (!p.productCategory || seen.some((c) => c.name === p.productCategory)) return;
      seen.push({ name: p.productCategory, img: productImg(p), count: products.filter((x) => x.productCategory === p.productCategory).length });
    });
    return sortByCategoryPriority(seen, (c) => c.name).slice(0, 5);
  }, [products]);
  if (cats.length < 3) return null;
  const spot = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <section className="bg-paper py-12 md:py-20">
      <div className="mx-auto max-w-[1280px] px-5">
        <SectionHead kicker="Find your corner" title="Shop by obsession" to="/products" cta="Shop all" />
        <Stagger className="grid auto-rows-[150px] grid-cols-2 gap-3 md:auto-rows-[250px] md:grid-cols-3 md:gap-4" stagger={0.07}>
          {cats.map((c, i) => (
            <StaggerItem key={c.name} className={i === 0 ? 'col-span-2 md:col-span-1 md:row-span-2' : ''}>
              <Link to={categoryPath(c.name)} onPointerMove={spot}
                className="group relative block h-full overflow-hidden rounded-2xl bg-ink [--mx:50%] [--my:50%]">
                {/* Wide first tile on phones (2 columns x 150px): a square product photo would be cropped to a
                    blurry middle strip, so show it whole (contain) over a blurred copy of itself. */}
                {i === 0 && <img src={c.img} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl md:hidden" />}
                <img src={c.img} alt={`${CATEGORY_LABEL[c.name] || c.name} by UrbanNook`} loading="lazy" decoding="async" onError={onImgErr} className={`relative h-full transition-transform duration-700 group-hover:scale-[1.06] ${i === 0 ? `object-contain md:w-full md:object-cover w-full` : 'w-full object-cover'} opacity-90`} />
                <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: 'radial-gradient(260px circle at var(--mx) var(--my), rgba(255,255,255,0.22), transparent 60%)' }} />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 md:p-5">
                  <span>
                    <span className="block font-archivo text-[20px] font-extrabold leading-none text-white md:text-[28px]">{CATEGORY_LABEL[c.name] || c.name}</span>
                    <span className="gl-lbl mt-1.5 block text-[9.5px] text-white/65">{c.count} {c.count === 1 ? 'piece' : 'pieces'}</span>
                  </span>
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:translate-x-1 group-hover:bg-brand group-hover:text-white" aria-hidden="true">→</span>
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
};

/* ══ 3. Deal wall ════════════════════════════════════════════════════════════ */
// A mix across offer families (katana, LED, kunai, poster...), not the first ten of one family.
const FAMILIES = [
  ['kunai', /kunai/i], ['poster', /poster/i], ['led', /\bled/i], ['katana', /katana/i],
  ['lamp', /lamp/i], ['gta', /gta|controller/i], ['pen', /pen stand/i],
];
const familyOf = (c) => (FAMILIES.find(([, re]) => re.test(`${c.title || ''} ${c.subtitle || ''}`)) || ['other'])[0];
const SHOW_ORDER = ['katana', 'led', 'kunai', 'poster', 'lamp', 'gta', 'pen', 'other'];
// Home order: Katana (1 / 2 katanas, katana + kunai), then 3D posters, then lamps. Matched on the offer title,
// so a renamed offer drops out of its slot; if fewer than 3 match, fall back to a mix across families.
const DEAL_ORDER = [/buy 1 katana/i, /katana \+ kunai/i, /buy 2 katanas/i, /buy 2 posters/i, /katana \+ 3d poster/i, /buy a lamp/i, /buy 2 lamps/i];
const pickDeals = (combos, perFamily = 2, cap = 7) => {
  const ordered = DEAL_ORDER.map((re) => combos.find((c) => re.test(c.title || ''))).filter(Boolean);
  if (ordered.length >= 3) return ordered.slice(0, cap);
  const groups = {};
  combos.forEach((c) => { (groups[familyOf(c)] ||= []).push(c); });
  // Round-robin, so the first screen already shows katana, LED, kunai and poster offers side by side.
  const out = [];
  for (let round = 0; round < perFamily; round += 1) SHOW_ORDER.forEach((f) => { if (groups[f]?.[round]) out.push(groups[f][round]); });
  return out.slice(0, cap);
};

const DealWall = ({ combos }) => {
  const { live, d, h, m, s } = useNewYearSale();
  const deals = useMemo(() => pickDeals(combos), [combos]);
  if (!combos.length) return null;
  return (
    <section className="relative overflow-hidden border-y border-ink/10 bg-white py-12 md:py-20" aria-label="Live offers">
      <div className="relative mx-auto max-w-[1280px] px-5">
        <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-9">
          <div>
            <Label className="text-brand">Live now · apply automatically in your cart</Label>
            <h2 className="mt-1.5 font-archivo text-[28px] font-extrabold leading-[1.02] tracking-tight text-ink md:text-[44px]">Deals that stack up</h2>
          </div>
          <div className="flex items-center gap-3">
            {live && (
              <span className="inline-flex items-baseline gap-1.5 rounded-full border border-brand/40 bg-brand/5 px-3 py-1 tabular-nums">
                <span className="gl-lbl text-[9px] text-muted">Sale ends in</span>
                <b className="text-[13px] text-brand">{d > 0 ? `${d}d ` : ''}{pad(h)}:{pad(m)}:{pad(s)}</b>
              </span>
            )}
            <Link to="/offers" className="gl-press inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[12.5px] font-bold text-white transition-colors hover:bg-brand">More offers <span aria-hidden="true">→</span></Link>
          </div>
        </Reveal>
        {/* Compact rows (same as the /offers page): photo, name, price and button on one line, so many deals fit one screen. */}
        <div className="grid gap-2.5 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {deals.map((combo) => (
            <div key={combo.id || combo.promotionId || combo.name} className="overflow-hidden rounded-xl border border-ink/10">
              <OfferCard combo={combo} variant="row" />
            </div>
          ))}
        </div>
        <Link to="/offers" className="gl-press mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 bg-paper py-3 text-[14px] font-bold text-ink transition-colors hover:border-brand hover:text-brand">
          See all {combos.length} live offers <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
};

/* ══ 4. Bestsellers bento ════════════════════════════════════════════════════ */
const BentoCard = ({ rank, href, title, image, price, mrp, onClick, action }) => {
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white">
      <Link to={href} onClick={onClick} className="relative block aspect-[4/5] overflow-hidden bg-[#ece5da]" aria-label={title}>
        <img src={image} alt="" loading="lazy" decoding="async" onError={onImgErr} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" aria-hidden="true" />
        <span className="absolute bottom-1 left-3 font-archivo text-[54px] font-black leading-none text-white/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] md:text-[64px]" aria-hidden="true">{rank}</span>
        {rank === 1 && <span className="absolute left-3 top-3 rounded-sm bg-brand px-2 py-0.5 font-archivo text-[10px] font-extrabold uppercase tracking-[0.16em] text-white">#1 Bestseller</span>}
        {off > 0 && <span className="absolute right-3 top-3 rounded-sm bg-white px-2 py-0.5 text-[11px] font-extrabold text-sale">{off}% OFF</span>}
      </Link>
      <div className="flex flex-1 flex-col p-3.5 md:p-4">
        <h3 className="line-clamp-2 min-h-[2.5em] font-archivo text-[15px] font-bold leading-[1.25] text-ink md:text-[16px]">{title}</h3>
        <p className="mt-1.5 flex items-baseline gap-2">
          {price > 0 && <span className="text-[17px] font-extrabold tabular-nums text-ink">{inr(price)}</span>}
          {mrp > price && <s className="text-[12.5px] tabular-nums text-faint">{inr(mrp)}</s>}
        </p>
        {action}
      </div>
    </article>
  );
};

const Bento = ({ items, katana, onAdd }) => {
  if (items.length < 2) return null;
  const [big, ...rest] = items;
  const bestsellers = [big, ...rest.slice(0, katana ? 3 : 4)];
  // the katana tile takes rank 2 (it stands for the whole katana range, not one product)
  const cards = bestsellers.flatMap((p, i) => {
    const v = firstVariant(p);
    const product = {
      key: p.productId, href: `/products/${p.productId}`, title: p.productName, image: productImg(p),
      price: p?.effectivePrice ?? v.variantPrice, mrp: p?.effectiveMrp ?? v.variantMrp, p, v,
    };
    return i === 0 && katana
      ? [product, { key: 'katana', href: '/category/anime-katana', title: 'Anime Katanas · Wooden & LED', image: katana.image, price: katana.from, mrp: 0 }]
      : [product];
  });
  const quickAdd = (c) => c.p && (
    <button type="button" onClick={() => onAdd(c.p, c.v)} className="gl-press mt-3 w-full rounded-full border border-ink/20 py-2.5 text-[13px] font-bold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white">Quick add</button>
  );
  const shopKatanas = (
    <Link to="/category/anime-katana" className="gl-press mt-3 block w-full rounded-full border border-ink/20 py-2.5 text-center text-[13px] font-bold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white">Shop katanas →</Link>
  );
  return (
    <section className="bg-paper py-12 md:py-20">
      <div className="mx-auto max-w-[1280px] px-5">
        <SectionHead kicker="The hype" title="Bestsellers" to="/products" />
        {/* phones: swipe through ranked cards (next one peeks in); desktop: one even row */}
        <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 gl-hscroll md:mx-0 md:grid md:gap-4 md:overflow-visible md:px-0 md:pb-0 md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]" style={{ '--n': Math.min(cards.length, 5) }}>
          {cards.slice(0, 5).map((c, i) => (
            <Reveal key={c.key} delay={0.05 * i} className="w-[62vw] max-w-[270px] shrink-0 snap-start md:w-auto md:max-w-none">
              <BentoCard
                rank={i + 1} href={c.href} title={c.title} image={c.image} price={c.price} mrp={c.mrp}
                onClick={c.p ? () => trackSelectItem?.({ itemId: c.p.productId, itemName: c.p.productName, itemVariant: c.v.variantName || '', price: c.price || 0, listId: 'home_best', listName: 'Bestsellers', index: i }) : undefined}
                action={c.p ? quickAdd(c) : shopKatanas}
              />
            </Reveal>
          ))}
        </div>
        <div className="mt-6 text-center md:mt-8">
          <Link to="/products" className="gl-press inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3 text-[14px] font-bold text-white transition-colors hover:bg-brand">See everything we make <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  );
};

/* ══ 5. Statement: the 3D coverflow (brought back from the old page) + manifesto ══ */
const Statement = ({ images, aspect }) => (
  <section className="overflow-hidden border-y border-white/10 bg-ink text-paper">
    <div className="mx-auto flex max-w-[1100px] flex-col items-center px-7 py-12 text-center md:px-12 md:py-24">
      <div className="relative w-full max-w-[1000px]">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(232,93,39,0.38) 0%, rgba(230,51,41,0.12) 42%, transparent 70%)' }} />
        {images.length > 0 && <CoverflowCarousel images={images} aspect={aspect} />}
      </div>
      <div className="mt-10 max-w-2xl md:mt-14">
        <p className="gl-lbl mb-4 text-brand">The UrbanNook Way</p>
        <TextReveal as="h2" text="Built to order. Not to sit in a warehouse." delay={0.1} className="font-archivo text-4xl font-extrabold leading-[0.95] tracking-tight text-paper md:text-6xl" />
        <Reveal delay={0.2} className="mx-auto mt-6 max-w-md text-base text-paper/70 md:text-lg">Every piece is 3D-printed the moment you order it - less waste, sharper detail, and a finish you won't find on a shelf.</Reveal>
      </div>
    </div>
  </section>
);

/* ══ 6. New drops scroller with progress ═════════════════════════════════════ */
const Drops = ({ items }) => {
  const track = useRef(null);
  const [pct, setPct] = useState(0);
  const onScroll = () => {
    const el = track.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setPct(max > 0 ? el.scrollLeft / max : 0);
  };
  const nudge = (dir) => { const el = track.current; if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' }); };
  if (items.length < 3) return null;
  return (
    <section className="bg-[#efece6] py-12 md:py-20">
      <div className="mx-auto max-w-[1280px] px-5">
        <Reveal className="mb-6 flex items-end justify-between gap-4 md:mb-9">
          <div>
            <Label className="text-brand">Fresh drop</Label>
            <h2 className="mt-1.5 font-archivo text-[28px] font-extrabold leading-[1.02] tracking-tight text-ink md:text-[44px]">New arrivals</h2>
          </div>
          <div className="hidden gap-2 md:flex">
            <button type="button" onClick={() => nudge(-1)} aria-label="Previous" className="gl-press grid h-10 w-10 place-items-center rounded-full border border-ink/20 bg-white hover:border-ink">‹</button>
            <button type="button" onClick={() => nudge(1)} aria-label="Next" className="gl-press grid h-10 w-10 place-items-center rounded-full border border-ink/20 bg-white hover:border-ink">›</button>
          </div>
        </Reveal>
        <div ref={track} onScroll={onScroll} className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 gl-hscroll md:gap-4">
          {items.map((p, i) => (
            <div key={p.productId} className="w-[64vw] max-w-[270px] shrink-0 snap-start md:w-[250px]"><HomeProductCard p={p} index={i} listId="home_new" listName="New Arrivals" /></div>
          ))}
        </div>
        <div className="mt-4 h-[3px] overflow-hidden rounded-full bg-ink/10" aria-hidden="true"><div className="h-full rounded-full bg-brand transition-[width] duration-150" style={{ width: `${Math.max(8, pct * 100)}%` }} /></div>
      </div>
    </section>
  );
};

/* ══ Page ════════════════════════════════════════════════════════════════════ */
/* ══ Sticky bottom bar (phones only): WhatsApp + add the hero lamp, shown once the hero has scrolled away ═══════ */
const WA_HOME_MSG = 'Hi Urban Nook! I have a question about a product.';
const StickyBar = ({ product, onAdd }) => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const nearEnd = y + window.innerHeight > document.documentElement.scrollHeight - 500; // the page's own WhatsApp banner is there
      setShow(y > window.innerHeight * 0.9 && !nearEnd);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const v = product ? firstVariant(product) : null;
  if (!product || !v) return null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ duration: 0.25 }}
          data-sticky-buybar
          className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2.5 border-t border-hair bg-paper/95 px-4 py-2.5 backdrop-blur md:hidden"
        >
          <a href={getSupportWhatsAppUrl(WA_HOME_MSG, WA_SOURCE.HELP)} onClick={onSupportWhatsAppClick(WA_HOME_MSG, WA_SOURCE.HELP)} aria-label="Ask us on WhatsApp"
            className="gl-press grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-ink/20 bg-white text-[#1f9d55]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /><path d="M8.500 9.500h7M8.500 12.500h4.500" strokeLinecap="round" /></svg>
          </a>
          <button type="button" onClick={() => onAdd(product, v)} className="gl-press flex h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl bg-brand px-4 text-[14px] font-bold text-white">
            <span className="truncate">Add {product.productName}</span>
            <span className="shrink-0 tabular-nums">{inr(v.variantPrice)}</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const HomePageV2 = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  useEffect(() => { window.scrollTo(0, 0); }, []);

  const { data: prodRes } = useGetProductsQuery({ page: 1, limit: 24 });
  const products = useMemo(() => productList(prodRes), [prodRes]);
  const { data: featRes } = useGetFeaturedProductsQuery({ limit: 1 }, { refetchOnMountOrArgChange: false, refetchOnFocus: false, refetchOnReconnect: false });
  const { data: offersRes } = useGetHomeComboOffersQuery();
  const combos = offersRes?.data?.combos || [];
  const { data: statsRes } = useGetPublicStatsQuery();

  const byTag = (t) => products.filter((p) => (p.tags || []).includes(t));
  // Hero = newest lamp that carries the new_arrival tag, else the newest lamp, else the first product.
  const hero = useMemo(() => {
    const lamps = products.filter((p) => p.productCategory === 'Lamp');
    return lamps.find((p) => (p.tags || []).includes('new_arrival')) || lamps[0] || products[0] || null;
  }, [products]);
  // Coverflow: the Anime Action Figures product, one hero shot per character (the page's showpiece; 1:1 photos).
  // Falls back to the featured product's own shots, then a reel across the catalogue (the old page's rule).
  const reel = useMemo(() => {
    const real = (list) => [...new Set(list.filter((x) => x && !x.includes('/assets/logo')))];
    const figs = products.find((p) => /action figure/i.test(p.productName || ''));
    if (figs) {
      const heroes = (figs.variantDetails || []).map((v) => v?.variantImage?.[0]);
      const pick = (figs.variantDetails || []).filter((v) => /zoro|naruto|vegito|goku|luffy|sukuna|nezuko|pain|akaza|ichigo|sanji/i.test(v?.variantName || '')).map((v) => v?.variantImage?.[0]);
      const out = real([...pick, ...heroes]).slice(0, 10);
      if (out.length >= 5) return { images: out, aspect: 1 };
    }
    const featured = productList(featRes)[0] || products[0];
    const gallery = real(firstVariant(featured)?.variantImage || []);
    if (gallery.length > 1) return { images: gallery, aspect: 0.74 };
    const own = real([...gallery, ...(featured?.secondaryImages || []), featured?.productImg]);
    if (own.length > 1) return { images: own, aspect: 0.74 };
    const across = real(products.map(productImg)).slice(0, 8);
    return { images: across.length ? across : own, aspect: 0.74 };
  }, [featRes, products]);
  // Bestsellers bento: the tagged bestsellers, minus the pen stand, with the 3D poster and the action figures in, and the
  // wooden + LED katanas folded into ONE "Anime Katanas" tile that opens the katana section (asked for 2 Jan 2027).
  // The clean way is the product tags in admin; this only shapes what the tags give.
  const { best, katana } = useMemo(() => {
    const isKatana = (p) => ['katana', 'ledkatana'].includes(String(p.productSubCategory || '').toLowerCase()) && !/\bstand\b/i.test(p.productName || '');
    const tagged = products.filter((p) => (p.tags || []).includes('best_seller') && !/pen stand/i.test(p.productName || '') && !isKatana(p));
    const pin = (re) => products.find((p) => re.test(p.productName || '') && !/gift/i.test(p.productName || ''));
    const list = [...tagged];
    [pin(/lenticular|3d poster/i), pin(/action figure/i)].forEach((p) => { if (p && !list.some((x) => x.productId === p.productId)) list.push(p); });
    const katanas = products.filter(isKatana);
    const prices = katanas.map((p) => p?.effectivePrice ?? firstVariant(p)?.variantPrice).filter((n) => n > 0);
    const kat = katanas.length ? { image: productImg(katanas[0]), from: Math.min(...prices) } : null;
    return { best: list.slice(0, 4), katana: kat };
  }, [products]);
  const arrivals = byTag('new_arrival').slice(0, 10);

  const add = useCallback((p, v) => {
    const variant = v || firstVariant(p);
    dispatch(addItem({ id: p.productId, mongoId: p.productId, name: p.productName, price: variant.variantPrice, image: variant.variantImage?.[0], quantity: 1, selectedVariant: variant.variantName }));
    trackAddToCart?.({ itemId: p.productId, itemName: p.productName, itemVariant: variant.variantName || '', price: variant.variantPrice || 0, quantity: 1, placement: 'home_v2' });
    dispatch(setShowCartModal(true));
  }, [dispatch]);

  useEffect(() => {
    if (products.length) trackViewItemList?.({ listName: 'Home', listId: 'home', items: products.map((p, i) => ({ itemId: p.productId, itemName: p.productName, price: firstVariant(p)?.variantPrice || 0, index: i })) });
  }, [products]);

  return (
    <div className="font-inter bg-paper text-ink">
      <SEOHead url="/" />
      <h1 className="sr-only">UrbanNook - 3D printed desk lamps, anime katanas and home decor, made in India</h1>
      <LightLab product={hero} onAdd={add} />
      <RecentlyViewed products={products} />
      <CategoryTiles products={products} />
      <DealWall combos={combos} />
      <Bento items={best} katana={katana} onAdd={add} />
      <Statement images={reel.images} aspect={reel.aspect} />
      <Drops items={arrivals} />
      <PhotoReviews stats={statsRes?.data} />
      <StickyBar product={hero} onAdd={add} />
      <section className="bg-brand py-10 text-center text-white md:py-14">
        <div className="mx-auto max-w-[720px] px-5">
          <h2 className="font-archivo text-[26px] font-extrabold leading-tight md:text-[40px]">Not sure what to pick?</h2>
          <p className="mt-2 text-[14px] text-white/85 md:text-[15.5px]">Tell us your room and budget on WhatsApp. We will suggest the right piece.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => navigate('/products')} className="gl-press rounded-full bg-white px-7 py-3 text-[14px] font-bold text-brand">Browse everything</button>
            <Link to="/offers" className="gl-press rounded-full border border-white/60 px-7 py-3 text-[14px] font-semibold text-white hover:bg-white/10">See all offers</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

const HomePageV2WithMotion = () => <MotionRoot><HomePageV2 /></MotionRoot>;
export default HomePageV2WithMotion;
