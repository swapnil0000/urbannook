import { Link } from 'react-router-dom';
import { useNewYearSale, NEW_YEAR_BACK_FROM_MS } from '../../../utils/newYearSale';
import './newyear.css';

const pad = (n) => String(n).padStart(2, '0');
const STARS = [['6%', '28%', '0s'], ['19%', '68%', '.6s'], ['34%', '22%', '1.1s'], ['58%', '70%', '.3s'], ['73%', '30%', '1.6s'], ['88%', '62%', '.9s'], ['95%', '25%', '2s']];

/** Slim bar above the header while the New Year sale is on: what it is, the biggest freebie, and the time left. */
const NewYearBar = () => {
  const { live, d, h, m, s } = useNewYearSale();
  if (!live) return null;
  return (
    <Link to="/offers" className="ny-night relative block overflow-hidden text-paper" aria-label="New Year sale: see all offers">
      {STARS.map(([left, top, delay]) => <span key={left} className="ny-star" style={{ left, top, animationDelay: delay }} aria-hidden="true" />)}
      <div className="relative mx-auto flex max-w-[1280px] items-center justify-center gap-x-3 gap-y-0.5 px-3 py-1.5 text-center text-[11px] font-semibold leading-tight sm:text-[12.5px]">
        <span className="ny-gold-text font-archivo text-[12px] font-extrabold uppercase tracking-[0.14em] sm:text-[13.5px]">{Date.now() >= NEW_YEAR_BACK_FROM_MS ? '✦ New Year Sale is BACK ✦' : '✦ New Year Sale is live ✦'}</span>
        <span className="hidden text-paper/80 sm:inline">You asked, we brought it back · Extended till 4 Jan · Free stands with katanas · LED Katana ₹200 off · Kunai ₹100 off</span>
        <span className="inline-flex items-baseline gap-1 rounded-sm border border-star/40 px-1.5 py-px tabular-nums text-paper">
          <span className="text-[9px] font-bold uppercase tracking-wide text-paper/60">ends in</span>
          <b className="text-star">{d > 0 ? `${d}d ` : ''}{pad(h)}:{pad(m)}:{pad(s)}</b>
        </span>
      </div>
    </Link>
  );
};

export default NewYearBar;
