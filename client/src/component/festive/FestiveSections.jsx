import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ComboOfferSection from '../ComboOfferSection';
import FestiveCountdown from './FestiveCountdown';
import SectionDecor from './SectionDecor';
import { useSiteCampaign } from '../../hooks/useSiteCampaign';
import { useChristmasCards } from './christmas/useChristmasCards';
import { afterPageLoad } from './christmas/afterLoad';

// ~400 KB of artwork: only fetched while a Christmas campaign shows it.
// (fetched only after the page has loaded, and its place is held meanwhile so nothing jumps when it arrives)
const ComboBuilderSheet = lazy(() => import('../ComboBuilderSheet'));
const ChristmasBox = lazy(() => afterPageLoad().then(() => import('./christmas/campaign/ChristmasCampaign')).then((m) => ({ default: m.ChristmasBox })));
const BoxPlaceholder = ({ tall }) => (
  <div className="mx-auto w-full max-w-[520px] px-2 py-[16px] md:max-w-[960px] md:px-[13px]" aria-hidden="true">
    <div style={{ '--xm-ph': 'calc((min(100vw, 520px) - 16px) * 0.3517 + 104px + 2 * min((min(100vw, 520px) - 66px) / 3, 124px))' }} className={`rounded-[14px] bg-[#f1d8ba] ${tall ? 'h-[var(--xm-ph)] md:h-auto md:aspect-[934/507]' : 'aspect-[688/242]'}`} />
  </div>
);

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

/**
 * Admin-picked gifting/"festive favourites" products (admin → Festive →
 * Sections: specific products and/or whole categories, capped). The server
 * resolves them and only returns sellable products; the optional offer badge is
 * the NAME of the linked, currently-live promotion - no discount or shipping
 * claim is written here. Prices shown are plain current prices ("From ₹X").
 */
const GiftingSection = ({ section }) => {
  const { can, copy } = useSiteCampaign();
  const accents = can('sectionAccents');

  return (
    <section
      className="relative overflow-hidden bg-surface pt-14 pb-14 sm:pt-20 sm:pb-20"
      aria-label={section.title || 'Festive favourites'}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-star/60 to-transparent" aria-hidden="true" />
      <SectionDecor />

      <div className="relative z-10 px-4 lg:px-12 mb-8 text-center">
        <span className="inline-flex items-center gap-2 gl-lbl text-[11px] text-sale tracking-[0.18em]">
          <span aria-hidden="true">✦</span> {copy.eyebrow || 'Festive Favourites'} <span aria-hidden="true">✦</span>
        </span>
        <h2 className="font-archivo font-extrabold text-[28px] sm:text-4xl leading-tight text-ink mt-2">{section.title || 'Gifts they will remember'}</h2>
        {section.subtitle && <p className="text-muted text-sm sm:text-base mt-2 max-w-xl mx-auto">{section.subtitle}</p>}
        {section.offerLabel && (
          <span className="inline-block mt-3 bg-save text-white text-[11px] font-bold pl-3.5 pr-2.5 py-1 rounded-l-full rounded-r-md un-shine">{section.offerLabel}</span>
        )}
        {accents && <div className="mt-4 flex justify-center"><FestiveCountdown tone="dark" /></div>}
      </div>

      <ul className="relative z-10 max-w-[1200px] mx-auto px-4 lg:px-8 flex gap-3 sm:gap-4 overflow-x-auto gl-hscroll pb-2 snap-x sm:grid sm:grid-cols-3 lg:grid-cols-4 sm:overflow-visible list-none m-0">
        {section.items.map((p) => (
          <li key={p.productId} className="shrink-0 w-[44vw] sm:w-auto snap-start">
            <Link
              to={`/products/${p.productId}`}
              className="group block h-full bg-white rounded-xl overflow-hidden border-2 border-star/40 transition-all duration-300 hover:-translate-y-1 hover:border-star hover:shadow-[0_14px_34px_-12px_rgb(0_0_0/0.55)] focus-visible:-translate-y-1 focus-visible:border-star outline-none"
            >
              <div className="relative aspect-square bg-white p-2.5">
                <img
                  src={p.image || '/assets/logo.webp'}
                  alt={p.name}
                  loading="lazy"
                  className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.04]"
                  onError={(e) => { e.currentTarget.src = '/assets/logo.webp'; }}
                />
                <span className="absolute top-2 left-2 bg-ink text-star gl-lbl text-[8px] px-2 py-1 rounded-md tracking-wider">✦ GIFT PICK</span>
              </div>
              <div className="px-3 pb-3 pt-2.5">
                {p.category && <span className="gl-lbl text-[10px] text-sale">{p.category}</span>}
                <h3 className="font-archivo font-extrabold text-ink text-[15px] leading-snug line-clamp-2 min-h-[2.4em]">{p.name}</h3>
                <p className="text-[13px] text-muted mt-1">From <b className="text-ink text-[15px]">{inr(p.price)}</b></p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

/**
 * The homepage's festive sections, in admin order. Combo Offers always shows
 * (first, if the campaign has no combos section).
 */
const FestiveSections = ({ lead }) => {
  const { active, sections, page, themeKey, can } = useSiteCampaign();
  const [openCombo, setOpenCombo] = useState(null); // the offer whose chooser sheet is open (home Christmas box)
  const cards = useChristmasCards({ onOpen: setOpenCombo }); // the live offers, as the cards of the Christmas box
  const navigate = useNavigate();
  // Christmas draws its own box in the slot of the sale header + combo offers.
  const christmasBox = active && page === 'home' && themeKey === 'christmas' && can('sectionAccents');
  const list = active && page === 'home' ? sections : [];
  // Combo Offers always renders under one key, so it stays mounted when the campaign answer arrives late.
  const comboAt = list.findIndex((x) => x.type === 'combos');
  // The box stands alone: no "Gift Picks" (or any other admin section) under it.
  if (christmasBox) {
    return (
      <>
        <Suspense fallback={<BoxPlaceholder tall={cards.length > 0} />}><ChristmasBox cards={cards} onSanta={() => navigate('/offers')} /></Suspense>
        {openCombo && <Suspense fallback={null}><ComboBuilderSheet combo={openCombo} onClose={() => setOpenCombo(null)} /></Suspense>}
      </>
    );
  }
  const offers = (props) => <ComboOfferSection key="combos" {...props} />;
  const items = list.map((s, i) => (s.type === 'combos'
    ? offers({ title: s.title, subtitle: s.subtitle, lead: i === comboAt ? lead : undefined })
    : <GiftingSection key={s.id} section={s} />));
  if (comboAt < 0) items.unshift(offers({ lead }));
  return <>{items}</>;
};

export default FestiveSections;
