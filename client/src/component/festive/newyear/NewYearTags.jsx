import { Link } from 'react-router-dom';
import { useNewYearLive, useNewYearSale } from '../../../utils/newYearSale';
import './newyear.css';

const pad = (n) => String(n).padStart(2, '0');

/** Small gold ribbon on a product card's picture while the New Year sale is on. Does not tick (cheap on long lists). */
export const NewYearRibbon = ({ className = '' }) => {
  const live = useNewYearLive();
  if (!live) return null;
  return (
    <span className={`pointer-events-none absolute left-0 top-2 z-10 bg-star px-2 py-[3px] font-archivo text-[9.5px] font-extrabold uppercase leading-none tracking-wider text-ink shadow-sm ${className}`}>
      ✦ New Year Sale
    </span>
  );
};

/** Strip at the top of the product page's info panel: the sale, the headline freebie, the time left. */
export const NewYearPdpStrip = ({ className = '' }) => {
  const { live, d, h, m, s } = useNewYearSale();
  if (!live) return null;
  return (
    <Link to="/offers" className={`ny-night relative mb-3 flex items-center justify-between gap-3 overflow-hidden rounded-md border border-star/30 px-3 py-2 text-paper ${className}`} aria-label="New Year sale: see all offers">
      <span className="ny-star" style={{ left: '38%', top: '24%' }} aria-hidden="true" />
      <span className="ny-star" style={{ left: '71%', top: '66%', animationDelay: '.9s' }} aria-hidden="true" />
      <span className="relative min-w-0">
        <span className="ny-gold-text block font-archivo text-[12px] font-extrabold uppercase tracking-[0.14em]">✦ New Year Sale</span>
        <span className="block truncate text-[11.5px] text-paper/80">Free poster set on ₹999+ · Free stands with katanas</span>
      </span>
      <span className="relative shrink-0 text-right leading-tight">
        <span className="block text-[9px] font-bold uppercase tracking-wide text-paper/60">ends in</span>
        <b className="block text-[12.5px] tabular-nums text-star">{d > 0 ? `${d}d ` : ''}{pad(h)}:{pad(m)}:{pad(s)}</b>
      </span>
    </Link>
  );
};
