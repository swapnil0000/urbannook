import { useNewYearLive } from '../../../utils/newYearSale';
import './newyear.css';

/**
 * A tiny gold corner tag ("✦ NEW YEAR") on a product card's picture while the sale is on. Flush with the picture's
 * top-left corner and only ~14px tall, so it hides almost nothing of the product. Does not tick (cheap on long lists).
 */
export const NewYearRibbon = ({ className = '' }) => {
  const live = useNewYearLive();
  if (!live) return null;
  return (
    <span
      className={`pointer-events-none absolute left-0 top-0 z-10 rounded-br-md bg-star px-1.5 py-[2.5px] font-archivo text-[8px] font-extrabold uppercase leading-none tracking-[0.12em] text-ink shadow-sm ${className}`}
      title="New Year Sale"
    >
      ✦ New Year
    </span>
  );
};
