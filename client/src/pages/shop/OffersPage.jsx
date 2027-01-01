import { useEffect, useMemo, useState } from 'react';
import SEOHead from '../../component/SEOHead';
import { OfferCard } from '../../component/ComboOfferSection';
import FreeGiftOffers from '../../component/offers/FreeGiftOffers';
import { useFreeGiftCards } from '../../hooks/useFreeGiftCards';
import CouponOffersSection from '../../component/offers/CouponOffersSection';
import FestiveCountdown from '../../component/festive/FestiveCountdown';
import SantaGreeting from '../../component/festive/christmas/SantaGreeting';
import { useChristmasOffers } from '../../component/festive/christmas/useChristmasOffers';
import { useGetHomeComboOffersQuery } from '../../store/api/userApi';
import { useSiteCampaign } from '../../hooks/useSiteCampaign';
import { openCartToReview } from '../../utils/checkoutIntent';

// Which product family an offer belongs to, read from the product its first slot asks for.
const GROUPS = [
  { key: 'wooden', label: 'Wooden Katanas' },
  { key: 'led', label: 'LED Katanas' },
  { key: 'kunai', label: 'Kunai' },
  { key: 'posters', label: 'Posters' },
  { key: 'more', label: 'Lamps & more' },
];
// every family an offer applies to: an offer that works with ANY katana (wooden or LED) belongs to both
const groupsOf = (c) => {
  const labels = (c?.builder?.combos?.[0]?.slots?.[0]?.options || []).map((o) => String(o.label || ''));
  if (!labels.length) labels.push(String(c?.title || ''));
  const out = new Set();
  labels.forEach((label) => {
    if (/led/i.test(label)) out.add('led');
    else if (/katana/i.test(label)) out.add('wooden');
    else if (/kunai/i.test(label)) out.add('kunai');
    else if (/poster/i.test(label)) out.add('posters');
    else out.add('more');
  });
  return [...out];
};
// how many items you have to buy to get the offer (the bonus/reward item is not counted)
const triggerCount = (c) => {
  const sl = c?.builder?.combos?.[0]?.slots || [];
  if (sl.some((x) => x.optional)) return sl.filter((x) => !x.optional).length;
  const ids = sl.map((x) => x.options?.[0]?.productId);
  if (sl.length > 1 && ids.slice(0, -1).every((i) => i === ids[0]) && ids[ids.length - 1] !== ids[0]) return sl.length - 1;
  return Math.max(1, sl.length);
};

