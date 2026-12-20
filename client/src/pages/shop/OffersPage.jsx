import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SEOHead from '../../component/SEOHead';
import SortMenu from '../../component/SortMenu';
import { OfferCard } from '../../component/ComboOfferSection';
import CouponOffersSection from '../../component/offers/CouponOffersSection';
import FestiveCountdown from '../../component/festive/FestiveCountdown';
import SantaGreeting from '../../component/festive/christmas/SantaGreeting';
import { useChristmasOffers } from '../../component/festive/christmas/useChristmasOffers';
import { useGetHomeComboOffersQuery } from '../../store/api/userApi';
import { useGetProductsQuery } from '../../store/api/productsApi';
import { useSiteCampaign } from '../../hooks/useSiteCampaign';
import { OFFER_SORTS, sortOffers } from '../../utils/offerSort';
import { offerName } from '../../utils/offerName';

/**
 * Every live offer in one place. Each card opens the same chooser the home
 * page uses (ComboBuilderSheet: pick the designs the offer allows); confirming
 * adds them to the cart through the same logic and goes straight on to
 * checkout, where the usual payment options appear. With 10-15 offers live,
 * this is where a shopper can actually compare them.
 */
const OffersPage = () => {
  const navigate = useNavigate();
  const { data, isLoading } = useGetHomeComboOffersQuery();
  // Same args as header/home: a cache hit, used only for the "Trending" sort.
  const { data: prodRes } = useGetProductsQuery({ page: 1, limit: 24 });
  const { active, can, copy } = useSiteCampaign();
  const [sort, setSort] = useState('featured');

  useEffect(() => { window.scrollTo(0, 0); }, []);
  // Every offer here ends at checkout: fetch that page's code while the
  // shopper is still choosing, so "Add" → payment options doesn't wait on it.
  useEffect(() => {
    const t = setTimeout(() => import('../index.js').then((m) => m.CheckoutPage?.preload?.()), 1500);
    return () => clearTimeout(t);
  }, []);

  const productsById = useMemo(() => {
    const list = prodRes?.data?.listofPublishedProducts || prodRes?.data?.products || [];
    return new Map(list.map((p) => [p.productId, p]));
  }, [prodRes]);
  const names = useMemo(() => new Map([...productsById].map(([id, p]) => [id, p.productName])), [productsById]);
  const combos = useMemo(() => sortOffers(data?.data?.combos || [], sort, productsById), [data, sort, productsById]);

  const festive = active && can('sectionAccents');
  const christmas = useChristmasOffers(); // Santa beside the heading
  const goCheckout = () => navigate('/checkout');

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
        </div>
      </div>

      <section className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 md:py-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="whitespace-nowrap text-sm font-semibold text-ink/70">{combos.length} {combos.length === 1 ? 'offer' : 'offers'} live</p>
          <SortMenu value={sort} options={OFFER_SORTS} onChange={setSort} />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{[...Array(6)].map((_, i) => <div key={i} className="h-[132px] animate-pulse bg-black/5 motion-reduce:animate-none" />)}</div>
        ) : combos.length === 0 ? (
          <div className="bg-white py-16 text-center shadow-sm">
            <p className="text-lg font-extrabold">No combo offers right now</p>
            <p className="mt-1 text-sm text-ink/60">Coupons below still apply at checkout.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {combos.map((c) => (
              <OfferCard key={c.id} variant="row" combo={{ ...c, title: offerName(c, names) }} festive={festive} priceLabel={copy.priceLabel} onAdded={goCheckout} />
            ))}
          </div>
        )}
      </section>

      {/* coupons on a crimson band, where the cream tickets stand out */}
      {/* empty:hidden - with no live coupons the strip renders nothing, so no empty red block is left behind */}
      <section className="bg-[#8f1b27] py-7 pb-24 empty:hidden md:pb-14" aria-label="Coupons">
        <CouponOffersSection variant="strip" />
      </section>
    </div>
  );
};

export default OffersPage;
