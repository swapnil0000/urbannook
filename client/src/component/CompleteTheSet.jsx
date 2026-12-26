import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addItem } from '../store/slices/cartSlice';
import { useAddToCartMutation } from '../store/api/userApi';
import { trackAddToCart } from '../utils/analytics';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/**
 * "Complete the set": matching items (utils/setCompanions) the shopper adds in one tap, at their
 * normal price. Renders nothing without companions.
 *
 * `beforeAdd` (product page, main item not in the cart yet) adds the main item first; it returns
 * false when that failed, and then the companion is not added either.
 */
const CompleteTheSet = ({ companions = [], heading, addLabel = 'Add', beforeAdd, onAdded, onNavigate, disabled = false, placement, className = '' }) => {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((s) => s.auth);
  const [addToCartAPI] = useAddToCartMutation();
  const busyRef = useRef(false); // blocks a second tap before React re-renders
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  if (!companions.length) return null;

  const add = async (card) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(card.productId);
    setError('');
    try {
      if (beforeAdd && !(await beforeAdd())) return;
      if (isAuthenticated || localStorage.getItem('authToken')) {
        await addToCartAPI({ productId: card.productId, quantity: 1, variant: card.variantName || undefined, image: card.image }).unwrap();
      } else {
        dispatch(addItem({
          id: card.productId, mongoId: card.productId, name: card.productName, price: card.price,
          image: card.image, quantity: 1, selectedVariant: card.variantName || 'N/A', sku: card.sku,
        }));
      }
      trackAddToCart({ itemId: card.productId, sku: card.sku, itemName: card.productName, itemVariant: card.variantName, price: card.price, quantity: 1, placement });
      onAdded?.();
    } catch (err) {
      setError(err?.data?.message || 'Could not add. Please try again.');
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  };

  return (
    <section aria-label={heading || 'Complete the set'} className={`border border-hair bg-white px-4 py-3 text-ink ${className}`}>
      <p className="gl-lbl">{heading || 'Complete the set'}</p>
      {companions.map((card) => {
        const name = card.variantName || card.productName;
        return (
          <div key={card.productId} className="mt-2.5 flex min-w-0 items-center gap-3">
            <Link
              to={`/product/${card.productId}${card.sku ? `/${encodeURIComponent(card.sku)}` : ''}`}
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <img src={card.image} alt="" width="48" height="48" loading="lazy" className="h-12 w-12 shrink-0 bg-surface object-cover" />
              <span className="min-w-0">
                <span className="line-clamp-2 text-[13.5px] font-bold leading-snug">{name}</span>
                <span className="mt-0.5 block text-[13px] font-extrabold tabular-nums">{inr(card.price)}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => add(card)}
              disabled={disabled || busyId !== null}
              aria-busy={busyId === card.productId}
              aria-label={`${addLabel}: ${name}, ${inr(card.price)}`}
              className="gl-press min-h-11 touch-manipulation shrink-0 rounded-xl border border-ink px-4 leading-tight max-[359px]:max-w-[5.75rem] max-[359px]:px-2 text-sm font-bold text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
            >
              {busyId === card.productId ? 'Adding…' : addLabel}
            </button>
          </div>
        );
      })}
      {error && <p className="mt-2 text-xs font-semibold text-brand" role="alert">{error}</p>}
    </section>
  );
};

export default CompleteTheSet;
