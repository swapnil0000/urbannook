import { useEffect, useState, lazy, Suspense } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  useUpdateCartMutation,
  useGetFreeShippingOfferQuery,
  useGetGiftWrapOfferQuery,
  useGetCouponOffersQuery,
  useGetHomeComboOffersQuery,
} from '../../store/api/userApi';
import { updateQuantity, removeItem } from '../../store/slices/cartSlice';
import { resolveVariantTitle } from '../../utils/variantTitle';
import { trackViewCart, trackRemoveFromCart, track } from '../../utils/analytics';
import FreeShippingStrip from '../FreeShippingStrip';
import OfferProgress from '../festive/OfferProgress';
import { useRetireGiftWrap } from '../../hooks/useRetireGiftWrap';
import ShipsWithinNote from '../ShipsWithinNote';
import PromotionBannerList from '../promotions/PromotionBannerList';
import { groupCartByOffer } from '../../utils/cartOfferGroups';
import { offerName } from '../../utils/offerName';
import { useGetProductsQuery } from '../../store/api/productsApi';
import { requestCheckout } from '../../utils/checkoutIntent';
import { cartLineProductId } from '../../utils/couponFit';
import GiftClaimList from '../promotions/GiftClaimList';
import { CartFall, ChristmasOfferBox, ChristmasOfferStack } from '../festive/christmas/ChristmasOffers';
import { useChristmasOffers } from '../festive/christmas/useChristmasOffers';
import '../festive/christmas/christmasPdp.css';
import ManualOfferList from '../promotions/ManualOfferList';
import { CartGiftProgress } from '../offers/CartValueGift';
import { useCartPromotions } from '../../hooks/useCartPromotions';
// The old combo-banner/cart-rule discount preview (FreeShippingBanner,
// useEvaluateCartRulesQuery, useGetAllFreeShippingBannersQuery) was removed
// entirely 2026-10-09. Replaced 2026-10 by the Promotion V2 Display API -
// PromotionBannerList (applied/qualifying offers) + the global
// PromotionUnlockSheet (add-more-to-unlock, mounted at app root).

const OptimizedImage = lazy(() => import('../OptimizedImage'));

