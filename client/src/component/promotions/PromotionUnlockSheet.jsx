import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useChristmasEffects } from "../festive/christmas/xmasEffects";
import { addItem, claimGift } from "../../store/slices/cartSlice";
import { useAddToCartMutation } from "../../store/api/userApi";
import { useCartPromotions } from "../../hooks/useCartPromotions";
import { track, trackAddToCart, trackViewPromotion, trackSelectPromotion } from "../../utils/analytics";
import { useSiteCampaign } from "../../hooks/useSiteCampaign";
import { Garland } from "../festive/FestiveLights";
import GiftClaimList from "./GiftClaimList";
import { nounOf } from "../../utils/offerName";
import { openCartToReview } from "../../utils/checkoutIntent";
import { useGetProductsQuery } from "../../store/api/productsApi";
import { useGetCouponOffersQuery } from "../../store/api/userApi";
import { useAuth } from "../../hooks/useRedux";
import CouponOffersSection from "../offers/CouponOffersSection";
import { couponFitsProducts, cartLineProductId } from "../../utils/couponFit";

/**
 * Smart combo/upsell bottom sheet: after a successful cart add,
 * check whether the customer is one step away from an Admin-configured
 * Promotion V2 offer, and if so, surface it with real, in-stock recommended
 * products to add - generic over every offer shape (buy-more-of-same-product,
 * buy-N-from-a-category, etc.), never hardcoded to a specific promotion.
 *
 * Mounted ONCE at the app root (see App.jsx, next to WhatsAppLoginWatcher) -
 * triggers regardless of where the add happened (PDP, cart drawer, this
 * sheet's own quick-add), not tied to any one page. The server checks
 * whether the add advanced the saved condition.
 *
 * Dismissal is session-scoped (sessionStorage) per promotion id - closing
 * the sheet (backdrop/✕/Escape) means THIS promotion won't auto-reopen again
 * this session, so a customer who says "not now" isn't nagged on every
 * subsequent add. Never opens while the cart drawer is already open (reads
 * ui.showCartModal) - two competing sheets never stack.
 */

const DISMISSED_KEY = "un_promo_sheet_dismissed_v1";
const REOPEN_COOLDOWN_MS = 4000;
// Allow the cart sync and promotion request to finish after a successful add.
const PENDING_ADD_TTL_MS = 6000;

function getDismissedSet() {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(DISMISSED_KEY) || "[]"));
  } catch {
    return new Set();
  }
}
function markDismissed(id) {
  if (!id) return;
  try {
    const set = getDismissedSet();
    set.add(id);
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...set]));
  } catch {
    /* sessionStorage unavailable - worst case the sheet can reopen; never fatal */
  }
}
function clearDismissed() {
  try {
    sessionStorage.removeItem(DISMISSED_KEY);
  } catch {
    /* sessionStorage unavailable - nothing to clear */
  }
}

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

// What this pick costs under the offer: "FREE" / "50% OFF" (null when it is not discounted)
const offerBadge = (product) => {
  const price = Number(product.price);
  const offer = product.offerPrice == null ? null : Number(product.offerPrice);
  if (offer == null || !(price > 0) || offer >= price) return null;
  return offer === 0 ? "FREE" : `${Math.round((1 - offer / price) * 100)}% OFF`;
};

// `fill`: the card takes its grid cell (3 options shown side by side, no swiping)
// Only the card whose "+" was tapped changes (spinner); the others keep their own props, so they are not redrawn.
// `product` objects are rebuilt on every render of the sheet, hence the field-by-field comparison.
const sameCard = (a, b) => a.isAdding === b.isAdding && a.isBusy === b.isBusy && a.isSingle === b.isSingle && a.fill === b.fill && a.xm === b.xm
  && a.onAdd === b.onAdd && a.onOpen === b.onOpen
  && a.product.productId === b.product.productId && a.product.sku === b.product.sku && a.product.variantName === b.product.variantName
  && a.product.image === b.product.image && a.product.price === b.product.price && a.product.offerPrice === b.product.offerPrice;

// The picture and name open that product's page; the "+" adds it to the cart (and never opens the page).
const RecommendationCard = memo(({ product, onAdd, onOpen, isAdding, isBusy, isSingle, fill = false, xm = false }) => (xm ? (
  // Christmas: the picture in a small red card (as in the cart's offer box), name and price under it
  <article onClick={() => onOpen?.(product)} className={`h-full min-w-0 shrink-0 cursor-pointer ${isSingle ? "flex w-full gap-3" : fill ? "w-full" : "w-[104px] md:w-[136px]"}`}>
    <div className={`xmo-rec-frame ${isSingle ? "xmo-rec-single" : ""}`}>
      {offerBadge(product) && <span className="xmo-rec-badge">{offerBadge(product)}</span>}
      {product.image ? <img src={product.image} alt={product.productName} loading="lazy" /> : null}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onAdd(product); }}
        disabled={isBusy}
        aria-label={`Add ${product.productName}${product.variantName ? `, ${product.variantName}` : ""} to cart`}
        className="xmo-rec-add"
      >
        {isAdding ? <i className="fa-solid fa-spinner fa-spin text-[11px]" aria-hidden="true" /> : <i className="fa-solid fa-plus text-[11px]" aria-hidden="true" />}
      </button>
    </div>
    <div className="xmo-rec-text min-w-0 flex-1">
      <h4 className="truncate md:line-clamp-2 md:whitespace-normal" title={product.variantName || product.productName}>{product.variantName || product.productName}</h4>
      <p>
        {product.offerPrice != null ? <><b>{inr(product.offerPrice)}</b> <s>{inr(product.price)}</s></> : <b>{product.price != null ? inr(product.price) : "-"}</b>}
      </p>
    </div>
  </article>
) : (
  <article onClick={() => onOpen?.(product)} className={`h-full min-w-0 shrink-0 cursor-pointer border border-hair bg-paper p-2 ${isSingle ? "w-full flex gap-3" : fill ? "w-full flex flex-col gap-2" : "w-[calc((100vw-52px)/2.1)] min-w-[124px] max-w-[152px] sm:w-[148px] flex flex-col gap-2"}`}>
    <div className={`relative shrink-0 overflow-hidden bg-surface ${isSingle ? "h-24 w-24 sm:h-28 sm:w-28" : "aspect-square w-full"}`}>
      {offerBadge(product) && (
        <span className="absolute left-1 top-1 z-10 bg-brand px-1.5 py-0.5 text-[9.5px] font-extrabold leading-none text-white">{offerBadge(product)}</span>
      )}
      {product.image ? (
        <img src={product.image} alt={product.productName} className="w-full h-full object-contain" loading="lazy" />
      ) : (
        <div className="w-full h-full grid place-items-center text-faint">
          <i className="fa-solid fa-image text-lg" />
        </div>
      )}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onAdd(product); }}
        disabled={isBusy}
        aria-label={`Add ${product.productName}${product.variantName ? `, ${product.variantName}` : ""} to cart`}
        className="absolute bottom-1 right-1 grid h-7 w-7 place-items-center border-2 border-paper bg-brand text-white transition-colors hover:bg-brandHi focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-55"
      >
        {isAdding ? <i className="fa-solid fa-spinner fa-spin text-[11px]" aria-hidden="true" /> : <i className="fa-solid fa-plus text-[11px]" aria-hidden="true" />}
      </button>
    </div>
    <div className="flex min-w-0 flex-1 flex-col justify-center">
      {/* the variant tells the options apart (Single / Double / Triple stand all share one product name) */}
      <h4 className="truncate text-xs font-extrabold leading-snug text-ink" title={product.variantName || product.productName}>{product.variantName || product.productName}</h4>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        {product.offerPrice != null ? (
          <>
            <span className="text-base font-black tabular-nums text-ink">{inr(product.offerPrice)}</span>
            <span className="text-[11px] text-muted line-through">{inr(product.price)}</span>
          </>
        ) : <span className="text-sm font-extrabold tabular-nums text-ink">{product.price != null ? inr(product.price) : "-"}</span>}
      </div>
    </div>
  </article>
)), sameCard);

