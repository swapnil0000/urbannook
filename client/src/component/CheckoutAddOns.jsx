import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useGetProductByIdQuery } from '../store/api/productsApi';
import { useAddToCartMutation } from '../store/api/userApi';
import { addItem, updateSelection } from '../store/slices/cartSlice';
import { useCartData } from '../hooks/useCartSync';
import { useUI } from '../hooks/useRedux';
import { trackAddToCart, trackViewItemList } from '../utils/analytics';
import { anchorProductId, pickAddOns } from '../utils/checkoutAddOns';

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
const LIST = { listId: 'checkout_addons', listName: 'Checkout add-ons', placement: 'checkout_pay_choice' };

/**
 * "Add to your order" on the how-to-pay screen (before prepaid / Magic / COD is chosen).
 * Plain products at their normal price, taken from the admin's "You may also like" list of the cart's main item;
 * no offer or discount is implied. Adding goes through the same cart calls as the product page, so the totals,
 * shipping and offers re-quote exactly as for any other cart change.
 */
export default function CheckoutAddOns({ cartItems, className = '' }) {
  const dispatch = useDispatch();
  const { showNotification } = useUI();
  const { isAuthenticated } = useSelector((s) => s.auth);
  const [addToCartAPI] = useAddToCartMutation();
  const { refetch: refetchCart } = useCartData();
  const [busyId, setBusyId] = useState(null);
  const seen = useRef(false);

  const anchorId = anchorProductId(cartItems);
  const { data } = useGetProductByIdQuery(anchorId, { skip: !anchorId });
  const addOns = useMemo(() => pickAddOns(data?.data, cartItems), [data?.data, cartItems]);

  // One "seen" event per visit to the screen, with what was on offer.
  useEffect(() => {
    if (seen.current || addOns.length === 0) return;
    seen.current = true;
    trackViewItemList({ ...LIST, items: addOns.map((a) => ({ itemId: a.productId, sku: a.sku, itemName: a.name, itemVariant: a.variant, price: a.price })) });
  }, [addOns]);

  if (addOns.length === 0) return null;

  const add = async (a) => {
    if (busyId) return;
    setBusyId(a.productId);
    try {
      const loggedIn = isAuthenticated || !!localStorage.getItem('authToken');
      const image = a.image || 'https://urbannook.in/assets/logo.webp';
      if (loggedIn) {
        await addToCartAPI({ productId: a.productId, quantity: 1, variant: a.variant, image }).unwrap();
        dispatch(updateSelection({ productId: a.productId, quantity: 1, variant: a.variant }));
        await refetchCart().unwrap();
      } else {
        dispatch(addItem({ id: a.productId, mongoId: a.productId, name: a.name, price: a.price, image, quantity: 1, selectedVariant: a.variant, giftWrapEligible: a.giftWrapEligible, sku: a.sku }));
      }
      trackAddToCart({ itemId: a.productId, sku: a.sku, itemName: a.name, itemVariant: a.variant, price: a.price, quantity: 1, placement: 'checkout_addon' });
    } catch (err) {
      showNotification(err?.data?.message || 'Could not add this. Please try again.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className={`rounded-2xl border border-hair bg-white p-4 ${className}`} aria-label="Add to your order">
      <p className="text-sm font-bold text-ink">Add to your order</p>
      <p className="text-[11px] text-muted">Ships together with your order, no extra delivery charge.</p>
      <ul className="mt-3 divide-y divide-hair">
        {addOns.map((a) => (
          <li key={a.productId} className="flex items-center gap-3 py-2.5">
            {a.image && <img src={a.image} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg border border-hair object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">{a.name}</p>
              <p className="truncate text-[11px] text-muted">{a.variant && a.variant !== 'Standard Variant' ? `${a.variant} · ` : ''}{inr(a.price)}</p>
            </div>
            <button
              type="button"
              onClick={() => add(a)}
              disabled={!!busyId}
              className="h-9 shrink-0 rounded-full border border-ink px-4 text-xs font-bold text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-40"
            >
              {busyId === a.productId ? 'Adding…' : `Add ${inr(a.price)}`}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
