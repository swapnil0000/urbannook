import { useSiteCampaign } from '../../hooks/useSiteCampaign';
import { useChristmasOffers } from './christmas/useChristmasOffers';
import './christmas/christmasPdp.css';

/**
 * "● DIWALI SALE" tag for product cards and the PDP price row — only while a
 * campaign is live on this page (admin's section-accents switch), so it
 * disappears by itself when the sale ends.
 */
const SaleTag = ({ className = '' }) => {
  const { active, can, copy } = useSiteCampaign();
  // A theme with no sale name of its own shows no tag.
  const label = copy.saleTitle;
  if (!active || !can('sectionAccents') || !label) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 border border-brand/35 bg-brand/10 rounded-full px-3.5 py-1.5 shadow-sm text-brand ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-brand motion-safe:animate-pulse" aria-hidden="true" />
      <span className="font-archivo text-[14px] font-extrabold leading-none tracking-wide md:text-[15px]">{label}</span>
    </span>
  );
};

/**
 * The tag on the product page's price row. Other themes: under the price, as before. Christmas: a small pill on the
 * right of the price row (`side="right"`), nothing under the price (`side="under"`).
 */
export const PdpSaleTag = ({ side }) => {
  const christmas = useChristmasOffers();
  if (side === 'right') return christmas ? <SaleTag className="xm-sale-pill ml-auto shrink-0 self-center" /> : null;
  return christmas ? null : <SaleTag />;
};

export default SaleTag;