/** Shown while the offers load, so the sheet opens complete (same shape as the real cards) instead of header-first. */
const SheetSkeleton = ({ xm }) => (
  <div aria-hidden="true" className="space-y-3 pt-1">
    {[0, 1].map((i) => (
      <div key={i} className={xm ? "xmo-panel" : "rounded-xl border border-hair bg-white p-3 shadow-sm"}>
        <div className="mb-3 h-4 w-32 animate-pulse rounded bg-black/10 motion-reduce:animate-none" />
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((j) => (
            <div key={j}>
              <div className="aspect-square animate-pulse rounded-xl bg-black/10 motion-reduce:animate-none" />
              <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-black/10 motion-reduce:animate-none" />
              <div className="mt-1.5 h-3 w-2/5 animate-pulse rounded bg-black/10 motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

const PromotionUnlockSheet = () => {
  // Festive framing only while a campaign is live and the admin left section
  // accents on; otherwise this sheet renders exactly as before.
  const { can, themeKey, copy } = useSiteCampaign();
  const festive = can('sectionAccents');
  // Christmas: the sheet takes the red-and-cream look of the cart's Christmas offers box; Diwali keeps its own
  const xm = festive && themeKey === 'christmas';
  const sheetTitle = copy.offersTitle || 'Christmas Offers'; // the admin's own words (Festive campaigns -> texts), else the theme's
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { celebrate } = useChristmasEffects();
  const { isAuthenticated } = useSelector((s) => s.auth);
  const showCartModal = useSelector((s) => s.ui.showCartModal);
  const totalQuantity = useSelector((s) => s.cart.totalQuantity);
  const cartItems = useSelector((s) => s.cart.items);
  const lastSuccessfulAdd = useSelector((s) => s.cart.lastSuccessfulAdd);
  const [pendingAdd, setPendingAdd] = useState(null);
  const [activePromoId, setActivePromoId] = useState(null);
  // Home offer cards open this same sheet for specific promotions (before anything is in the cart).
  const [externalIds, setExternalIds] = useState(null);
  // "Offers" | "Coupons": the product page's chips open this same sheet on either tab.
  const [tab, setTab] = useState("offers");
  const [viewedProductId, setViewedProductId] = useState(null);
  // "Checkout" tapped (utils/checkoutIntent.js): look at the cart once, show
  // what's left to unlock, then continue to checkout.
  const [checkoutIntent, setCheckoutIntent] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState(false);
  // read in close(): the Escape handler keeps the close() of an older render
  const checkoutModeRef = useRef(false);
  checkoutModeRef.current = checkoutMode;
  const { promotions, pricing, isFetching, gifts, ready, isError: offersFailed } = useCartPromotions("cart", null, pendingAdd, Boolean(pendingAdd || activePromoId || checkoutIntent), externalIds);
  const [addToCartAPI] = useAddToCartMutation();
  const { user: authUser, isAuthenticated: signedIn } = useAuth();
  const { data: couponRes } = useGetCouponOffersQuery(signedIn ? authUser?.userId || "user" : "guest");
  const couponList = couponRes?.data;

  const [visible, setVisible] = useState(false);
  const [addingProductId, setAddingProductId] = useState(null);
  const [addError, setAddError] = useState("");
  const [justUnlocked, setJustUnlocked] = useState(false);
  const hasTrackedViewRef = useRef(false);
  const lastPromoRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const previousAppliedRef = useRef(false);
  const celebratedIdsRef = useRef(new Set());
  const closeTimerRef = useRef(null);
  const touchStartRef = useRef(null);
  const addingRef = useRef(false);
  // cached catalogue (same args as header) for the "add 1 more" step of repeating offers
  const { data: catalog } = useGetProductsQuery({ page: 1, limit: 24 });
  // Set by the product page's "Apply" on an offer: add the reward product
  // straight away when the offer recommends exactly one (no choice to make).
  const autoAddRef = useRef(false);

  useEffect(() => {
    const onOpen = (e) => {
      const ids = (e.detail?.promotionIds || []).map(String).filter(Boolean).slice(0, 4);
      if (!ids.length) return;
      autoAddRef.current = Boolean(e.detail?.autoAdd);
      setTab(e.detail?.tab === "coupons" ? "coupons" : "offers");
      setViewedProductId(e.detail?.productId ? String(e.detail.productId) : null);
      clearTimeout(closeTimerRef.current);
      setExternalIds(ids);
      setActivePromoId(ids[0]);
    };
    window.addEventListener("un:open-offer-sheet", onOpen);
    const onCheckout = () => setCheckoutIntent(true);
    window.addEventListener("un:checkout-intent", onCheckout);
    window.__unOfferSheetReady = true;
    return () => {
      window.removeEventListener("un:open-offer-sheet", onOpen);
      window.removeEventListener("un:checkout-intent", onCheckout);
      window.__unOfferSheetReady = false;
    };
  }, []);

  // Never hold the shopper back: if the offers don't answer in time, go on.
  useEffect(() => {
    if (!checkoutIntent) return undefined;
    const t = setTimeout(() => { setCheckoutIntent(false); openCartToReview(); }, 3000);
    return () => clearTimeout(t);
  }, [checkoutIntent]);

  useEffect(() => {
    if (!checkoutIntent || !ready) return;
    setCheckoutIntent(false);
    // dismissals don't count here: checkout is the one moment we always show what's left
    // an unclaimed free gift also opens this sheet at checkout (claimed below, with the offers)
    const unclaimedGift = promotions.find((p) => p.applied && p.displayType === "free_gift"
      && gifts.some((g) => g.promotionId === p.id && g.status !== "claimed" && g.available));
    // `actionableForAdd` is about the item just added - at checkout nothing was, so it's not required
    // closest offer first ("1 more" before "2 more")
    const byProgress = [...promotions].sort((x, y) => (y.progress?.fraction ?? 0) - (x.progress?.fraction ?? 0));
    const offerTarget = byProgress.find((p) => ((p.qualifying && p.rewardTargetPending) || (!p.qualifying && p.progressText))
      && p.recommendedProducts?.length > 0);
    // offers first; a gift alone is enough to show the sheet (it lists every row + the gift claim)
    const target = offerTarget || unclaimedGift;
    if (!target) { openCartToReview(); return; }
    setCheckoutMode(true);
    setJustUnlocked(false); // replace any 'applied' view with the full offer list
    setActivePromoId(target.id);
  }, [checkoutIntent, ready, promotions, gifts]);

  const seenAddSequenceRef = useRef(lastSuccessfulAdd?.sequence || 0);
  const prevQtyRef = useRef(totalQuantity);
  const lastAutoOpenRef = useRef(0);
  const pendingAddTimerRef = useRef(null);
  useEffect(() => () => {
    clearTimeout(pendingAddTimerRef.current);
    clearTimeout(closeTimerRef.current);
  }, []);

  // The single best not-yet-qualifying-but-close offer - server already
  // sorts by displayRank, so the first match with a concrete next step
  // (progressText) AND real products to add (recommendedProducts) wins.
  // Anything without BOTH is either not actionable here or has no safe
  // product recommendation (see findFirstUnmetProductLeaf server-side) -
  // never guessed client-side. Dismissed promotions are excluded HERE (not
  // just in the open-guard below) - otherwise, once the top-ranked offer
  // gets dismissed/fulfilled once, it would keep winning this `.find()`
  // forever (it's still the first match in the array), permanently
  // blocking the sheet from ever suggesting a DIFFERENT, still-genuinely-
  // actionable offer for the rest of the session.
  const dismissedIds = getDismissedSet();
  const bestActionable = promotions.find(
    (p) => p.actionableForAdd && ((p.qualifying && p.rewardTargetPending) || (!p.qualifying && p.progressText))
      && p.recommendedProducts?.length > 0 && !dismissedIds.has(p.id),
  );

  // A successful add signal is produced by the cart reducer or the cart
  // mutation. Wait until the actual cart contains that added quantity, then
  // ask the server whether this add advanced a configured condition.
  useEffect(() => {
    const prevQty = prevQtyRef.current;
    prevQtyRef.current = totalQuantity;
    if (prevQty > 0 && totalQuantity === 0) {
      lastAutoOpenRef.current = 0;
      clearDismissed();
      celebratedIdsRef.current = new Set(); // an emptied cart starts the offers over
    }
  }, [totalQuantity]);

  useEffect(() => {
    if (!lastSuccessfulAdd || lastSuccessfulAdd.sequence <= seenAddSequenceRef.current) return;
    const inCart = cartItems
      .filter((item) => String(item.productId || item.mongoId || item.id) === String(lastSuccessfulAdd.productId)
        && (item.selectedVariant || "N/A") === lastSuccessfulAdd.selectedVariant)
      .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    if (inCart < lastSuccessfulAdd.previousQuantity + lastSuccessfulAdd.quantity) return;
    seenAddSequenceRef.current = lastSuccessfulAdd.sequence;
    if (activePromoId) return;
    setPendingAdd(lastSuccessfulAdd);
    clearTimeout(pendingAddTimerRef.current);
    pendingAddTimerRef.current = setTimeout(() => setPendingAdd(null), PENDING_ADD_TTL_MS);
  }, [lastSuccessfulAdd, cartItems, activePromoId]);

  // Effect #2 - reacts to the promotions data (and every other gate)
  // independently, so it re-evaluates whenever `bestActionable` itself
  // changes (e.g. the fetch finally resolves) - not just when totalQuantity
  // changes. This is what actually opens the sheet.
  useEffect(() => {
    if (!pendingAdd) return;
    if (showCartModal) return; // never fight the cart drawer
    if (activePromoId) return; // already showing one
    if (Date.now() - lastAutoOpenRef.current < REOPEN_COOLDOWN_MS) return;

    // This add just COMPLETED an offer (e.g. the 2nd katana → free stand): confirm it with the
    // "Offer unlocked" moment. It wins over suggesting the next offer, so the shopper always
    // sees that the offer was availed.
    // free gifts are claimed in the cart / product page, never in this sheet (it renders nothing for them)
    const unlockedNow = promotions.find((p) => p.actionableForAdd && p.applied && !p.rewardTargetPending
      && p.displayType !== "free_shipping" && p.displayType !== "free_gift" && !celebratedIdsRef.current.has(p.id));
    // Suggestions ("add one more…") now wait for Checkout (see checkout intent
    // above) instead of interrupting every add; only a just-completed offer opens here.
    const target = unlockedNow;
    if (!target) return;

    clearTimeout(pendingAddTimerRef.current);
    // Open immediately - no artificial delay between "add" and the sheet showing up.
    setActivePromoId(target.id);
    lastAutoOpenRef.current = Date.now();
  }, [bestActionable, promotions, showCartModal, activePromoId, pendingAdd]);

  // The live, re-evaluated version of whichever promotion the sheet is
  // currently anchored to - so progress/recommendations update in place as
  // the customer adds items, instead of the sheet staying frozen on stale data.
  const livePromo = promotions.find((p) => p.id === activePromoId) || null;
  if (livePromo) lastPromoRef.current = livePromo;

  useEffect(() => {
    if (!visible || !activePromoId || isFetching) return;
    const empty = !livePromo || (!livePromo.applied && !livePromo.recommendedProducts?.length);
    if (!empty) return;
    // at checkout, move to the next offer that still has something to add (e.g. the stand
    // after a katana was added) instead of closing the list under the shopper
    if (checkoutMode) {
      const next = promotions.find((p) => p.id !== activePromoId && p.displayType !== "free_gift" && stillActionable(p));
      if (next) { setActivePromoId(next.id); return; }
      return; // nothing left: stay open, the shopper continues with the checkout button
    }
    // Opened on purpose (product-page chips / View all): never close it under the shopper. After an add the
    // offer can drop out of the list; the sheet then says "Offer applied" / "Nothing to add" with buttons.
    if (externalIds) return;
    close(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, activePromoId, isFetching, livePromo]);

  useEffect(() => {
    if (activePromoId) {
      previousAppliedRef.current = false;
      setAddError("");
      setVisible(true);
      hasTrackedViewRef.current = false;
    } else {
      setVisible(false);
    }
  }, [activePromoId]);

  // The sheet renders nothing for a free gift outside checkout; if one ever becomes
  // its anchor (e.g. an "Apply" on a gift), close it, or it would lock page scroll
  // and block every other sheet while invisible.
  useEffect(() => {
    if (activePromoId && !checkoutMode && livePromo?.displayType === "free_gift") close(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePromoId, checkoutMode, livePromo?.displayType]);

  useEffect(() => {
    if (showCartModal && activePromoId) close(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCartModal, activePromoId]);

  useEffect(() => {
    if (!visible) return undefined;
    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = requestAnimationFrame(() => dialogRef.current?.querySelector("button")?.focus());
    const onKey = (e) => {
      if (e.key === "Escape") close(true);
      if (e.key !== "Tab") return;
      const focusable = [...(dialogRef.current?.querySelectorAll('button:not([disabled]), a[href]') || [])];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      cancelAnimationFrame(focusFrame);
      previousFocusRef.current?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (!visible || !livePromo || hasTrackedViewRef.current) return;
    hasTrackedViewRef.current = true;
    trackViewPromotion({ promotionId: livePromo.id, promotionName: livePromo.title, creativeSlot: "cart_unlock_sheet" });
  }, [visible, livePromo]);

  // Celebrate only the first genuine not-applied -> applied transition while
  // this sheet is open. An initial render or identical API response cannot
  // trigger it; the backend's applied flag is the authority.
  useEffect(() => {
    if (!visible || !livePromo) return undefined;
    const wasApplied = previousAppliedRef.current;
    previousAppliedRef.current = Boolean(livePromo.applied);
    // at checkout we show the offer list (rewards + gift), never the 'applied' celebration
    if (checkoutMode || wasApplied || !livePromo.applied || livePromo.rewardTargetPending || celebratedIdsRef.current.has(livePromo.id)) return undefined;
    celebratedIdsRef.current.add(livePromo.id);
    markDismissed(livePromo.id);
    setJustUnlocked(true);
    track("promo_unlock_sheet_fulfilled", { promotion_id: livePromo.id, promotion_name: livePromo.title });
    let cancelled = false;
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      import("canvas-confetti").then(({ default: confetti }) => {
        if (cancelled) return;
        const tokenColor = (name) => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).join(",")})`;
        confetti({ particleCount: 42, spread: 48, startVelocity: 23, gravity: 1.15, ticks: 85,
          origin: { x: 0.5, y: 0.8 }, colors: [tokenColor("--gl-brand"), tokenColor("--gl-save"), tokenColor("--gl-paper")],
          disableForReducedMotion: true, zIndex: 10000 });
      }).catch(() => {});
    }
    // a free gift stays open until the shopper claims it (or closes the sheet); other offers confirm and close
    // never auto-close while the shopper is going through offers at checkout
    // (an offers list the shopper opened on purpose also stays: it has Keep shopping / Checkout buttons)
    const timer = livePromo.displayType === "free_gift" || checkoutMode || externalIds ? null : setTimeout(() => close(false), 5000);
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, livePromo?.applied, livePromo?.rewardTargetPending]);

  const close = (dismiss = false) => {
    // Opened by a Checkout / Buy now tap: closing it any way (X, swipe, backdrop, Esc)
    // still continues to checkout. Before, closing left the shopper on the page and
    // about half of Buy now taps never reached checkout.
    const continueToCheckout = dismiss && checkoutModeRef.current;
    if (dismiss && activePromoId) {
      markDismissed(activePromoId);
      track("promo_unlock_sheet_dismissed", { promotion_id: activePromoId, at_checkout: continueToCheckout });
    }
    setVisible(false);
    setJustUnlocked(false);
    setPendingAdd(null);
    setCheckoutMode(false);
    autoAddRef.current = false;
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => { setActivePromoId(null); setExternalIds(null); setTab("offers"); setViewedProductId(null); }, 300);
    if (continueToCheckout) openCartToReview();
  };

  useEffect(() => {
    if (!autoAddRef.current || !visible || isFetching || !livePromo) return;
    const recs = livePromo.recommendedProducts || [];
    if (livePromo.applied || recs.length !== 1) { autoAddRef.current = false; return; }
    autoAddRef.current = false;
    handleAdd(recs[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, isFetching, livePromo]);

  const handleAdd = async (product) => {
    if (addingRef.current) return;
    addingRef.current = true;
    setAddError("");
    setAddingProductId(`${product.productId}:${product.sku || ""}`);
    trackSelectPromotion({
      promotionId: livePromo?.id, promotionName: livePromo?.title, creativeSlot: "cart_unlock_sheet",
      itemId: product.productId, itemName: product.productName, price: product.price,
    });
    try {
      const hasToken = !!localStorage.getItem("authToken");
      const isLoggedIn = isAuthenticated || hasToken;
      if (isLoggedIn) {
        await addToCartAPI({
          productId: product.productId,
          quantity: 1,
          variant: product.variantName || undefined,
          image: product.image,
        }).unwrap();
      } else {
        dispatch(
          addItem({
            id: product.productId,
            mongoId: product.productId,
            name: product.productName,
            price: product.price,
            image: product.image,
            quantity: 1,
            selectedVariant: product.variantName || "N/A",
            sku: product.sku,
          }),
        );
      }
      trackAddToCart({
        itemId: product.productId, sku: product.sku, itemName: product.productName,
        itemVariant: product.variantName, price: product.price, quantity: 1, placement: "promo_unlock_sheet",
      });
    } catch (err) {
      console.error("[PromotionUnlockSheet] add to cart failed:", err);
      setAddError(err?.data?.message || "Could not add this item. Please try again.");
    } finally {
      addingRef.current = false;
      setAddingProductId(null);
    }
  };

  // Stable callbacks for the product cards: a new function every render would redraw every "+" button.
  // handleAdd / close are re-made each render, so the cards call them through refs.
  const handleAddRef = useRef(handleAdd);
  handleAddRef.current = handleAdd;
  const onAddStable = useCallback((product) => handleAddRef.current(product), []);
  const closeRef = useRef(close);
  closeRef.current = close;
  const onOpenProduct = useCallback((product) => {
    closeRef.current(false);
    navigate(`/product/${product.productId}${product.sku ? `/${product.sku}` : ""}`);
  }, [navigate]);

  if (!activePromoId) return null;
  const promo = livePromo || (lastPromoRef.current?.id === activePromoId ? lastPromoRef.current : null);
  // free gifts are claimed right in the cart and at checkout (GiftClaimList), no popup
  if (promo?.displayType === 'free_gift' && !checkoutMode) return null;
  const reward = promo?.rewardProduct;
  const appliedSavings = pricing?.savingsByPromotion?.[promo?.id] || 0;
  // Every other offer the same add put within reach (e.g. "2 wooden" AND
  // "wooden + LED" both want one more katana), capped at 3, anchored promo first.
  const stillActionable = (p) => (checkoutMode || p.actionableForAdd) && ((p.qualifying && p.rewardTargetPending) || (!p.qualifying && p.progressText))
    && p.recommendedProducts?.length > 0 && (checkoutMode || !dismissedIds.has(p.id));
  const rowsAll = externalIds
    ? externalIds.map((id) => promotions.find((p) => p.id === id)).filter((p) => p && (p.recommendedProducts?.length || p.applied)).slice(0, 4)
    : promo
      // server order (displayRank) stays fixed while the shopper adds/removes items: no jumping cards
      // tiers by their fixed target (Buy 1 → Buy 2 → Buy 3); stable while the cart changes
      ? [promo, ...promotions.filter((p) => p.id !== promo.id && stillActionable(p)).sort((x, y) => (x.progress?.target ?? 0) - (y.progress?.target ?? 0))].slice(0, 3)
      : [];
  // the free gift has its own claim card; never list it again as an offer row
  // never show a row with nothing to add (an offer that is already complete)
  const rows = rowsAll.filter((p) => p.displayType !== "free_gift" && p.recommendedProducts?.length > 0);
  // Coupons that work for what the shopper has (or is looking at); shown as a second tab.
  const couponProductIds = [...new Set([...(cartItems || []).map(cartLineProductId), viewedProductId].filter(Boolean))];
  const couponCount = (couponList || []).filter((o) => couponFitsProducts(o, couponProductIds)).length;
  const onCouponsTab = tab === "coupons" && couponCount > 0;
  // offers still on their way: show placeholders, not an empty sheet that fills in a moment later
  const loadingOffers = (isFetching || !ready) && !offersFailed && rows.length === 0 && !justUnlocked && !onCouponsTab;

  return (
    // Phones: bottom sheet. Desktop (md+): centred dialog - a sheet pinned to
    // the bottom of a wide screen got cut off and looked out of place.
    <div className="fixed inset-0 z-[9998] flex items-end justify-start sm:justify-center md:items-center md:p-6" data-promotion-sheet>
      <div
        className={`absolute inset-0 bg-ink/60 backdrop-blur-[3px] transition-opacity duration-300 motion-reduce:transition-none ${visible ? "opacity-100" : "opacity-0"}`}
        onClick={() => close(true)}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="promotion-sheet-title"
        aria-describedby="promotion-sheet-description"
        className={`relative flex max-h-[88dvh] min-w-0 w-[100dvw] flex-col overflow-hidden border shadow-2xl sm:w-full sm:max-w-[600px] md:max-w-[780px] lg:max-w-[860px] md:max-h-[86vh] transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none ${
          xm ? "border-[#92071a]/45 bg-paper" : festive && !justUnlocked ? "border-star/60 bg-ink" : festive ? "border-star/60 bg-paper" : "border-hair bg-paper"
        } ${visible ? "translate-y-0 md:opacity-100" : "translate-y-full md:translate-y-4 md:opacity-0"}`}
      >
        {festive && !xm && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[22px] overflow-hidden" aria-hidden="true">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-star/70 to-transparent" />
            <Garland arcs={4} tone={justUnlocked ? "onLight" : undefined} />
          </div>
        )}
        <div
          className={`h-1 w-11 shrink-0 md:invisible ${xm ? "absolute left-1/2 top-1.5 z-50 -translate-x-1/2 bg-[#fde0c4]/55" : "mx-auto"} ${xm ? "" : festive && justUnlocked ? "mt-4 bg-ink/15" : festive ? "mt-4 bg-paper/30 sm:mt-4" : "mt-3 bg-ink/15 sm:mt-2.5"}`}
          onTouchStart={(event) => { touchStartRef.current = event.touches[0]?.clientY ?? null; }}
          onTouchEnd={(event) => {
            if (touchStartRef.current != null && event.changedTouches[0]?.clientY - touchStartRef.current > 80) close(true);
            touchStartRef.current = null;
          }}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={() => close(true)}
          aria-label="Dismiss offer"
          className={`absolute right-4 z-40 grid h-9 w-9 place-items-center border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${xm ? "top-[9px] border-[#fde0c4]/50 text-[#fde0c4] hover:bg-white/10" : festive && !justUnlocked ? "top-5 border-paper/35 text-paper hover:bg-white/10" : festive ? "top-5 border-hair text-ink hover:bg-surface" : "top-4 border-hair text-ink hover:bg-surface"}`}
        >
          <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
        </button>

        {justUnlocked ? (
          // Same paper/ink/brand look as the cart's applied-offer receipt - a
          // plain confirmation, not a splash screen.
          <div className="bg-paper px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 text-ink sm:px-7" role="status" aria-live="polite">
            <div className="flex items-center gap-2 pr-10">
              <span className="grid h-6 w-6 shrink-0 place-items-center bg-save text-paper" aria-hidden="true">
                <i className={`fa-solid ${promo?.displayType === "free_gift" ? "fa-gift" : "fa-check"} text-[11px]`} />
              </span>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-save">
                {promo?.displayType === "free_gift" ? "Free gift unlocked" : "Offer applied"}
              </p>
            </div>
            <h3 id="promotion-sheet-title" className="mt-3 text-2xl font-black leading-tight tracking-tight">
              {appliedSavings > 0 ? <>You saved <span className="text-brand">{inr(appliedSavings)}</span></> : promo?.displayType === "free_gift" ? "Your free gift is ready" : "Offer applied"}
            </h3>
            <p id="promotion-sheet-description" className="mt-1 text-sm text-muted">
              {promo?.displayType === "free_gift"
                ? `${(promo.rewardLabel || "").replace(/\s*[—-]\s*free\s*$/i, "") || "Your free gift"} — claim it to add it to your order.`
                : `${promo?.rewardLabel || promo?.title} - applied to your cart.`}
            </p>
            {promo?.displayType === "free_gift" && (() => {
              // free gifts are never added automatically: the shopper claims them
              const entitlement = gifts?.find((g) => g.promotionId === promo.id);
              if (!entitlement) return null;
              return entitlement.status === "claimed" ? (
                <p className="mt-3 text-sm font-bold text-save">✓ Claimed - it is in your cart</p>
              ) : (
                <button
                  type="button"
                  onClick={(e) => { celebrate(['gift'], e); dispatch(claimGift({ promotionId: entitlement.promotionId, productId: entitlement.productId, variantSku: entitlement.variantSku, quantity: entitlement.quantity })); }}
                  disabled={!entitlement.available}
                  className="mt-4 h-12 w-full bg-ink text-sm font-bold text-paper transition-colors hover:bg-brand disabled:opacity-50"
                >
                  {entitlement.available ? "Claim Free Gift" : "Currently out of stock"}
                </button>
              );
            })()}
            <div className="mt-5 grid grid-cols-2 gap-2 border-t border-dashed border-hair pt-4">
              <button type="button" onClick={() => close(false)} className="h-11 border border-ink text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper">
                Keep shopping
              </button>
              <button type="button" onClick={() => { close(false); openCartToReview(); }} className="h-11 bg-brand text-sm font-bold text-paper transition-colors hover:bg-brandHi">
                Checkout →
              </button>
            </div>
          </div>
        ) : (
          <div className={`un-scroll min-h-0 overflow-y-auto px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 sm:px-7 ${xm ? "xmo-sheet-body" : "bg-paper"}`}>
            <div
              className={`sticky -top-4 z-30 -mx-5 -mt-4 mb-3 px-5 sm:-mx-7 sm:px-7 ${xm ? "flex min-h-[54px] items-center py-3" : "pb-4 pt-1"} ${festive ? "" : "bg-paper border-b border-hair"}`}
              style={xm ? { background: "#92071a" } : festive ? { background: "radial-gradient(70% 120% at 50% -10%, rgb(var(--gl-brand) / 0.28), transparent 70%), rgb(var(--gl-ink))" } : undefined}
            >

            <h3 id="promotion-sheet-title" className={`truncate pr-10 text-xl font-black leading-tight tracking-tight sm:text-2xl ${xm ? "xmo-sheet-title" : festive ? "text-paper" : "text-ink"}`} title={xm ? sheetTitle : checkoutMode || rows.length > 1 ? "Your offers" : promo?.title}>{xm ? sheetTitle : checkoutMode || rows.length > 1 ? "Your offers" : promo?.title}</h3>
            {festive && !xm && (
              <>
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-star to-transparent" aria-hidden="true" />
              </>
            )}
            </div>
            {festive && !xm && (
              <div className="pointer-events-none relative -mt-4 mb-2 h-[22px] overflow-hidden" aria-hidden="true">
                <Garland arcs={4} tone="onLight" />
              </div>
            )}

            {/* {promo?.savingsText && (
              <div className="mt-4 flex items-center gap-3 border border-brand/25 bg-brand/5 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center bg-brand text-white">
                  <i className="fa-solid fa-tag text-sm" aria-hidden="true" />
                </span>
                <p className="truncate text-sm font-extrabold text-ink" title={promo.savingsText}>{promo.savingsText}</p>
              </div>
            )} */}

            {couponCount > 0 && (
              <div role="tablist" aria-label="Offers or coupons" className="mb-3 mt-1 flex gap-1 bg-ink/[0.06] p-1">
                {[["offers", rows.length ? `Offers · ${rows.length}` : "Offers"], ["coupons", `Coupons · ${couponCount}`]].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={(key === "coupons") === onCouponsTab}
                    onClick={() => setTab(key)}
                    className={`h-10 flex-1 text-[13px] font-bold transition-colors ${(key === "coupons") === onCouponsTab ? "bg-brand text-paper" : "text-ink/70 hover:text-ink"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {onCouponsTab ? (
              <div className="mt-2"><CouponOffersSection variant="sheet" productIds={couponProductIds} /></div>
            ) : (<>
            {loadingOffers && <SheetSkeleton xm={xm} />}
            {/* Nothing left to add (the offer is already applied, or complete): say so, never an empty sheet */}
            {!loadingOffers && !justUnlocked && rows.length === 0 && (() => {
              const done = rowsAll.filter((p) => p.applied && p.displayType !== "free_gift");
              return (
                <div className={xm ? "xmo-panel mt-1" : "rounded-xl border border-hair bg-white p-4 shadow-sm"} role="status" aria-live="polite">
                  <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-save">
                    <span className="grid h-5 w-5 place-items-center bg-save text-paper" aria-hidden="true"><i className="fa-solid fa-check text-[10px]" /></span>
                    {done.length ? "Offer applied" : "Nothing to add right now"}
                  </p>
                  {done.map((p) => {
                    const saved = pricing?.savingsByPromotion?.[p.id] || 0;
                    return (
                      <div key={p.id} className="mt-2.5">
                        <p className="text-[15px] font-bold leading-snug text-ink">{p.rewardLabel || p.title}</p>
                        {p.rewardLabel && p.title && p.title !== p.rewardLabel && <p className="text-[12.5px] text-muted">{p.title}</p>}
                        {saved > 0 && <p className="mt-0.5 text-[12.5px] font-bold text-save">You saved {inr(saved)}</p>}
                      </div>
                    );
                  })}
                  {!done.length && <p className="mt-2 text-[13px] text-muted">You already have everything this offer needs.</p>}
                  <button type="button" onClick={() => { close(false); navigate("/offers"); }} className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 border-t border-dashed border-black/15 pt-1 text-[13.5px] font-bold text-brand">
                    Check other offers <i className="fa-solid fa-chevron-right text-[10px]" aria-hidden="true" />
                  </button>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => close(false)} className="h-11 border border-ink text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-paper">Keep shopping</button>
                    <button type="button" onClick={() => { close(false); openCartToReview(); }} className="h-11 bg-brand text-sm font-bold text-paper transition-colors hover:bg-brandHi">Checkout →</button>
                  </div>
                </div>
              );
            })()}
            {reward && rows.length < 2 && !promo?.rewardTargetPending && (
              <div className="mt-4 flex items-center gap-3 border border-hair bg-surface/60 p-2.5">
                <div className="h-14 w-14 shrink-0 overflow-hidden bg-paper">
                  {reward.image && <img src={reward.image} alt={reward.productName} className="h-full w-full object-contain" loading="lazy" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-brand">Your reward</p>
                  <p className="truncate text-xs font-bold text-ink" title={reward.productName}>{reward.productName}</p>
                </div>
                {reward.offerPrice != null && <div className="shrink-0 text-right"><p className="text-[10px] text-muted line-through">{inr(reward.price)}</p><p className="text-sm font-extrabold text-ink">{inr(reward.offerPrice)}</p></div>}
              </div>
            )}

            {/* One row per offer the customer is one step from - each scrolls
                sideways through its own eligible products. */}
            {/* at checkout: free gift first (people missed it at the bottom), then the offers */}
            {checkoutMode && (
              <div className={`${xm ? "mt-3" : "mt-4"} empty:hidden`}>
                <GiftClaimList />
              </div>
            )}
            {checkoutMode && promotions.some((p) => p.applied && p.displayType !== "free_gift" && p.displayType !== "free_shipping") && (
              <div className={xm ? "xmo-panel mt-4" : "mt-4 rounded-xl border border-ink/15 bg-white px-3 py-2.5"}>
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Applied now</p>
                {promotions.filter((p) => p.applied && p.displayType !== "free_gift" && p.displayType !== "free_shipping").map((p) => (
                  <p key={p.id} className="mt-1 flex items-start gap-2 text-[13px] font-bold text-ink">
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand text-[9px] text-white" aria-hidden="true">✓</span>
                    <span>{p.title}{p.rewardLabel ? <span className="font-semibold text-muted"> · {p.rewardLabel}</span> : null}</span>
                  </p>
                ))}
                {/* offers in the same group that this cart also qualifies for, but that the
                    applied one replaced (you get one per group) - shown so a switch is visible */}
                {promotions.filter((x) => !x.applied && x.qualifying && x.group && promotions.some((p) => p.applied && p.group === x.group && p.id !== x.id)).map((x) => (
                  <p key={x.id} className="mt-1 flex items-start gap-2 text-[12.5px] text-muted">
                    <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-hair text-[9px]" aria-hidden="true">↑</span>
                    <span><span className="font-semibold text-ink/70">{x.title}</span>{x.rewardLabel ? ` · ${x.rewardLabel}` : ""}<br /><span className="text-[11.5px]">Also unlocked. You get one stand offer per order, the best one is applied. Reduce the quantity in your cart to switch back.</span></span>
                  </p>
                ))}
              </div>
            )}
            {checkoutMode && !xm && rows.length > 0 && <p className={`mt-5 text-[15px] font-extrabold text-ink ${xm ? "xmo-sheet-sub" : "font-archivo"}`}>More offers</p>}
            {rows.map((row, rowIndex) => {
              const items = row.recommendedProducts || [];
              return (
                <div key={row.id} data-offer-row className={`overflow-hidden ${xm ? "xmo-panel" : "rounded-xl border border-hair bg-white p-3 shadow-sm"} ${rowIndex === 0 || xm ? "mt-3" : "mt-4"}`}>
                  <div className={`${xm ? "mb-2.5 min-h-[28px] items-center" : "mb-3 items-end"} flex justify-between gap-3`}>
                    <div className="min-w-0">
                      {xm ? (<>
                        {row.title ? <p className="xmo-panel-title">{row.title}</p> : null}
                        {/* what this offer gives and what to do, so "Buy 2 Katana" never stands alone */}
                        {(() => {
                          const gives = (row.rewardLabel || "").trim();
                          const todo = row.applied ? "Applied to your cart" : row.rewardTargetPending ? "Choose your reward item below" : row.progressText || "";
                          if (!gives && !todo) return null;
                          return (
                            <>
                              {gives && <p className="mt-1 flex items-center gap-1.5 text-[13px] font-extrabold leading-snug text-[#14663a]"><i className="fa-solid fa-gift text-[11px]" aria-hidden="true" />{gives}</p>}
                              {todo && <p className="mt-0.5 text-[12px] leading-snug text-[#5b1c24]/75">{todo}</p>}
                            </>
                          );
                        })()}
                      </>) : (<>
                      <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.13em] text-brand">
                        {row.title || "Complete your offer"}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-ink">
                        {row.rewardTargetPending ? "Choose your reward item" : (rows.length > 1 ? row.progressText : "Add an eligible item")}
                      </p>
                      {(() => {
                        // an offer in the same group replaces the one already applied (never both)
                        const current = row.group && !row.applied ? promotions.find((p) => p.applied && p.id !== row.id && p.group === row.group) : null;
                        return current ? (
                          <p className="mt-0.5 text-[11.5px] font-medium text-muted">
                            Upgrades your current offer (you keep one).
                          </p>
                        ) : null;
                      })()}
                      </>)}
                    </div>
                    {items.length > 3 && (
                      // our own scroll control instead of the browser's scrollbar
                      <span className="flex shrink-0 items-center gap-1.5">
                        {[-1, 1].map((d) => (
                          <button key={d} type="button" aria-label={d < 0 ? 'Scroll left' : 'Scroll right'}
                            onClick={(e) => { const row = e.currentTarget.closest('[data-offer-row]')?.querySelector('[aria-label="Eligible products"]'); row?.scrollBy({ left: d * row.clientWidth * 0.7, behavior: 'smooth' }); }}
                            className="grid h-7 w-7 place-items-center rounded-full border border-hair bg-white text-ink shadow-sm hover:border-ink">
                            <i className={`fa-solid fa-chevron-${d < 0 ? 'left' : 'right'} text-[10px]`} aria-hidden="true" />
                          </button>
                        ))}
                      </span>
                    )}
                  </div>
                  {/* up to 3 options sit side by side (Single / Double / Triple stand all visible, none hidden off-screen) */}
                  <div className={`pb-1 ${items.length === 1 ? "flex" : items.length <= 3 && !xm ? `grid gap-2 ${items.length === 2 ? "grid-cols-2" : "grid-cols-3"}` : "flex gap-3 snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-1 scrollbar-hide"}`} aria-label="Eligible products">
                    {items.map((product) => (
                      <div key={`${row.id}-${product.productId}-${product.sku || ""}`} className={items.length > 3 || (xm && items.length > 1) ? "shrink-0 snap-start" : "w-full min-w-0"}>
                        <RecommendationCard
                          product={product}
                          onAdd={onAddStable}
                          onOpen={onOpenProduct}
                          isAdding={addingProductId === `${product.productId}:${product.sku || ""}`}
                          isSingle={items.length === 1}
                          fill={items.length > 1 && items.length <= 3 && !xm}
                          xm={xm}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {/* "Add 1 more → 1 more FREE" for repeating offers (one reward per trigger item):
                the server sends the offer once, so the next step is built from its trigger
                products (triggerProductIds) and the cached catalogue */}
            {checkoutMode && rows.map((row) => {
              const ids = row.triggerProductIds || [];
              if (!ids.length || !(row.qualifying || row.applied)) return null;
              // the admin already has a next tier for this group ("Buy 2 …") - that card is shown instead
              // tiered offers ("Buy 1/2/3") give ONE reward; "add 1 more" would be false once the top
              // tier is reached. Only a lone repeating offer (no tiers in its group) gets this card.
              if (row.group && promotions.some((p) => p.id !== row.id && p.group === row.group)) return null;
              const cards = (catalog?.data?.listofPublishedProducts || []).filter((x) => ids.includes(x.productId))
                .flatMap((x) => (x.variantDetails || []).filter((v) => v.isActive !== false && !(v.variantOutOfStock || (v.variantQuantity != null && v.variantQuantity <= 0)))
                  .map((v) => ({ productId: x.productId, productName: x.productName, variantName: v.variantName, sku: v.sku, price: Number(v.variantPrice || 0), mrp: Number(v.variantMrp || 0), image: v.variantImage?.[0] })))
                .slice(0, 12);
              if (!cards.length) return null;
              return (
                <div key={`more-${row.id}`} data-offer-row className={`mt-4 overflow-hidden ${xm ? "xmo-panel" : "rounded-xl border border-hair bg-white p-3 shadow-sm"}`}>
                  {xm ? (row.title ? <p className="xmo-panel-title mb-2.5">{row.title}</p> : null) : (<>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-brand">{row.title}</p>
                  <p className="mt-0.5 text-sm font-bold text-ink">Add 1 more {nounOf(cards[0].productName)} to get 1 more {(row.rewardLabel || "").trim().split(/\s+/).pop() || "reward"} FREE</p>
                  {row.rewardLabel && <p className="mt-0.5 text-[12px] text-muted">Every {nounOf(cards[0].productName)} unlocks one {row.rewardLabel.replace(/^FREE\s+/i, "")}.</p>}
                  </>)}
                  <div className={`${xm ? "" : "mt-3"} flex gap-3 snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-1 pb-1 scrollbar-hide`} aria-label="Eligible products">
                    {cards.map((product) => (
                      <div key={`${row.id}-${product.sku}`} className="shrink-0 snap-start">
                        <RecommendationCard product={product} onAdd={onAddStable} onOpen={onOpenProduct} isAdding={addingProductId === `${product.productId}:${product.sku || ""}`} xm={xm} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            </>)}
            {addError && <p className="mt-3 border border-brand/20 bg-brand/5 px-3 py-2 text-xs font-semibold text-brand" role="alert">{addError}</p>}
            {!xm && <p className={`mt-4 text-center text-[11px] leading-relaxed text-muted`}>Offer applies after eligible items are in your cart. Final total is confirmed at checkout.</p>}
          </div>
        )}
        {/* checkout lives OUTSIDE the scrolling list (footer of the sheet), so it never covers products */}
        {checkoutMode && !justUnlocked && (
          <div className="shrink-0 border-t border-hair bg-paper px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-7">
            <button type="button" onClick={() => { close(false); openCartToReview(); }} className="h-12 w-full rounded-xl bg-brand text-sm font-bold text-paper transition-colors hover:bg-brandHi">
              Continue to checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PromotionUnlockSheet;