// The offers that apply to this cart, as ONE summary under the items (instead of a boxed group per offer,
// which made the cart very long): how many offers are on and how much they save, with the list one tap away.
const AppliedOffersSummary = ({ groups, getTitle, className = '' }) => {
  const [open, setOpen] = useState(true);
  const total = groups.reduce((sum, g) => sum + (Number(g.savings) || 0), 0);
  return (
    <section className={`overflow-hidden rounded-xl border border-ink/15 bg-white shadow-sm ${className}`} aria-label="Offers applied">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 bg-ink px-3 py-2 text-left text-paper"
      >
        <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand text-[9px] font-bold text-white" aria-hidden="true">✓</span>
        <p className="min-w-0 flex-1 text-[12.5px] leading-snug">
          <span className="font-extrabold">{groups.length} {groups.length === 1 ? 'offer' : 'offers'} applied</span>
          {total > 0 && <span className="font-semibold text-paper/70"> · You saved ₹{total.toLocaleString('en-IN')}</span>}
        </p>
        <i className={`fa-solid fa-chevron-down shrink-0 text-[10px] text-paper/70 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <ul className="divide-y divide-hair px-3">
          {groups.map(({ promo, savings }) => (
            <li key={promo.id} className="flex items-start justify-between gap-3 py-2 text-[12.5px] leading-snug">
              <span className="min-w-0 flex-1 font-semibold text-ink">{getTitle(promo)}</span>
              {savings > 0 && <span className="shrink-0 font-bold tabular-nums text-save">-₹{savings.toLocaleString('en-IN')}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

const CartDrawer = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const christmasOffers = useChristmasOffers(); // Christmas: applied offers are drawn as the red Christmas offers box
  const dispatch = useDispatch();
  const [mounted, setMounted] = useState(false);
  // `shown` flips one frame AFTER mount, so the panel first paints off-screen
  // and then slides in. Driving the classes from isOpen directly mounted it
  // already at translate-x-0, so it popped in with no transition.
  const [shown, setShown] = useState(false);
  // Public coupons (same cached list as the sale bar / offers page) - drives the coupon badge.
  const { data: couponOffersRes } = useGetCouponOffersQuery('guest');
  const { data: homeCombosRes } = useGetHomeComboOffersQuery();
  const { data: cartProdRes } = useGetProductsQuery({ page: 1, limit: 24 });
  const cartNames = new Map((cartProdRes?.data?.listofPublishedProducts || cartProdRes?.data?.products || []).map((x) => [String(x.productId), x.productName]));

  const { items: cartItems, totalAmount, giftWrap: giftWrapSelected } = useSelector((state) => state.cart);
  // A product-specific coupon only counts when that product is in the cart.
  const cartProductIds = new Set((cartItems || []).map(cartLineProductId));
  const hasLiveCoupons = (couponOffersRes?.data || []).some((o) => !o.eligibleProductIds?.length || o.eligibleProductIds.some((id) => cartProductIds.has(String(id))));
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { data: giftWrapOfferRes } = useGetGiftWrapOfferQuery();
  useRetireGiftWrap(); // gift wrap is no longer offered: take an old pick off this cart

  // Replays the ticket's one-time shimmer sweep each time the drawer opens
  // (not on every re-render while it's already open) by remounting the
  // shimmer div via `key`.
  const [shimmerKey, setShimmerKey] = useState(0);
  useEffect(() => {
    if (isOpen) setShimmerKey((k) => k + 1);
  }, [isOpen]);

  const [updateCart] = useUpdateCartMutation();

  // Free-shipping eligibility for the "Shipping" line below - threshold-only
  // for now (see file-header note on the removed discount/banner preview).
  const { data: offerRes } = useGetFreeShippingOfferQuery();

  // Promotion V2 - applied/qualifying offers shown as banners below; shares
  // its subscription with the app-root PromotionUnlockSheet (same
  // placement="cart" args), so opening the drawer never fires a second
  // promotion evaluation.
  const { promotions: cartPromotions, pricing: promotionPricing } = useCartPromotions('cart');

  // Map a cart line item → analytics item shape
  const toTrackItem = (item) => ({
    itemId: item.productId || item.id || item.mongoId,
    sku: item.sku,
    itemName: item.name,
    itemVariant: item.selectedVariant,
    price: Number(item.price) || 0,
    quantity: typeof item.quantity === 'object' ? Number(item.quantity?.quantity || 0) : Number(item.quantity || 0),
  });

  // Handle animation mounting
  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      document.body.style.overflow = 'hidden';
      let raf2;
      const raf1 = requestAnimationFrame(() => { raf2 = requestAnimationFrame(() => setShown(true)); });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
        document.body.style.overflow = '';
      };
    }
    else {
      setShown(false);
      const timer = setTimeout(() => setMounted(false), 350);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Fire view_cart when the drawer opens with items in it
  useEffect(() => {
    if (isOpen && cartItems.length > 0) {
      trackViewCart({ value: Number(totalAmount) || 0, items: cartItems.map(toTrackItem) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleQuantityChange = async (productId, selectedVariant, newQuantity, mongoId, currentQty, image) => {
    const effectiveVariant = selectedVariant || 'N/A';
    if (newQuantity <= 0) {
      handleRemoveItem(productId, effectiveVariant, mongoId);
      return;
    }

    track('quantity_changed', {
      item_id: productId,
      old_quantity: currentQty,
      new_quantity: newQuantity,
      placement: 'cart_drawer',
    });

    const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('authToken'); // no localStorage during SSR
    const isLoggedIn = isAuthenticated || hasToken;

    if (isLoggedIn) {
      try {
        const action = newQuantity > currentQty ? 'add' : 'sub';
        await updateCart({ productId: mongoId || productId, quantity: 1, action, variant: effectiveVariant, image }).unwrap();
      } catch (error) {
        console.error('Failed to update cart:', error);
      }
    } else {
      dispatch(updateQuantity({ id: productId, quantity: newQuantity, selectedVariant: effectiveVariant }));
    }
  };

  const handleRemoveItem = async (productId, selectedVariant, mongoId) => {
    const effectiveVariant = selectedVariant || 'N/A';

    const removed = cartItems.find(
      (i) => (i.mongoId || i.productId || i.id) === (mongoId || productId) &&
             (i.selectedVariant || 'N/A') === effectiveVariant
    );
    if (removed) trackRemoveFromCart(toTrackItem(removed));

    const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('authToken'); // no localStorage during SSR
    const isLoggedIn = isAuthenticated || hasToken;

    if (isLoggedIn) {
      try {
        await updateCart({ productId: mongoId || productId, quantity: 1, action: 'remove', variant: effectiveVariant }).unwrap();
      } catch (error) {
        console.error('Failed to remove item:', error);
      }
    } else {
      dispatch(removeItem({ id: productId, selectedVariant: effectiveVariant }));
    }
  };

  const handleCheckout = () => {
    // the drawer closes as the move happens (after Santa's flight on a Christmas campaign)
    requestCheckout(navigate, onClose);
  };

  if (!mounted && !isOpen) return null;

  // offers the shopper can still take: other live offers, apply-yourself offers, free gifts to claim
  const giftBlocks = (
    <>
      {/* Other active Promotion V2 offers - renders nothing when none apply */}
      <CartGiftProgress promotions={cartPromotions} className="mb-3" />
      {/* offers the shopper applies themselves (e.g. ₹100 off): Apply / Remove */}
      <ManualOfferList promotions={cartPromotions} className="mb-3" />
      {/* free gifts: claim card, then a FREE GIFT line once claimed - never added automatically */}
      <GiftClaimList className="mb-3" />
    </>
  );

  // Promotion V2 returns a server-calculated product discount preview. Gift
  // wrap still adds the Admin-configured amount charged at checkout.
  const giftWrapOffer = giftWrapOfferRes?.data;
  // Qty auto-scales with total ELIGIBLE UNITS in the cart - 2x the same
  // eligible product is 2 gift wraps, not 1 - same rule the server applies
  // at checkout.
  const giftWrapIds = giftWrapOffer?.eligibleProductIds;
  const giftWrapEligibleCount = cartItems.reduce((sum, i) => {
    if (!i.giftWrapEligible && !giftWrapIds?.includes(String(i.mongoId || i.id))) return sum;
    const qty = typeof i.quantity === 'object' ? Number(i.quantity?.quantity || 0) : Number(i.quantity || 0);
    return sum + qty;
  }, 0);
  const giftWrapAmount =
    giftWrapSelected && giftWrapOffer?.isActive
      ? (Number(giftWrapOffer.price) || 0) * giftWrapEligibleCount
      : 0;

  const promotionSavings = Number(promotionPricing?.savings) || 0;
  const subtotal = (promotionPricing?.discountedSubtotal ?? totalAmount) + giftWrapAmount;

  // Free shipping is a single admin-configured field - cart subtotal vs a ₹
  // threshold, nothing product-specific - so a plain comparison is the
  // correct (and only) eligibility check.
  const offerConfig = offerRes?.data;
  const isFreeShippingEligible =
    !!offerConfig?.isActive && (offerConfig?.thresholdAmount || 0) > 0 && subtotal >= offerConfig.thresholdAmount;

  // One cart line (used inside offer groups and in the plain list).
  const renderItem = (item) => {
                  const itemQty = typeof item.quantity === 'object' ? Number(item.quantity?.quantity || 0) : Number(item.quantity || 0);
                  const itemId = item.mongoId || item.productId || item.id;
                  const variant = item.selectedVariant && item.selectedVariant !== 'N/A' ? item.selectedVariant : null;
                  const displayName = resolveVariantTitle(item.name, item.variantTitleTemplate, item.selectedVariant);
                  const rawPrice = Number(item.price) || 0;
                  const rawLineTotal = rawPrice * itemQty;
                  const priceLine = promotionPricing?.lines?.find((line) =>
                    line.productId === String(itemId) &&
                    (line.selectedVariant || 'N/A') === (item.selectedVariant || 'N/A'));

                  if (christmasOffers) {
                    // Christmas: one tight row - picture, the variant's own name, then quantity on the left and the price on the right, on one line
                    const shownName = variant || displayName;
                    const lineTotal = priceLine?.lineTotal ?? rawLineTotal;
                    return (
                      <div key={`${itemId}-${item.selectedVariant || 'N/A'}`} className="xm-cart-row flex items-center gap-2.5 py-2 first:pt-0">
                        <button
                          onClick={() => { onClose(); navigate(`/product/${item.productId || itemId}`); }}
                          className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-hair bg-surface"
                          aria-label={`View ${shownName}`}
                        >
                          <Suspense fallback={<div className="h-full w-full animate-pulse bg-hair" />}>
                            <OptimizedImage src={item.image || '/placeholder.jpg'} alt={shownName} className="h-full w-full object-cover" loading="lazy" />
                          </Suspense>
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4
                              className="line-clamp-1 cursor-pointer text-[13px] font-bold leading-snug transition-colors hover:text-brand"
                              onClick={() => { onClose(); navigate(`/product/${item.productId || itemId}`); }}
                            >
                              {shownName}
                            </h4>
                            <button
                              onClick={() => handleRemoveItem(itemId, item.selectedVariant, item.mongoId)}
                              aria-label="Remove item"
                              className="-mr-1 -mt-0.5 shrink-0 p-1 text-faint transition-colors hover:text-brand"
                              title="Remove"
                            >
                              <i className="fa-regular fa-trash-can text-xs" />
                            </button>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <div className="flex h-6 items-center rounded-full border border-hair">
                              <button
                                onClick={() => handleQuantityChange(itemId, item.selectedVariant, Math.max(0, itemQty - 1), item.mongoId, itemQty, item.image)}
                                className="grid h-full w-6 place-items-center text-muted transition-colors hover:text-brand"
                                aria-label="Decrease quantity"
                              >
                                <i className="fa-solid fa-minus text-[9px]" />
                              </button>
                              <span className="min-w-[18px] text-center text-xs font-bold tabular-nums">{itemQty}</span>
                              <button
                                onClick={() => handleQuantityChange(itemId, item.selectedVariant, itemQty + 1, item.mongoId, itemQty, item.image)}
                                className="grid h-full w-6 place-items-center text-muted transition-colors hover:text-brand"
                                aria-label="Increase quantity"
                              >
                                <i className="fa-solid fa-plus text-[9px]" />
                              </button>
                            </div>
                            <p className="flex items-baseline gap-1.5 text-right">
                              {priceLine?.savings > 0 && <s className="text-[11px] font-semibold text-muted">₹{priceLine.originalLineTotal.toLocaleString('en-IN')}</s>}
                              <b className={`text-sm font-extrabold ${priceLine?.savings > 0 ? 'text-brand' : ''}`}>₹{lineTotal.toLocaleString('en-IN')}</b>
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={`${itemId}-${item.selectedVariant || 'N/A'}`} className="flex gap-3 py-3 first:pt-0">

                      {/* Image */}
                      <button
                        onClick={() => { onClose(); navigate(`/product/${item.productId || itemId}`); }}
                        className="w-16 h-16 rounded-lg overflow-hidden border border-hair bg-surface shrink-0"
                        aria-label={`View ${displayName}`}
                      >
                        <Suspense fallback={<div className="w-full h-full bg-hair animate-pulse" />}>
                          <OptimizedImage
                            src={item.image || '/placeholder.jpg'}
                            alt={displayName}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </Suspense>
                      </button>

                      {/* Details */}
                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold leading-snug line-clamp-2 pr-1 hover:text-brand transition-colors cursor-pointer"
                            onClick={() => { onClose(); navigate(`/product/${item.productId || itemId}`); }}>
                            {displayName}
                          </h4>
                          <button
                            onClick={() => handleRemoveItem(itemId, item.selectedVariant, item.mongoId)}
                            aria-label="Remove item"
                            className="shrink-0 -mt-0.5 -mr-1 p-1 text-faint hover:text-brand transition-colors"
                            title="Remove"
                          >
                            <i className="fa-regular fa-trash-can text-xs" />
                          </button>
                        </div>

                        {(() => {
                          const parts = [item.category, variant].filter(Boolean);
                          return parts.length ? (
                            <p className="text-[10px] text-muted mt-0.5 font-semibold uppercase tracking-wide truncate">{parts.join(' | ')}</p>
                          ) : null;
                        })()}

                        <div className="mt-auto pt-1.5 flex items-center justify-between">
                          {/* Quantity */}
                          <div className="flex items-center border border-hair rounded-full h-7">
                            <button
                              onClick={() => handleQuantityChange(itemId, item.selectedVariant, Math.max(0, itemQty - 1), item.mongoId, itemQty, item.image)}
                              className="w-7 h-full grid place-items-center text-muted hover:text-brand transition-colors"
                              aria-label="Decrease quantity"
                            >
                              <i className="fa-solid fa-minus text-[10px]" />
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-bold tabular-nums">{itemQty}</span>
                            <button
                              onClick={() => handleQuantityChange(itemId, item.selectedVariant, itemQty + 1, item.mongoId, itemQty, item.image)}
                              className="w-7 h-full grid place-items-center text-muted hover:text-brand transition-colors"
                              aria-label="Increase quantity"
                            >
                              <i className="fa-solid fa-plus text-[10px]" />
                            </button>
                          </div>

                          <div className="text-right">
                            {priceLine?.savings > 0 && <p className="text-[11px] text-muted line-through">₹{priceLine.originalLineTotal.toLocaleString('en-IN')}</p>}
                            <p className={`text-sm font-extrabold ${priceLine?.savings > 0 ? 'text-brand' : ''}`}>
                              ₹{(priceLine?.lineTotal ?? rawLineTotal).toLocaleString('en-IN')}
                            </p>
                            {priceLine?.savings > 0 && <p className="text-[10px] font-bold text-save">Save ₹{priceLine.savings.toLocaleString('en-IN')}</p>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
  };

  // Standard offer names (utils/offerName) - matched to the home combo by id.
  const offerTitle = (promo) => {
    const c = (homeCombosRes?.data?.combos || []).find((x) => x.id === promo.id);
    return c ? offerName(c, cartNames) : promo.title;
  };
  const offerGroups = groupCartByOffer(cartItems, cartPromotions, promotionPricing);

  // Every line of the cart in one plain list: the items that unlocked an offer, what they unlocked, then the rest.
  const flatItems = (() => {
    const seen = new Set();
    const out = [];
    const add = (it) => {
      const k = `${it.mongoId || it.productId || it.id}-${it.selectedVariant || 'N/A'}`;
      if (!seen.has(k)) { seen.add(k); out.push(it); }
    };
    offerGroups.groups.forEach((g) => { g.triggers.forEach(add); g.rewards.forEach(add); });
    offerGroups.rest.forEach(add);
    return out;
  })();
  // Applied offers now live in their groups above; the banner list keeps the
  // ones still in progress ("add 1 more…"), so nothing is shown twice.
  const pendingPromotions = cartPromotions.filter((pr) => !offerGroups.groups.some((g) => g.promo.id === pr.id));
  // Christmas: ONE main box (the scene once) holding every applied offer and every offer still to finish
  const hasPendingBox = pendingPromotions.some((p) => p.rewardTargetPending && p.qualifying && p.recommendedProducts?.length > 0);
  const christmasStack = christmasOffers && (offerGroups.groups.length > 0 || hasPendingBox) ? (
    <ChristmasOfferStack>
      {offerGroups.groups.map(({ promo, savings, triggers, rewards }) => (
        <ChristmasOfferBox key={promo.id} label={`Offer applied · ${offerTitle(promo)}`}>
          {savings > 0 && (
            <p className="xmo-saved">
              You saved ₹{savings.toLocaleString('en-IN')} with this offer
              {promo.prepaidOnly && <span> · on online payment</span>}
            </p>
          )}
          {/* the items that unlocked the offer, then what it gives - no sub-headings: the rows speak for themselves */}
          <div className="divide-y divide-hair">{[...triggers, ...rewards].map(renderItem)}</div>
        </ChristmasOfferBox>
      ))}
      <PromotionBannerList promotions={pendingPromotions} pricing={promotionPricing} className="!contents" />
    </ChristmasOfferStack>
  ) : null;

  return (
    <div className="fixed inset-0 z-[9999] flex justify-end font-inter text-ink">

      <style>{`
        .un-cart-ticket-shimmer {
          animation: ppc-shimmer 1.1s ease-out 1 forwards;
        }
        @keyframes un-coupon-star-float {
          0% { transform: translateY(3px) scale(0.4) rotate(0deg); opacity: 0; }
          25% { opacity: 1; }
          100% { transform: translateY(-14px) scale(1) rotate(30deg); opacity: 0; }
        }
        .un-coupon-star {
          position: absolute;
          pointer-events: none;
          animation: un-coupon-star-float 2.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .un-cart-ticket-shimmer { animation: none; opacity: 0; }
          .un-coupon-star { animation: none; opacity: 0; }
        }
      `}</style>

      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-ink/50 backdrop-blur-sm transition-opacity duration-300 motion-reduce:transition-none ${shown ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div
        className={`relative w-full max-w-[430px] bg-paper h-full shadow-2xl flex flex-col transform transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none will-change-transform ${
          shown ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Christmas campaign only: snow and gold stars drifting down over the drawer */}
        <CartFall />

        {/* --- HEADER --- */}
        <div className="px-5 py-3 border-b border-hair flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-xl font-extrabold tracking-tight">Your Cart</h2>
            <span className="gl-lbl text-brand text-[11px]">{cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-full border border-hair grid place-items-center text-muted hover:border-ink hover:text-ink transition-colors"
          >
            <i className="fa-solid fa-xmark text-sm" />
          </button>
        </div>

        {/* --- SCROLLABLE CONTENT --- */}
        <div className="un-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4">

          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-5">
              <div className="w-20 h-20 rounded-full bg-brand/10 grid place-items-center">
                <i className="fa-solid fa-bag-shopping text-2xl text-brand" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold mb-1">Your cart is empty</h3>
                <p className="text-sm text-muted max-w-[240px] mx-auto leading-relaxed">Add a piece you love - it'll show up here.</p>
              </div>
              <button
                onClick={() => { onClose(); navigate('/products'); }}
                className="gl-press bg-brand text-white text-sm font-bold px-7 py-3 rounded-xl hover:bg-brandHi transition-colors"
              >
                Start shopping
              </button>
            </div>
          ) : (
            <>
              {/* Free-shipping threshold nudge - hidden unless admin's promotion is on */}
              <OfferProgress location="cart" className="mb-3" fallback={<FreeShippingStrip cartTotal={subtotal} variant="compact" className="mb-3" />} />
              {!christmasOffers && giftBlocks}
              <div className="divide-y divide-hair">
                {/* Offers grouped with what unlocked them: "because you added → you get" */}
                {christmasOffers && christmasStack && offerGroups.groups.length > 0 && <div className="pb-3">{christmasStack}</div>}
                {christmasOffers ? (
                  <>
                    {offerGroups.groups.length > 0 && offerGroups.rest.length > 0 && <p className="pt-1 text-[10px] font-semibold uppercase tracking-wide text-muted">Also in your cart</p>}
                    {offerGroups.rest.map(renderItem)}
                  </>
                ) : flatItems.map(renderItem)}
              </div>
              {!christmasOffers && offerGroups.groups.length > 0 && <AppliedOffersSummary groups={offerGroups.groups} getTitle={offerTitle} className="mt-3" />}
              {/* offers still to finish ("pick a pen stand for ₹150") come AFTER the cart's own items:
                  above them, a 4-option picker pushed the lamp the shopper just added off the screen */}
              {christmasOffers
                ? (christmasStack && offerGroups.groups.length === 0 && <div className="mt-3">{christmasStack}</div>)
                : <PromotionBannerList promotions={pendingPromotions} pricing={promotionPricing} className="mt-3" />}
              {/* Christmas: the gift and offer options sit under the items, not above them */}
              {christmasOffers && <div className="mt-3">{giftBlocks}</div>}
            </>
          )}
        </div>

        {/* --- FOOTER (CHECKOUT) --- */}
        {cartItems?.length > 0 && (
          <div className="px-4 pt-2.5 pb-3 sm:px-5 sm:pt-3 sm:pb-4 border-t border-hair shrink-0 shadow-[0_-8px_20px_-14px_rgba(0,0,0,0.25)]">
            {!christmasOffers && <ShipsWithinNote className="mb-2 sm:mb-3" />}

            {/* Subtotal / shipping / total folded into one block: the total
                is what matters, the breakdown sits on one line under it. */}
            {/* Total, its amount right under it, then the breakdown */}
            <div className="mb-3 sm:mb-4">
              {christmasOffers ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">Total</p>
                    <div className="flex min-w-0 items-center gap-2.5">
                      {promotionSavings > 0 && <span className="whitespace-nowrap rounded-full bg-save/10 px-2.5 py-1 text-[12px] font-extrabold text-save">You save ₹{promotionSavings.toLocaleString('en-IN')}</span>}
                      <span className="text-2xl font-extrabold tabular-nums text-ink">₹{(Number(subtotal) || 0).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-muted">Total</p>
                  <div className="mt-0.5 flex items-baseline justify-between gap-3">
                    <span className="text-2xl font-extrabold tabular-nums text-ink">₹{(Number(subtotal) || 0).toLocaleString('en-IN')}</span>
                    {promotionSavings > 0 && <span className="rounded-full bg-save/10 px-2.5 py-1 text-[12px] font-extrabold text-save">You save ₹{promotionSavings.toLocaleString('en-IN')}</span>}
                  </div>
                </>
              )}
              <div className="mt-1.5 space-y-0.5 text-[12px] text-muted">
                <p className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">₹{(Number(subtotal) || 0).toLocaleString('en-IN')}</span></p>
                {promotionSavings > 0 && <p className="flex justify-between"><span>Original price</span><span className="tabular-nums line-through">₹{((promotionPricing?.subtotal ?? totalAmount) + giftWrapAmount).toLocaleString('en-IN')}</span></p>}
                <p className="flex justify-between"><span>Shipping</span>{isFreeShippingEligible ? <span className="font-bold text-save">Free</span> : <span>Calculated at checkout</span>}</p>
              </div>
            </div>

            {/* "Avail Coupons at Checkout" badge on the button's shoulder -
                only while at least one public coupon is live (same rule as
                checkout's coupon entry: no coupon, no promise of one). */}
            <div className="relative">
              {hasLiveCoupons && <div className={`absolute left-4 -top-3 z-10 overflow-visible rounded-lg px-3 py-1.5 border ${christmasOffers ? 'xm-coupon-badge' : 'bg-gradient-to-br from-[#e6322a] via-[#d30505] to-[#7a0000] border-[#ffffff33]'}`} style={christmasOffers ? undefined : { boxShadow: '0 4px 12px rgba(211,5,5,0.45), 0 1px 3px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.35)' }}>
                <span className="un-coupon-star" style={{ top: '-9px', right: '10px', fontSize: '10px', color: '#ffd23f' }} aria-hidden="true">
                  <i className="fa-solid fa-star" />
                </span>
                <span className="un-coupon-star" style={{ top: '-4px', right: '-2px', fontSize: '9px', color: '#ff9ecb', animationDelay: '0.8s' }} aria-hidden="true">
                  <i className="fa-solid fa-star" />
                </span>
                <span className="un-coupon-star" style={{ top: '-10px', right: '-6px', fontSize: '10px', color: '#ffd23f', animationDelay: '1.5s' }} aria-hidden="true">
                  <i className="fa-solid fa-star" />
                </span>
                <div className="relative z-[1] overflow-hidden rounded-lg">
                  <span className="relative z-[1] flex items-center">
                    <span className={`text-[8px] font-bold uppercase tracking-wide whitespace-nowrap ${christmasOffers ? 'text-[#5b1c24]' : 'text-white'}`}>
                      Avail Coupons at Checkout
                    </span>
                  </span>
                  <span
                    key={shimmerKey}
                    className="un-cart-ticket-shimmer pointer-events-none absolute inset-0 z-0"
                    style={{ background: 'linear-gradient(100deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.7) 50%, rgba(255,255,255,0) 70%)' }}
                  />
                </div>
              </div>}
              <button
                onClick={handleCheckout}
                data-checkout-btn=""
                className={`gl-press relative z-0 w-full h-12 text-white rounded-xl font-bold uppercase tracking-[0.15em] text-[10px] transition-colors flex items-center justify-center gap-2 px-6 ${christmasOffers ? 'xm-checkout-btn' : 'bg-ink hover:bg-brandHi'}`}
              >
                  <span>Proceed to Checkout</span>
                  <i className={`fa-solid ${christmasOffers ? 'fa-gift' : 'fa-arrow-right-long'}`}></i>
              </button>
            </div>
            {/* Trust line - secure checkout + partial COD on one row */}
            <div className="mt-2.5 flex flex-wrap justify-center items-center gap-x-3 gap-y-1 text-[10px] text-muted font-semibold">
              <span className="flex items-center gap-1 uppercase tracking-wider text-faint font-bold">
                <i className="fa-solid fa-lock" /> Secure Checkout
              </span>
              <span className="text-faint">·</span>
              <span className="flex items-center gap-1">
                <i className="fa-solid fa-hand-holding-dollar text-brand" />
                <span className="sm:hidden">Partial COD available</span>
                <span className="hidden sm:inline">Partial COD - small advance, rest at your door</span>
              </span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CartDrawer;