const Chip = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick} aria-pressed={on}
    className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${on ? 'border-brand bg-brand text-white' : 'border-ink/15 bg-white text-ink hover:border-ink/40'}`}>
    {children}
  </button>
);

/**
 * Every live offer in one place. Each card opens the same chooser the home
 * page uses (ComboBuilderSheet: pick the designs the offer allows); confirming
 * adds them to the cart through the same logic and goes straight on to
 * checkout, where the usual payment options appear. With 10-15 offers live,
 * this is where a shopper can actually compare them.
 */
const OffersPage = () => {
  // the rendered page carries the offers of the last build: always fetch the live list on load, never show a stale one
  const { data, isLoading } = useGetHomeComboOffersQuery(undefined, { refetchOnMountOrArgChange: true });
  const { active, can, copy } = useSiteCampaign();
  const [group, setGroup] = useState('all'); // product family filter
  const gifts = useFreeGiftCards(); // free pick-one gifts (poster size) the cart has unlocked

  useEffect(() => { window.scrollTo(0, 0); }, []);
  // Every offer here ends at checkout: fetch that page's code while the
  // shopper is still choosing, so "Add" → payment options doesn't wait on it.
  useEffect(() => {
    const t = setTimeout(() => import('../index.js').then((m) => m.CheckoutPage?.preload?.()), 1500);
    return () => clearTimeout(t);
  }, []);

  const all = useMemo(() => (data?.data?.combos || []).map((c) => ({ c, groups: groupsOf(c), group: groupsOf(c)[0], qty: triggerCount(c) })), [data]);
  // chips only for families that really have a live offer; fixed, easy-to-scan order
  const groups = GROUPS.filter((g) => all.some((o) => o.groups.includes(g.key)) || (g.key === 'posters' && gifts.length > 0));
  const countOf = (k) => all.filter((o) => o.groups.includes(k)).length + (k === 'posters' ? gifts.length : 0);
  const showGifts = gifts.length > 0 && (group === 'all' || group === 'posters');
  const shown = all.filter((o) => group === 'all' || o.group === group)
    .sort((a, b) => GROUPS.findIndex((g) => g.key === a.group) - GROUPS.findIndex((g) => g.key === b.group) || a.qty - b.qty);

  const festive = active && can('sectionAccents');
  const christmas = useChristmasOffers(); // Santa beside the heading
  const goCheckout = () => openCartToReview();

  return (
    <div className="font-inter min-h-screen bg-[#faf1e8] text-ink">
      <SEOHead
        title="Offers & Combos"
        url="/offers"
        description="All live UrbanNook offers in one place: combo deals, free stands and gifts, and coupons on 3D-printed lamps, anime katanas and décor."
      />

      {/* hero: one crimson band instead of a black page; clears the hanging garland at the top */}
      <div className="bg-[#8f1b27]">
        <div className="mx-auto max-w-[1240px] px-4 pb-6 pt-14 sm:px-6 md:pb-9 md:pt-16">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="gl-lbl text-[11px] text-star">{festive ? copy.eyebrow || 'Festive offers' : 'Live offers'}</p>
              <h1 className="mt-1 text-[32px] font-extrabold leading-[1.05] tracking-tight text-[#fde0c4] md:text-5xl">{festive ? copy.offersTitle || 'Offers' : 'Offers & Combos'}</h1>
              <p className="mt-2 max-w-md text-[13.5px] leading-snug text-[#fde0c4]/80">Pick an offer, choose your designs and check out. The discount is applied for you.</p>
            </div>
            {christmas && <SantaGreeting className="mt-3" />}
          </div>
          {festive && <div className="mt-4"><FestiveCountdown tone="light" /></div>}
          {/* coupons first: the quickest saving, so they sit in the hero */}
          <div className="mt-5 empty:hidden" aria-label="Coupons"><CouponOffersSection variant="strip" /></div>
        </div>
      </div>

      <section className="mx-auto max-w-[1240px] px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-14">
        {/* optional filter: tap a family to see only its offers (the number is how many are live) */}
        {!isLoading && groups.length > 1 && (
          <div className="mb-4 flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide" role="group" aria-label="Filter offers">
            <Chip on={group === 'all'} onClick={() => setGroup('all')}>All offers · {all.length + gifts.length}</Chip>
            {groups.map((g) => <Chip key={g.key} on={group === g.key} onClick={() => setGroup(g.key)}>{g.label} · {countOf(g.key)}</Chip>)}
          </div>
        )}

        {isLoading ? (
          <div role="status" aria-live="polite">
            {/* the offers list is built on the server and can take a few seconds: say so, with a spinner, then hold the layout with placeholders */}
            <div className="mb-4 flex items-center justify-center gap-2.5 py-2 text-[14px] font-semibold text-ink/70">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand/25 border-t-brand motion-reduce:animate-none" aria-hidden="true" />
              Loading the latest offers…
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{[...Array(6)].map((_, i) => <div key={i} className="h-[132px] animate-pulse bg-black/5 motion-reduce:animate-none" />)}</div>
          </div>
        ) : all.length === 0 && !gifts.length ? (
          <div className="bg-white py-16 text-center shadow-sm">
            <p className="text-lg font-extrabold">No combo offers right now</p>
            <p className="mt-1 text-sm text-ink/60">Coupons above still apply at checkout.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {showGifts && <FreeGiftOffers gifts={gifts} />}
            {shown.map(({ c }) => (
              <OfferCard key={c.id} variant="row" combo={c} festive={festive} priceLabel={copy.priceLabel} onAdded={goCheckout} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default OffersPage;
