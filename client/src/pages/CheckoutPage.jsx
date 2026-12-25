import { useState, useEffect, useMemo, lazy, Suspense, useRef, Fragment } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";

import {
  useGetUserProfileQuery,
  useGetRazorpayKeyQuery,
  useCreateOrderMutation,
  useCreateGuestOrderMutation,
  useApplyCouponMutation,
  useGetSavedAddressesQuery,
  useDeleteAddressMutation,
  useUpdateCartMutation,
  useUpdateUserProfileMutation,
  useCalculateShippingMutation,
  useGetFreeShippingOfferQuery,
  useGetGiftWrapOfferQuery,
  useSyncGuestCartMutation,
} from "../store/api/userApi";
import { setShowLoginModal, setLoginCallback } from "../store/slices/uiSlice";
import { useUI } from "../hooks/useRedux";
import { clearCart, removeItem, pruneGiftClaims } from "../store/slices/cartSlice";
import { resolveVariantTitle } from "../utils/variantTitle";
import { fetchCsrfToken } from "../store/api/apiSlice";
import { getApiUrl } from "../config/appUrls";
import config from "../config/env";
import CouponInput from "../component/CouponInput";
import CheckoutCouponTickets from "../component/CheckoutCouponTickets";
import { ComponentLoader } from "../component/layout/LoadingSpinner";
import { getClaimedMobile, isOfferLive } from "../config/siteOffer";
import SiteOfferBanner from "../component/SiteOfferBanner";
import FreeShippingStrip from "../component/FreeShippingStrip";
import OfferCheckoutReminder from "../component/offers/OfferCheckoutReminder";
import PromotionBannerList from "../component/promotions/PromotionBannerList";
import ManualOfferList from "../component/promotions/ManualOfferList";
import GiftClaimList from "../component/promotions/GiftClaimList";
import { CartGiftProgress } from "../component/offers/CartValueGift";
import { useRetireGiftWrap } from "../hooks/useRetireGiftWrap";
import { getDeliveryWindow, isNcrPincode } from "../utils/deliveryEstimate";
import NcrSameDay from "../component/support/NcrSameDay";
import CheckoutHelpLine from "../component/support/CheckoutHelpLine";
import { getSupportWhatsAppUrl, onSupportWhatsAppClick, WA_SOURCE } from "../utils/contactHelper";
import SealBadgeCard, { UnderlineAmount } from "../component/promotions/SealBadgeCard";
import { useGetCheckoutPromotionsQuery, useGetAvailableCouponsQuery, useLookupCouponMutation } from "../store/api/userApi";
import { buildPromotionCartItems } from "../utils/promotionCartItems";
import useOfferTerms from "../hooks/useOfferTerms";
import { useShippingDelayNotice, useSiteShippingNotice } from "../hooks/useShippingDelayNotice";
import { calcLocalDiscount } from "../utils/couponDiscount";
import { useGuestCouponSync } from "../hooks/useGuestCouponSync";
import { trackBeginCheckout, trackPurchase, trackAddShippingInfo, trackAddPaymentInfo, trackPaymentFailed, trackPaymentModalDismissed, trackCheckoutStep, trackOrderCreated, trackSelectPaymentMethod, trackDeliveryCheck, trackApplyCoupon, trackRemoveCoupon, getFbCookies, getGaIds, getAnonymousId, getOrderAttribution, cacheAddressForCapi, setMetaAdvancedMatching } from "../utils/analytics";

const CouponList = lazy(() => import("../component/CouponList"));
const MobileNumberModal = lazy(() => import("../component/MobileNumberModal"));
const GoogleAddressFormModal = lazy(() => import("../component/GoogleAddressFormModal"));
const PaymentCancelFeedbackModal = lazy(() => import("../component/PaymentCancelFeedbackModal"));

// Guests used to pick "guest or sign in" on a step of its own. That screen
// only ever cost a tap - the same choice now sits on the Contact step, where
// they are already typing their details.
const GUEST_STEPS = [
  { number: 1, label: "Contact" },
  { number: 2, label: "Address" },
  { number: 3, label: "Review & Pay" },
];

const AUTH_STEPS = [
  { number: 1, label: "Contact" },
  { number: 2, label: "Address" },
  { number: 3, label: "Review & Pay" },
];

/* Bumped when the step layout changes - a state saved against the old
   four-step guest flow would drop the customer on the wrong screen. */
const CHECKOUT_STATE_KEY = "checkoutState_v2";

const Field = ({ label, required, error, children }) => (
  <div className="space-y-1">
    <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-gray-400">
      {label} {required && <span className="text-red-400 normal-case font-normal text-xs">*</span>}
    </label>
    {children}
    {error && (
      <p className="flex items-center gap-1.5 text-[11px] text-red-500 font-medium">
        <i className="fa-solid fa-circle-exclamation text-[9px]" /> {error}
      </p>
    )}
  </div>
);

// h-11 is 44px - the smallest comfortable touch target, so this stays tappable
// on a phone while taking a row less vertical space than the old h-12.
const inputCls = (err) =>
  `w-full h-11 bg-white border rounded-xl px-3.5 text-sm text-gray-800 placeholder:text-gray-300 outline-none transition-all ${
    err
      ? "border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100"
      : "border-gray-200 focus:border-ink focus:ring-2 focus:ring-brand/8"
  }`;

const iconInput = (icon, children) => (
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-300">
      <i className={`fa-solid ${icon} text-sm`} />
    </div>
    {children}
  </div>
);

// Green "You're saving ₹X" banner. Savings = (subtotal + real shipping) −
// what they're actually paying - i.e. every rupee shaved off, whether from
// a coupon or from the free-shipping offer, in one honest number. Shares
// the same premium seal-badge card shell as every other promotion surface
// (see SealBadgeCard.jsx) - previously built inline just for this one line.
const SavingsBanner = ({ amount, freeShipping = false }) => (
  <SealBadgeCard eyebrowIcon={freeShipping ? "fa-truck-fast" : null} eyebrowText={freeShipping ? "Free Shipping Unlocked" : null}>
    <span>You're saving</span>
    <UnderlineAmount>₹{amount.toLocaleString()}</UnderlineAmount>
    <span>on this order</span>
  </SealBadgeCard>
);

// Stand-in for a ₹ figure that is mid-recalculation.
const AmountPlaceholder = () => (
  <span className="inline-block h-3.5 w-14 animate-pulse rounded bg-gray-200" aria-label="Calculating" />
);

// Shown beside every "pay online" choice. "Easy refunds", not "instant": a
// Razorpay refund takes days to reach a card, and the line must stay true.
const PaymentTrustLine = ({ className = "" }) => (
  <p className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-gray-500 ${className}`}>
    <span className="flex items-center gap-1"><i className="fa-solid fa-lock text-[9px]" /> 100% secure payments</span>
    <span className="flex items-center gap-1"><i className="fa-solid fa-rotate-left text-[9px]" /> Easy refunds</span>
    <span className="flex items-center gap-1"><i className="fa-solid fa-shield-halved text-[9px]" /> Secured by Razorpay</span>
  </p>
);

const PriceRows = ({ subtotal, promotionSavings = 0, shipping, discount, giftWrapAmount = 0, codFee = 0, appliedCoupon, totalToPay, itemCount, isLoadingShipping, onApplyCoupon, onRemoveCoupon, paymentMethod }) => {
  const shippingAmount = typeof shipping === "object" ? shipping?.amount : shipping;
  // COD advance must be based on the REAL carrier rate, not the (possibly
  // free-shipping-zeroed) charged amount - same real/charged split as the
  // server. realAmount is only present on the object form; the plain-number
  // form of `shipping` is legacy/display-only and never feeds COD math.
  const realShippingAmount = typeof shipping === "object" ? (shipping?.realAmount ?? shipping?.amount) : shipping;

  const isShippingFree = shippingAmount === 0 && realShippingAmount > 0;
  const hasDiscount = appliedCoupon && discount > 0;
  // (lamp + stand + ... + real shipping) − what they're actually paying = savings.
  // giftWrapAmount and codFee are added to both sides - real add-on charges, not
  // discount opportunities, so choosing them must never change this number.
  const totalSavings = Math.max(0, subtotal + promotionSavings + giftWrapAmount + codFee + (realShippingAmount || 0) - totalToPay);

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-sm">
        <span className="text-gray-500">
          Cart value{" "}
          <span className="text-gray-400">
            ({itemCount} item{itemCount !== 1 ? "s" : ""})
          </span>
        </span>
        <span className="font-bold text-gray-900">
          ₹{(subtotal + promotionSavings).toLocaleString('en-IN')}
        </span>
      </div>

      {promotionSavings > 0 && (
        <div className="flex items-center justify-between gap-3 text-xs text-save">
          <span className="font-semibold">Promotion savings</span>
          <span className="font-extrabold tabular-nums">−₹{promotionSavings.toLocaleString('en-IN')}</span>
        </div>
      )}

      {giftWrapAmount > 0 && (
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500 flex items-center gap-1.5">
            <i className="fa-solid fa-gift text-save text-[11px]" /> Gift wrap
          </span>
          <span className="font-bold text-gray-900">₹{giftWrapAmount.toLocaleString()}</span>
        </div>
      )}

      <div className="flex justify-between items-center text-sm">
        <span className="text-gray-500">Shipping</span>
        <span className="font-bold text-gray-900">
          {isLoadingShipping ? (
            <span className="inline-block w-16 h-3.5 bg-gray-200 rounded animate-pulse" />
          ) : shippingAmount === null || shippingAmount === undefined ? (
            <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">
              Enter address
            </span>
          ) : isShippingFree ? (
            // Free shipping applied - show the real carrier amount struck
            // through with a green FREE beside it, instead of a separate
            // "shipping discount" line.
            <span className="flex items-center gap-2">
              <span className="text-gray-400 font-normal line-through">
                ₹{Math.ceil(realShippingAmount).toLocaleString()}
              </span>
              <span className="text-emerald-600 font-bold uppercase tracking-wider text-xs">Free</span>
            </span>
          ) : realShippingAmount ? (
            `₹${Math.ceil(realShippingAmount).toLocaleString()}`
          ) : (
            <span className="text-emerald-600 font-bold uppercase tracking-wider text-xs">Free</span>
          )}
        </span>
      </div>

      {codFee > 0 && (
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500">COD fee</span>
          <span className="font-bold text-gray-900">₹{codFee.toLocaleString()}</span>
        </div>
      )}

      {/* Coupon row - Flipkart-style, sits just above Total */}
      {(onApplyCoupon || hasDiscount) && (
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500 flex items-center gap-1.5">
            <i className="fa-solid fa-tag text-brand text-[11px]" /> Coupon discount
            {hasDiscount && appliedCoupon && (
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-0.5 py-0.5 rounded uppercase tracking-wide">{appliedCoupon}</span>
            )}
          </span>
          {hasDiscount ? (
            <span className="flex items-center gap-2">
              <span className="font-bold text-emerald-600">−₹{discount.toLocaleString()}</span>
              {onRemoveCoupon && (
                <button onClick={onRemoveCoupon} className="text-[11px] font-bold text-rose-500 hover:text-rose-600">Remove</button>
              )}
            </span>
          ) : (
            <button onClick={onApplyCoupon} className="text-sm font-bold text-brand hover:opacity-80">
              Apply Coupon
            </button>
          )}
        </div>
      )}

      <div className="border-t border-gray-100 pt-3">
        <div className="flex justify-between items-center">
          <span className="font-bold text-gray-900">Total</span>
          <div className="text-right">
            <span className="text-2xl font-bold text-ink">
              ₹{totalToPay.toLocaleString()}
            </span>
            <p className="text-[10px] text-gray-400 mt-0.5">Incl. GST</p>
          </div>
        </div>
        {paymentMethod === "COD" && (
          <p className="mt-1 text-right text-[8px] leading-tight text-gray-400">COD advance amount is non-refundable</p>
        )}
      </div>

      {totalSavings > 0 && <SavingsBanner amount={totalSavings} freeShipping={isShippingFree} />}

      {/* {isCOD && realShippingAmount > 0 && (
        <div className="border-t border-dashed border-amber-200 pt-3 space-y-0 rounded-xl bg-amber-50/60 -mx-1 px-3 pb-3 mt-1">
          <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-amber-600 mb-2.5 flex items-center gap-1.5">
            <i className="fa-solid fa-receipt text-[8px]" /> COD Breakdown
          </p>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-brand flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-bolt text-white text-[7px]" />
                </span>
                Pay Now
              </span>
              <span className="text-sm font-bold text-ink">
                ₹{codPartialAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-600 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-amber-400 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-door-open text-white text-[7px]" />
                </span>
                Rest Pay at delivery
              </span>
              <span className="text-sm font-bold text-amber-700">
                ₹{codRemainingAmount.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )} */}
    </div>
  );
};

const CheckoutPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showNotification } = useUI();
  const showNotificationRef = useRef(showNotification);
  useEffect(() => { showNotificationRef.current = showNotification; }, [showNotification]);

  const { items: cartItems, selections: cartSelections, giftWrap: giftWrapSelected, giftWrapNoteOptions, claimedGifts, appliedOffers } = useSelector((s) => s.cart);
  const { isAuthenticated } = useSelector((s) => s.auth);
  const shippingDelayMessage = useShippingDelayNotice();
  const siteShipNotice = useSiteShippingNotice();
  const isGuest = !isAuthenticated && !localStorage.getItem("authToken");
  const STEPS = isGuest ? GUEST_STEPS : AUTH_STEPS;
  const paymentCompletedRef = useRef(false);
  const cartLoadedRef = useRef(false);
  const addressManuallyResetRef = useRef(false);

  const contactStep = STEPS.findIndex(s => s.label === "Contact") + 1;
  const addressStep = STEPS.findIndex(s => s.label === "Address") + 1;
  const reviewStep = STEPS.findIndex(s => s.label === "Review & Pay") + 1;

  // Restore checkout state from sessionStorage on mount
  const savedCheckout = useRef((() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(CHECKOUT_STATE_KEY)) || {};
      // Migration: robustly handle pincode key variations
      const rawPin = saved.pinCode || saved.pincode || saved.userPinCode || "";
      saved.pinCode = String(rawPin).trim();
      return saved;
    } catch { return {}; }
  })());

  const [currentStep, setCurrentStep] = useState(() => {
    const saved = savedCheckout.current.currentStep || 1;
    const steps = !isAuthenticated && !localStorage.getItem("authToken") ? GUEST_STEPS : AUTH_STEPS;
    return saved > steps.length ? 1 : saved;
  });
  const [userProfile, setUserProfile] = useState(null);
  // WhatsApp login gives us only a phone, so the account starts as "User 2393"
  // with a placeholder @wa.urbannook.in email. Such a member must type a real
  // name and email here, otherwise the placeholder lands on the courier label.
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberErrors, setMemberErrors] = useState({});
  const rawProfileName = String(userProfile?.userName || userProfile?.name || "").trim();
  const rawProfileEmail = String(userProfile?.email || "").trim();
  const needsName = !isGuest && !!userProfile && (!rawProfileName || /^User \d{4}$/.test(rawProfileName));
  const needsEmail = !isGuest && !!userProfile && (!rawProfileEmail || /@wa\.urbannook\.in$/i.test(rawProfileEmail));
  const profileName = needsName ? memberName.trim() : rawProfileName;
  const profileEmail = needsEmail ? memberEmail.trim().toLowerCase() : rawProfileEmail;
  const [isLoading, setIsLoading] = useState(true);
  const [address, setAddress] = useState(savedCheckout.current.address || "");
  const [pinCode, setPinCode] = useState(savedCheckout.current.pinCode || "");
  const [preciseDetails, setPreciseDetails] = useState(savedCheckout.current.preciseDetails || { landmark: "", flatNo: "" });
  const [addressForm, setAddressForm] = useState(savedCheckout.current.addressForm || null);
  const [savedAddress, setSavedAddress] = useState([]);
  const [currentAddressId, setCurrentAddressId] = useState(savedCheckout.current.currentAddressId || null);
  const [showAllAddresses, setShowAllAddresses] = useState(false);
  const [senderMobile, setSenderMobile] = useState(savedCheckout.current.senderMobile || "");
  const [isSavingMobile, setIsSavingMobile] = useState(false);
  const [useDifferentDeliveryContact, setUseDifferentDeliveryContact] = useState(false);
  const [deliveryMobile, setDeliveryMobile] = useState("");
  const [deliveryMobileErrors, setDeliveryMobileErrors] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(savedCheckout.current.appliedCoupon || null);
  const [pricingDetails, setPricingDetails] = useState({
    subtotal: cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0),
    shipping: null, // this will now store the full shippingInfo object
    discount: 0,
  });
  const [shippingError, setShippingError] = useState("");
  // "not_serviceable" = the API said no courier goes to this pincode; "temporary" = network / timeout / server hiccup.
  const [shippingErrorKind, setShippingErrorKind] = useState("temporary");
  const [shippingRetry, setShippingRetry] = useState(0); // bump to ask for the shipping rate again
  const [paymentMethod, setPaymentMethod] = useState("PREPAID"); // "PREPAID" | "COD"
  // A guest picks HOW to pay before filling anything in. Paying online hands
  // the whole job to Razorpay Magic - it collects contact and address in its
  // own modal - so the Contact and Address steps are skipped outright; asking
  // for the same details first and then again inside the modal is the worst of
  // both. COD has no such shortcut: its advance is 2x the live carrier rate,
  // which Magic cannot express, so it drops into the usual three steps.
  //   null    → not chosen yet
  //   EXPRESS → paying online, Magic owns the rest
  //   FORM    → the ordinary stepped flow
  // Deliberately NOT persisted. The choice belongs to one visit to checkout:
  // moving between steps keeps it (this component stays mounted), while
  // leaving for a product page and coming back asks again - that is a fresh
  // attempt, and someone who picked COD once must not be stuck with it for the
  // rest of the session with no way back to paying online.
  const [payChoice, setPayChoice] = useState(null);
  const [showCodSheet, setShowCodSheet] = useState(false); // COD breakdown popup
  // When the user taps "Pay Online" while still on COD, we must first flip to
  // PREPAID and let shipping re-calc settle BEFORE charging - otherwise the
  // amount could be stale (customer pays less → our loss). This queues the pay
  // and an effect fires it only once the amount is settled.
  const [pendingPay, setPendingPay] = useState(null); // null | "ONLINE" | "EXPRESS" (Magic, from the COD fee card)
  // Real ₹ a customer saves by paying online instead of COD = COD fee + (COD
  // carrier rate − prepaid carrier rate). Drives the "SAVE ₹X" nudge on the
  // Pay Online button and in the COD sheet.
  const [codSaving, setCodSaving] = useState(0);
  const [paymentError, setPaymentError] = useState(null);
  const [showRetry, setShowRetry] = useState(false);
  // Why the last payment attempt stopped (payment_cancelled | payment_failed | payment_error |
  // verify_failed) and its Razorpay order id - shown with the error as a call / WhatsApp help
  // line (component/support/CheckoutHelpLine.jsx), so only shoppers who tried to pay see it.
  const [payHelp, setPayHelp] = useState(null);
  // { razorpayOrderId, value } while the "what stopped you?" form is open after a Razorpay cancel.
  const [cancelFeedback, setCancelFeedback] = useState(null);
  // Razorpay's own words for the last failed attempt ({ orderId, message }): payment.failed fires while its modal is still
  // open, and the rescue sheet (shown when the shopper then closes that modal) says "didn't go through" instead of "cancelled".
  const lastPayFailRef = useRef(null);
  const [showMapModal, setShowMapModal] = useState(false);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [isApplyingOffer, setIsApplyingOffer] = useState(false);
  // Live campaign terms, so the block's own numbers and this page's discount
  // maths come from the same source as the coupon the server will validate.
  const { terms: offerTerms } = useOfferTerms();
  const [showMobileModal, setShowMobileModal] = useState(false);

  const [guestName, setGuestName] = useState(savedCheckout.current.guestName || "");
  const [guestEmail, setGuestEmail] = useState(savedCheckout.current.guestEmail || "");
  // Falls back to the number given to the offer popup: the visitor already
  // typed it on this site minutes ago, so asking again is a pointless step at
  // the exact point people drop. Anything they type here still wins, and the
  // helper re-validates the stored value before it is trusted.
  const [guestMobile, setGuestMobile] = useState(
    savedCheckout.current.guestMobile || getClaimedMobile(),
  );
  const [guestErrors, setGuestErrors] = useState({});
  // UI-only: mobile collapsible order-summary toggle (does not affect checkout logic)
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const { data: userProfileData, isLoading: profileLoading, refetch: refetchProfile } =
    useGetUserProfileQuery(undefined, { skip: isGuest });
  const { data: razorpayKeyData } = useGetRazorpayKeyQuery();
  const [createOrder, { isLoading: isOrderingAuth }] = useCreateOrderMutation();
  const [createGuestOrder, { isLoading: isOrderingGuest }] = useCreateGuestOrderMutation();
  const isOrdering = isGuest ? isOrderingGuest : isOrderingAuth;
  const [applyCouponMutation, { isLoading: isQuotingCart }] = useApplyCouponMutation();
  const [deleteAddressMutation] = useDeleteAddressMutation();
  const [updateCart] = useUpdateCartMutation();
  const [syncGuestCart] = useSyncGuestCartMutation();
  const [updateUserProfile] = useUpdateUserProfileMutation();
  const { data: savedAddressData, refetch: refetchAddresses } =
    useGetSavedAddressesQuery(undefined, { skip: isGuest });
  const [calculateShipping, { isLoading: isCalculatingShipping }] = useCalculateShippingMutation();
  const { data: freeShippingOfferData } = useGetFreeShippingOfferQuery();
  const { data: giftWrapOfferData } = useGetGiftWrapOfferQuery();
  useRetireGiftWrap(); // gift wrap is no longer offered: take an old pick off before paying
  // Promotion V2 - checkout-placement display (applied/qualifying offers
  // shown via PromotionBannerList below; also the source of truth for
  // "is free shipping REALLY eligible for these exact cart items", used by
  // the shipping-rate effect further down - see its own comment). Declared
  // early (before that effect) so it's already initialized wherever it's
  // referenced. Fetched only once address/pincode is in so pincode/state-
  // gated promotions can evaluate for real.
  const { currentData: checkoutPromotionsData, isFetching: isPricingPromotions } = useGetCheckoutPromotionsQuery(
    // paymentMethod: a "prepaid orders only" offer is priced for the method picked here, the same way the order is charged.
    { items: buildPromotionCartItems(cartItems), subtotal: cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0), customerType: isGuest ? 'guest' : 'registered', deliveryAddress: pinCode ? { pincode: pinCode } : undefined, couponCode: appliedCoupon || undefined, paymentMethod: paymentMethod === 'COD' ? 'COD' : 'PREPAID', appliedOffers },
    // Fetched on every step (not only Review & Pay): the order summary beside the
    // address/contact steps must already show the offer discount, or the customer sees
    // the full price until the last step.
    { skip: cartItems.length === 0 },
  );
  const checkoutPromotions = checkoutPromotionsData?.data?.promotions || [];
  // Same server-evaluated item discount preview shown in the cart. It is
  // subtracted from the raw/coupon subtotal for display only; order creation
  // independently applies the promotion when calculating the real charge.
  const ruleDiscountSavings = Number(checkoutPromotionsData?.data?.pricing?.savings) || 0;
  // ₹ that prepaid-only offers add when paying online instead of COD (server-computed).
  const prepaidOnlySavings = Number(checkoutPromotionsData?.data?.pricing?.prepaidOnlySavings) || 0;
  // Everything paying online saves vs COD: COD fee + delivery gap + prepaid-only offers.
  const onlineSaving = codSaving + prepaidOnlySavings;
  // A free_shipping promotion matched (admin can set one per product) - delivery
  // and the COD fee are free, exactly as the order will charge.
  const promoFreeShipping = !!checkoutPromotionsData?.data?.freeShipping;
  // Free shipping, same two signals as the server's freeShippingUnlocked: the
  // admin's cart-value threshold, or a free_shipping promotion. Either one
  // waives the COD fee too.
  const freeShippingOffer = freeShippingOfferData?.data;
  const freeShippingNow = promoFreeShipping || (
    !!freeShippingOffer?.isActive && (freeShippingOffer?.thresholdAmount || 0) > 0 &&
    cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0) - ruleDiscountSavings >= freeShippingOffer.thresholdAmount
  );
  const checkoutPriceLine = (item) => checkoutPromotionsData?.data?.pricing?.lines?.find((line) =>
    line.productId === String(item.productId || item.mongoId || item.id) &&
    (line.selectedVariant || 'N/A') === (item.selectedVariant || 'N/A'));

  // When user logs in mid-checkout (guest → auth), AUTH_STEPS has fewer steps.
  // Clamp currentStep so STEPS[currentStep-1] is never undefined.
  useEffect(() => {
    if (currentStep > STEPS.length) setCurrentStep(1);
  }, [isGuest]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isGuest) {
      fetchCsrfToken().catch((e) => console.warn("[Checkout] CSRF fetch failed:", e));
    }
  }, [isGuest]);

  // Persist checkout progress to sessionStorage on every relevant state change
  useEffect(() => {
    if (paymentCompletedRef.current) return;
    try {
      sessionStorage.setItem(CHECKOUT_STATE_KEY, JSON.stringify({
        currentStep,
        address,
        pinCode,
        preciseDetails,
        addressForm,
        currentAddressId,
        senderMobile,
        appliedCoupon,
        guestName,
        guestEmail,
        guestMobile,
      }));
    } catch (err) {
      console.error("[Checkout] Failed to save state to session storage:", err);
    }
  }, [currentStep, address, pinCode, preciseDetails, addressForm, currentAddressId, senderMobile, appliedCoupon, guestName, guestEmail, guestMobile]);

  // Holds a "fire this right now" function for whichever capture below has a
  // debounce timer pending - set right before the timer starts, cleared once
  // it actually fires. The unmount-effect and pagehide listener further down
  // use these to flush immediately if the user navigates away or closes the
  // tab BEFORE the debounce would have fired on its own, using `keepalive`
  // fetch (survives page teardown, unlike a normal fetch/RTK mutation call).
  const pendingGuestFlushRef = useRef(null);
  const pendingMobileFlushRef = useRef(null);

  // Guest abandoned-cart capture: as soon as a guest's Contact-step details
  // look valid (not on every keystroke - debounced ~1s after typing stops),
  // persist name/email/mobile + current cart to the server so this guest
  // shows up in the admin's abandoned-cart dashboard even if they never
  // reach Address/payment. Fires again on every relevant change so the row
  // stays current; harmless/no-op if nothing changed meaningfully. Never
  // blocks or surfaces errors - this is best-effort capture, not part of the
  // actual checkout flow.
  useEffect(() => {
    if (!isGuest || paymentCompletedRef.current) return;
    if (cartItems.length === 0) return;

    const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim());
    const mobileLooksValid = /^[6-9][0-9]{9}$/.test(guestMobile.trim());
    if (!emailLooksValid && !mobileLooksValid) return;

    const payload = {
      anonymousId: getAnonymousId(),
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim().toLowerCase(),
      guestMobile: guestMobile.trim(),
      items: cartItems.map((i) => ({
        productId: i.mongoId || i.id.split(":")[0],
        quantity: i.quantity,
        selectedVariant: (i.selectedVariant && i.selectedVariant !== "N/A") ? i.selectedVariant : (cartSelections[i.id]?.variant || "N/A"),
        image: i.image,
      })),
    };

    pendingGuestFlushRef.current = () => {
      try {
        fetch(`${getApiUrl()}/guest-cart/sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        });
      } catch { /* best-effort, never block navigation/unload */ }
    };

    const timer = setTimeout(() => {
      syncGuestCart(payload).catch(() => {});
      pendingGuestFlushRef.current = null;
    }, 1000);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, guestName, guestEmail, guestMobile, cartItems]);

  // Same capture gap for LOGGED-IN users: their typed mobile number only
  // ever saved to the profile inside handleStep1Next, i.e. only if they
  // clicked "Next" - someone who types it and abandons before that lost the
  // number entirely, which is exactly why some abandoned-cart rows for
  // members show an email but no phone. Debounced (~1s) so this doesn't
  // fire on every keystroke, and skipped entirely if it hasn't actually
  // changed from what's already on the profile.
  useEffect(() => {
    if (isGuest || paymentCompletedRef.current) return;
    if (!senderMobile) return;

    const m = stripCC(String(senderMobile));
    if (!validateMobile(m)) return;

    const existingMobile = String(userProfile?.mobileNumber || userProfile?.mobile || "");
    if (m === existingMobile) return;

    pendingMobileFlushRef.current = () => {
      try {
        const token = localStorage.getItem("authToken");
        fetch(`${getApiUrl()}/user/profile/update`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ mobileNumber: m }),
          keepalive: true,
          credentials: "include",
        });
      } catch { /* best-effort, never block navigation/unload */ }
    };

    const timer = setTimeout(() => {
      updateUserProfile({ mobileNumber: m }).unwrap().then(() => refetchProfile()).catch(() => {});
      pendingMobileFlushRef.current = null;
    }, 1000);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, senderMobile, userProfile]);

  // Safety net for BOTH captures above: if the user navigates to a different
  // route (unmounting this page) or closes/backgrounds the tab BEFORE a
  // pending debounce timer got to fire on its own, send it right now via
  // `keepalive` fetch instead of losing it - that's the whole point of the
  // refs above. `pagehide` covers tab close/refresh/backgrounding (a hard
  // teardown React never gets an unmount callback for); the empty-deps
  // cleanup covers an in-app route change away from /checkout.
  useEffect(() => {
    const flushAll = () => {
      pendingGuestFlushRef.current?.();
      pendingMobileFlushRef.current?.();
      pendingGuestFlushRef.current = null;
      pendingMobileFlushRef.current = null;
    };
    window.addEventListener("pagehide", flushAll);
    return () => {
      window.removeEventListener("pagehide", flushAll);
      flushAll();
    };
  }, []);

  // Dynamic Shipping Calculation - triggered by payment method change on Review page
  const calculateShippingRef = useRef(calculateShipping);
  useEffect(() => { calculateShippingRef.current = calculateShipping; }, [calculateShipping]);

  // Clear old shipping value immediately when payment method changes on review page,
  // so the pay button blocks until the fresh API response arrives
  useEffect(() => {
    if (currentStep === reviewStep && pinCode && pinCode.toString().length === 6) {
      setPricingDetails(prev => ({ ...prev, shipping: null }));
      setShippingError("");
    }
  }, [paymentMethod]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clear old shipping immediately when cart changes on review page (item added/removed/quantity changed).
  // Without this, Pay stays enabled briefly with stale shipping calculated for the old cart.
  // The shipping recalculation effect already reruns on cart changes - this just ensures
  // the Pay button is blocked during that async window.
  useEffect(() => {
    if (currentStep === reviewStep && pinCode && pinCode.toString().length === 6) {
      setPricingDetails(prev => ({ ...prev, shipping: null }));
      setShippingError("");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartItems.length, cartItems.reduce((s, i) => s + Number(i.quantity || 0), 0)]);

  useEffect(() => {
    // Run shipping calculation on Review page when address/pincode is available.
    // Also wait for the free-shipping config to finish loading first - without
    // this, the calc can run while freeShippingOfferData is still undefined,
    // compute eligibility as false, and never re-run once the config arrives
    // (it wasn't a dependency), leaving the wrong shipping amount stuck in the
    // UI even though the backend - which recomputes fresh at order-submission
    // time - applies free shipping correctly. Symptom: frontend shows a
    // charge, Razorpay/backend charges the correct (free) amount.
    if (
      currentStep !== reviewStep ||
      !pinCode ||
      pinCode.toString().length !== 6 ||
      cartItems.length === 0 ||
      freeShippingOfferData === undefined
    ) {
      return;
    }

    let cancelled = false;

    const fetchShippingRate = async () => {
      if (cancelled) return;

      try {
        const formattedCartItems = cartItems.map(item => ({
          productId: item.mongoId || item.id.split(':')[0],
          quant: item.quantity,
          price: item?.price,
          selectedVariant: item?.selectedVariant,
        }));

        // Fetch BOTH carrier rates so we can show the real prepaid-vs-COD
        // difference. COD returns a higher rate (carrier COD surcharge); the
        // selected method's result feeds the actual pricing below.
        const shipArgs = {
          deliveryPinCode: parseInt(pinCode, 10),
          cartItems: formattedCartItems,
          // delivery is a static ₹99 / ₹149 by what the customer pays for the products (after offers)
          cartValue: cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0) - ruleDiscountSavings,
        };
        const [prepaidRes, codRes] = await Promise.all([
          calculateShippingRef.current({ ...shipArgs, paymentType: "PREPAID" }).unwrap(),
          calculateShippingRef.current({ ...shipArgs, paymentType: "COD" }).unwrap(),
        ]);

        if (cancelled) return;

        const result = paymentMethod === "COD" ? codRes : prepaidRes;

        if (result.success && result.data) {
          const isFreeShippingEligible = freeShippingNow;
          // realAmount = actual carrier rate, always - this is what the COD
          // 2x-advance must be based on (matches the server's realShippingAmount).
          // amount = what the customer's total/display reflects - 0 when free
          // shipping applies. Keeping both on the object prevents the COD math
          // from silently inheriting the free-shipping zero.
          const realAmount = parseFloat(result.data.total_charges);
          const shippingAmount = isFreeShippingEligible ? 0 : realAmount;
          // Free shipping waives the COD fee too (server: computeOrderCharge).
          const codFeeQuoted = isFreeShippingEligible ? 0 : Number(codRes?.data?.codFee) || 0;
          setPricingDetails(prev => ({
            ...prev,
            shipping: { ...result.data, amount: shippingAmount, realAmount, codFee: paymentMethod === "COD" ? codFeeQuoted : 0 }
          }));
          setShippingError("");

          // Honest online-vs-COD saving = the COD fee + any extra delivery COD
          // charges. Free shipping zeroes both, so the badge hides.
          const prepaidReal = parseFloat(prepaidRes?.data?.total_charges);
          const codReal = parseFloat(codRes?.data?.total_charges);
          const deliveryGap = isFreeShippingEligible || !prepaidReal || !codReal
            ? 0
            : Math.max(0, Math.ceil(codReal) - Math.ceil(prepaidReal));
          setCodSaving(codFeeQuoted + deliveryGap);

          trackDeliveryCheck({ pincode: pinCode, serviceable: true, shippingAmount, placement: "checkout" });
        } else {
          setShippingError("Unable to calculate shipping.");
          setShippingErrorKind("temporary");
          setPricingDetails(prev => ({ ...prev, shipping: null }));
          trackDeliveryCheck({ pincode: pinCode, serviceable: false, errorReason: "no rate in response", placement: "checkout" });
        }
      } catch (error) {
        if (cancelled) return;
        console.error('[Shipping Calculation Failed]:', error);
        
        const errorMsg = error?.data?.message || error?.message || "";
        // Only PINCODE_NOT_SERVICEABLE means no courier goes there. Anything else (network, timeout, 5xx) must not
        // tell the shopper their pincode is not available: they get "Try again" instead.
        const notServiceable = error?.data?.data?.code === "PINCODE_NOT_SERVICEABLE" || /don't deliver/i.test(errorMsg);
        setShippingError(errorMsg || "Could not calculate shipping.");
        setShippingErrorKind(notServiceable ? "not_serviceable" : "temporary");
        setPricingDetails(prev => ({ ...prev, shipping: null }));
        trackDeliveryCheck({ pincode: pinCode, serviceable: false, errorReason: (errorMsg || (notServiceable ? "not serviceable" : "check failed")).slice(0, 160), placement: "checkout" });
      }
    };

    fetchShippingRate();
    return () => { cancelled = true; };
  }, [currentStep, reviewStep, pinCode, cartItems, paymentMethod, freeShippingOfferData, ruleDiscountSavings, freeShippingNow, shippingRetry]);

  useEffect(() => {
    if (savedAddressData?.success) {
      const addresses = savedAddressData.data?.extractingAddressFromAddressIds || [];
      const ids = savedAddressData.data?.addressId || [];
      setSavedAddress(addresses.map((addr, i) => ({ ...addr, addressId: ids[i], displayIndex: i })));
    }
  }, [savedAddressData]);

  useEffect(() => {
    if (cartItems.length > 0) cartLoadedRef.current = true;
    if (isGuest) {
      // For guests, cart is loaded from localStorage synchronously - if empty, redirect
      if (cartItems.length === 0 && cartLoadedRef.current && !paymentCompletedRef.current) navigate("/products");
      setIsLoading(false);
      return;
    }
    // For authenticated users, wait for both profile AND cart data to load before redirecting
    if (profileLoading) return; // Still loading profile/cart data
    if (!userProfileData) { refetchProfile(); return; }
    if (cartItems.length === 0 && cartLoadedRef.current && !paymentCompletedRef.current) {
      navigate("/products"); return;
    }
    if (userProfileData?.data) {
      setUserProfile(userProfileData.data?.data);
      setIsLoading(false);
    }
  }, [isGuest, isAuthenticated, cartItems.length, navigate, userProfileData, profileLoading, refetchProfile]);

  useEffect(() => {
    if (userProfile) {
      const profileAddress = userProfile.userAddress || userProfile.address || "";
      const profilePin     = userProfile.pinCode || userProfile.userPinCode || userProfile.pincode || "";
      const profileMobile  = userProfile.mobileNumber || userProfile.mobile || "";

      if (profileAddress && !address) setAddress(profileAddress);
      // Aggressively fill pincode if missing, even if address was partially restored
      if (profilePin && (!pinCode || pinCode.length < 6) && !addressManuallyResetRef.current) setPinCode(String(profilePin));
      if (profileMobile && !senderMobile) setSenderMobile(stripCC(String(profileMobile)));
      // Account with no mobile on file: the popup already collected one, so use
      // it rather than making them type it again (or hitting MobileNumberModal).
      else if (!profileMobile && !senderMobile) {
        const claimedMobile = getClaimedMobile();
        if (claimedMobile) setSenderMobile(claimedMobile);
      }
    }
  }, [userProfile, address, pinCode, senderMobile]);

  const cartItemsLength = cartItems?.length;
  // Coupon lookup args, shared with CheckoutCouponTickets so RTK serves both
  // from one request. The "Apply coupon" entry point only shows when at least
  // one coupon exists for this cart; with none, a code box just invites errors.
  const couponItems = useMemo(() => (cartItems || []).map((i) => ({ productId: i.mongoId || String(i.id).split(":")[0] })), [cartItems]);
  const { data: couponsRes } = useGetAvailableCouponsQuery({ userId: userProfile?.userId, items: couponItems });
  const hasCoupons = (couponsRes?.data || []).length > 0;
  const openCouponModal = hasCoupons ? () => setShowCouponModal(true) : undefined;
  // Payment method the server quotes the signed-in cart for (prepaid-only offers).
  const quoteMethod = paymentMethod === 'COD' ? 'COD' : 'PREPAID';
  const cartTotalAmount =
    cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0) - ruleDiscountSavings;
  const userEmail = userProfile?.email;

  useEffect(() => {
    if (isGuest) {
      // Only sync subtotal - discount is managed by handleGuestCouponApplied/Removed
      // Do NOT reset discount here: this effect re-runs when appliedCoupon changes,
      // which would wipe the discount set by handleGuestCouponApplied.
      setPricingDetails(prev => ({ ...prev, subtotal: cartTotalAmount }));
      return;
    }
    const fetchPricing = async () => {
      if (!cartItemsLength) return;
      try {
        const r = await applyCouponMutation({ couponCode: appliedCoupon || null, email: userEmail, paymentMethod: quoteMethod, appliedOffers }).unwrap();
        // r.data.summary.subtotal is the server's own cart quote, which is already
        // net of product-level offers (getCartService evaluates them), and the coupon
        // discount is taken off that same figure - so it is used as is. Subtracting
        // ruleDiscountSavings again would take the offer off twice.
        if (r.success && r.data?.summary)
          setPricingDetails(prev => ({ ...prev, subtotal: r.data.summary.subtotal || 0, discount: r.data.summary.discount || 0 }));
      } catch (err) {
        if (err?.data?.statusCode === 400 && appliedCoupon) {
          setAppliedCoupon(null);
          try {
            const r2 = await applyCouponMutation({ couponCode: null, email: userEmail, paymentMethod: quoteMethod, appliedOffers }).unwrap();
            if (r2.success && r2.data?.summary)
              setPricingDetails(prev => ({ ...prev, subtotal: r2.data.summary.subtotal || 0, discount: r2.data.summary.discount || 0 }));
          } catch {
            // Keep the cart's last known quote until the next successful sync.
          }
        }
      }
    };
    fetchPricing();
  }, [cartItemsLength, cartTotalAmount, applyCouponMutation, appliedCoupon, userEmail, isGuest, quoteMethod, appliedOffers]);

  // Fire begin_checkout ONCE per checkout. React Router remounts this page on
  // navigate-away-and-back, and the Redux cart hydrates asynchronously AFTER mount,
  // so a []-deps effect either double-fires or misses on refresh/deep-link. Gate on
  // a ref (per-mount) + a sessionStorage flag (survives remounts) and depend on the
  // cart so it fires the moment items hydrate. The flag is cleared on purchase.
  const beginCheckoutFiredRef = useRef(false);
  useEffect(() => {
    if (
      cartItems.length > 0 &&
      !beginCheckoutFiredRef.current &&
      !sessionStorage.getItem("un_begin_checkout_fired")
    ) {
      beginCheckoutFiredRef.current = true;
      trackBeginCheckout({
        items: cartItems.map((i) => ({ itemId: i.mongoId || i.id, sku: i.sku, itemName: i.name, itemVariant: i.selectedVariant || "N/A", price: i.price, quantity: i.quantity })),
        value: pricingDetails.subtotal,
      });
      sessionStorage.setItem("un_begin_checkout_fired", "1");
    }
  }, [cartItems.length, pricingDetails.subtotal]); // eslint-disable-line react-hooks/exhaustive-deps -- length-based trigger is intentional

  const validateMobile = (m) => /^[6-9][0-9]{9}$/.test(String(m).trim());
  const stripCC = (m) => {
    const t = String(m || "").trim();
    if (t.startsWith("+91")) return t.substring(3);
    if (t.startsWith("91") && t.length === 12) return t.substring(2);
    return t;
  };
  const goToStep = (n) => { setCurrentStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const buildTrackItems = () =>
    cartItems.map((i) => ({ itemId: i.mongoId || i.id, sku: i.sku, itemName: i.name, itemVariant: i.selectedVariant || "N/A", price: i.price, quantity: i.quantity }));

  const loadRazorpay = () =>
    new Promise((res) => {
      if (window.Razorpay) return res(true);
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => res(true); s.onerror = () => res(false);
      document.body.appendChild(s);
    });

  /* ── Razorpay Magic Checkout (1CC) ──────────────────────────────────────
     Magic collects the address, applies coupons and rates shipping inside its
     own modal, so on this path our address step is skipped and the address
     comes back on the order via the webhook.

     PREPAID only - COD keeps the existing flow with its 2x-shipping advance,
     which Magic's dashboard-configured COD advance cannot reproduce.

     The server must agree: it only treats an order as Magic when
     MAGIC_CHECKOUT_ENABLED is on AND the request carries `magic: true`.

     Magic runs on the EXPRESS path only - the one where the customer chose to
     pay online before any form, so nothing has been collected yet. Anyone who
     has already given us contact and address goes through the ordinary flow:
     Magic's whole value is collecting those itself, and opening it on top of a
     filled form only asks the same questions twice and discards what they
     typed. That applies to signed-in customers as much as to guests. */
  const magicEnabled =
    config.features.enableMagicCheckout &&
    paymentMethod !== "COD" &&
    payChoice === "EXPRESS";

  // Razorpay sometimes closes its modal without calling `handler` even though
  // the money went through (UPI intent / app switch on mobile). Before telling
  // the customer "cancelled", ask the server - it checks Razorpay directly.
  const handleModalDismiss = async (rpOrderId, value) => {
    if (paymentCompletedRef.current) return;
    try {
      const token = localStorage.getItem("authToken");
      const res = await fetch(`${getApiUrl()}/user/order/status/${rpOrderId}`, {
        credentials: "include",
        headers: { ...(token && { Authorization: `Bearer ${token}` }) },
      });
      const status = (await res.json())?.data?.status;
      if (status === "PAID" || status === "PROCESSING") {
        paymentCompletedRef.current = true;
        navigate(`/payment-processing/${rpOrderId}`);
        return;
      }
    } catch { /* fall through to the cancelled message */ }
    trackPaymentModalDismissed({ orderId: rpOrderId, value });
    setPaymentError("Payment cancelled. Your cart is safe.");
    setPayHelp({ reason: "payment_cancelled", orderId: rpOrderId });
    setShowRetry(true);
    const f = lastPayFailRef.current;
    lastPayFailRef.current = null;
    setCancelFeedback({ razorpayOrderId: rpOrderId, value, failedMessage: f && f.orderId === rpOrderId ? f.message : "" });
  };

  // Extra checkout.js options that switch the modal into Magic. Note this is a
  // CHECKOUT option - the order itself is made a Magic order by its line_items.
  //
  // Driven by what the SERVER says it built, not by our own flag: the server
  // has its own MAGIC_CHECKOUT_ENABLED and a guests-only rollout switch, so it
  // can decline Magic for an order we asked to be Magic. Opening the 1CC modal
  // on an order that carries no line_items strands the customer in a checkout
  // that cannot complete.
  const magicCheckoutOptions = (orderResult) =>
    (orderResult?.data?.magic ?? orderResult?.magic ?? false)
      ? { one_click_checkout: true, show_coupons: true }
      : {};

  const handleAddressConfirm = (suggestion, addressId, deliveryAddressFull) => {
    addressManuallyResetRef.current = false;
    setAddress(deliveryAddressFull || suggestion.formattedAddress);
    setPinCode(String(suggestion.pinCode || ""));
    setCurrentAddressId(addressId);
    setPreciseDetails({ landmark: suggestion.landmark || "", flatNo: suggestion.flatNo || "" });
    setAddressForm({
      ...(suggestion.form || {}),
      lat: suggestion.lat,
      long: suggestion.long,
      placeId: suggestion.placeId,
      formattedAddress: suggestion.formattedAddress,
      city: suggestion.city,
      state: suggestion.state,
      pinCode: suggestion.pinCode,
    });
    cacheAddressForCapi({ zip: suggestion.pinCode, city: suggestion.city, state: suggestion.state });
    if (!isGuest) refetchAddresses();
    goToStep(reviewStep);
  };

  const handleResetAddress = () => {
    addressManuallyResetRef.current = true;
    setAddress("");
    setPinCode("");
    setPreciseDetails({ landmark: "", flatNo: "" });
    setCurrentAddressId(null);
    setAddressForm(null);
    setPricingDetails(prev => ({ ...prev, shipping: null }));
    showNotification("Address cleared", "info");
    if (currentStep !== addressStep) goToStep(addressStep);
    setShowMapModal(true);
  };

  const selectSavedAddress = (addr) => {
    addressManuallyResetRef.current = false;
    setAddress(addr.deliveryAddressFull || addr.formattedAddress);
    setPinCode(String(addr.pinCode || ""));
    setCurrentAddressId(addr.addressId);
    setPreciseDetails({ landmark: addr.landmark || "", flatNo: addr.flatOrFloorNumber || "" });
    setAddressForm({
      buildingName: addr.buildingName || "",
      street: addr.street || "",
      floor: addr.floor || "",
      tower: addr.tower || "",
      landmark: addr.landmark || "",
      city: addr.city || "",
      state: addr.state || "",
      pinCode: addr.pinCode || "",
      fullName: addr.fullName || "",
      mobileNumber: addr.mobileNumber || "",
      lat: addr.location?.coordinates?.[1] || addr.lat || 0,
      long: addr.location?.coordinates?.[0] || addr.long || 0,
      placeId: addr.placeId || "N/A",
      formattedAddress: addr.formattedAddress || addr.deliveryAddressFull
    });
    cacheAddressForCapi({ zip: addr.pinCode, city: addr.city, state: addr.state });
    showNotification("Address selected", "success");
  };

  const handleDeleteAddress = async (addressId) => {
    if (!addressId) return;
    try {
      await deleteAddressMutation(addressId).unwrap();
      setSavedAddress((p) => p.filter((a) => a?.addressId !== addressId));
      if (currentAddressId === addressId) handleResetAddress();
      showNotification("Address deleted", "success");
      refetchAddresses();
    } catch (e) { showNotification(e.data?.message || "Failed to delete", "error"); }
  };

  const handleRemoveItem = async (productId, selectedVariant) => {
    const v = selectedVariant || "N/A";
    if (isGuest) { dispatch(removeItem({ id: productId, selectedVariant: v })); return; }
    try {
      const item = cartItems.find((i) => i.id === productId && (i.selectedVariant || "N/A") === v);
      await updateCart({ productId: item?.mongoId || productId, quantity: 1, action: "remove", variant: v, image: item?.image || "" }).unwrap();
      if (cartItems.length === 1) navigate("/products");
    } catch (e) { showNotification(e?.data?.message || "Failed to remove item", "error"); }
  };

  const handleSaveMobileNumber = async (mobileNumber) => {
    const m = stripCC(mobileNumber);
    if (!m) throw "Please enter a mobile number";
    if (!validateMobile(m)) throw "Mobile number must be exactly 10 digits";
    setIsSavingMobile(true);
    try {
      const r = await updateUserProfile({ mobileNumber: m }).unwrap();
      if (r.success) { setSenderMobile(m); showNotification("Mobile saved!", "success"); refetchProfile(); }
      else throw r.message || "Failed to save";
    } catch (e) { throw e?.data?.message || e?.message || e || "Failed to save."; }
    finally { setIsSavingMobile(false); }
  };

  const handleCouponApplied = async (couponData) => {
    try {
      const r = await applyCouponMutation({ couponCode: couponData.code, email: userEmail, paymentMethod: quoteMethod, appliedOffers }).unwrap();
      if (r.success && r.data?.summary) {
        setAppliedCoupon(couponData.code);
        setPricingDetails(prev => ({ ...prev, subtotal: r.data.summary.subtotal || 0, discount: r.data.summary.discount || 0 })); // already net of offers - see fetchPricing
        showNotification(r.message || "Coupon applied!", "success");
        setShowCouponModal(false);
        trackApplyCoupon({ coupon: couponData.code, discount: r.data.summary.discount || 0, status: "success", isGuest });
      }
    } catch (e) {
      trackApplyCoupon({ coupon: couponData.code, status: "failed", errorType: e?.data?.message || "apply_failed", isGuest });
      showNotification(e?.data?.message || "Failed to apply coupon", "error");
    }
  };

  const handleGuestCouponApplied = (couponData) => {
    setAppliedCoupon(couponData.code);
    setPricingDetails(prev => ({ ...prev, discount: couponData.discount || 0 }));
    setShowCouponModal(false);
    trackApplyCoupon({ coupon: couponData.code, discount: couponData.discount || 0, status: "success", isGuest: true });
  };

  // One-tap apply for the offer block at the top of the page. Routes into the
  // same two handlers the coupon sheet uses, so there is exactly one place that
  // applies a coupon for guests and one for members.
  //
  // Guarded twice against applying the same offer more than once: `appliedCoupon`
  // blocks a second coupon outright (this cart holds one at a time) and
  // `isApplyingOffer` swallows a double-tap while the first is still in flight.
  const handleApplyOfferCode = async (code) => {
    if (!code || appliedCoupon || isApplyingOffer) return;
    setIsApplyingOffer(true);
    try {
      if (isGuest) {
        const subtotal = cartTotalAmount;
        const minCart = offerTerms.minCartValue || 0;
        if (subtotal < minCart) {
          trackApplyCoupon({ coupon: code, status: "failed", errorType: "min_cart_not_met", isGuest: true });
          showNotification(
            `Add ₹${(minCart - subtotal).toLocaleString()} more to use ${code} (min order ₹${minCart.toLocaleString()})`,
            "error",
          );
          return;
        }
        const discount = calcLocalDiscount(offerTerms, subtotal);
        if (discount <= 0) {
          trackApplyCoupon({ coupon: code, status: "failed", errorType: "no_discount", isGuest: true });
          showNotification("This coupon gives no discount on your current cart", "error");
          return;
        }
        handleGuestCouponApplied({ code, discount });
        showNotification(`Coupon applied! You save ₹${discount.toLocaleString()}`, "success");
      } else {
        // Runs the server apply and its own notifications/state.
        await handleCouponApplied({ code });
      }
    } finally {
      setIsApplyingOffer(false);
    }
  };

  // A coupon is applied only when the shopper taps Apply (cart, coupon sheet or the pay screen) - never automatically.

  // Guests' discounts are worked out on this page, so a cart that shrinks below
  // the minimum would keep showing a discount the server then refuses - and the
  // order would fail at "Pay". Keep the offer code honest as the cart changes.
  useEffect(() => {
    if (!isGuest || !appliedCoupon || appliedCoupon !== offerTerms.couponCode) return;
    const minCart = offerTerms.minCartValue || 0;
    const discount = cartTotalAmount >= minCart ? calcLocalDiscount(offerTerms, cartTotalAmount) : 0;
    if (discount > 0) {
      setPricingDetails((prev) => (prev.discount === discount ? prev : { ...prev, discount }));
      return;
    }
    setAppliedCoupon(null);
    setPricingDetails((prev) => ({ ...prev, discount: 0 }));
    showNotification(
      `${appliedCoupon} removed - add ₹${Math.max(0, minCart - cartTotalAmount).toLocaleString()} more to use it (min order ₹${minCart.toLocaleString()})`,
      "error",
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, appliedCoupon, cartTotalAmount, offerTerms]);

  // A guest's coupon is priced here, once, when it is applied - the code survives a reload or a trip back to the cart,
  // its amount does not. Re-check it whenever the cart changes (see useGuestCouponSync): real worth, or removed with a reason.
  const [lookupGuestCoupon] = useLookupCouponMutation();
  useGuestCouponSync({
    enabled: Boolean(isGuest && appliedCoupon && appliedCoupon !== offerTerms.couponCode && cartItemsLength),
    code: appliedCoupon,
    cartTotal: cartTotalAmount,
    items: couponItems,
    email: guestEmail,
    mobile: guestMobile,
    lookup: lookupGuestCoupon,
    onValid: (discount) => setPricingDetails((prev) => (prev.discount === discount ? prev : { ...prev, discount })),
    onInvalid: (reason) => {
      setAppliedCoupon(null);
      setPricingDetails((prev) => ({ ...prev, discount: 0 }));
      showNotification(`${appliedCoupon} removed - it ${reason}`, "error");
    },
  });

  const handleCouponRemoved = async () => {
    try {
      const r = await applyCouponMutation({ couponCode: null, email: userEmail, paymentMethod: quoteMethod, appliedOffers }).unwrap();
      if (r.success && r.data?.summary) {
        trackRemoveCoupon({ coupon: appliedCoupon, isGuest });
        setAppliedCoupon(null);
        setPricingDetails(prev => ({ ...prev, subtotal: r.data.summary.subtotal || 0, discount: r.data.summary.discount || 0 })); // already net of offers - see fetchPricing
        showNotification("Coupon removed", "success");
      }
    } catch (e) { showNotification(e?.data?.message || "Failed to remove coupon", "error"); }
  };

  const handleGuestCouponRemoved = () => {
    trackRemoveCoupon({ coupon: appliedCoupon, isGuest: true });
    setAppliedCoupon(null);
    setPricingDetails(prev => ({ ...prev, discount: 0 }));
    showNotification("Coupon removed", "success");
  };

  const handleStep1Next = () => {
    if (isGuest) {
      const errors = {};
      if (!guestName.trim()) errors.name = "Full name is required";
      if (!guestEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) errors.email = "Valid email is required";
      if (!/^[6-9][0-9]{9}$/.test(guestMobile.trim())) errors.mobile = "Enter a valid 10-digit mobile number (must start with 6-9)";
      if (Object.keys(errors).length) { setGuestErrors(errors); return; }
      setGuestErrors({});
    } else {
      const errors = {};
      if (needsName && !memberName.trim()) errors.name = "Full name is required";
      if (needsEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(memberEmail.trim())) errors.email = "Valid email is required";
      if (Object.keys(errors).length) { setMemberErrors(errors); return; }
      setMemberErrors({});
      const m = stripCC(String(senderMobile || ""));
      if (!m || !validateMobile(m)) { showNotification("Please enter a valid 10-digit Indian mobile number", "error"); return; }
      // Save the real name now; the email is copied over by the order's
      // profile backfill, which also handles an address owned by another account
      if (needsName) {
        updateUserProfile({ name: memberName.trim() }).unwrap().then(() => refetchProfile()).catch(() => {});
      }
      // Save mobile to profile if it changed
      const existingMobile = String(userProfile?.mobileNumber || userProfile?.mobile || "");
      if (m !== existingMobile) {
        updateUserProfile({ mobileNumber: m }).unwrap().then(() => refetchProfile()).catch(() => {});
      }
    }
    trackCheckoutStep({ step: 1, stepLabel: "contact", isGuest });
    goToStep(addressStep);
  };

  const handleStep2Next = async () => {
    const addr = String(address || "").trim();
    const pin = String(pinCode || "").trim();

    if (!addr) {
      showNotification("Please enter a delivery address", "error");
      return;
    }

    if (!pin || pin.length < 6) {
      showNotification(pin ? "Pincode must be at least 6 digits" : "Please enter your pincode", "error");
      if (addr) setShowMapModal(true);
      return;
    }

    trackAddShippingInfo({
      items: buildTrackItems(),
      value: pricingDetails.subtotal,
      shipping: shippingAmount,
      pincode: pin,
      step: "address",
      isGuest,
    });
    trackCheckoutStep({ step: 2, stepLabel: "address", isGuest });
    goToStep(reviewStep);
  };

  /**
   * @param {{forceMagic?: boolean}} opts
   *   `forceMagic` exists because the express button sets payChoice and pays in
   *   the same tick: React has not re-rendered yet, so `magicEnabled` below is
   *   still computed from the OLD payChoice and the order goes out as a plain
   *   one. The server then demands the name and address the express path never
   *   collected, and the first tap fails while the second - after the state has
   *   landed - succeeds. The caller knows what it chose, so it says so.
   */
  const handlePayment = async (opts = {}) => {
    const useMagic = opts.forceMagic ?? magicEnabled;
    setPaymentError(null);
    {
      const buyerName = (isGuest ? guestName : profileName).trim();
      setMetaAdvancedMatching({
        email: isGuest ? guestEmail.trim() : profileEmail,
        phone: isGuest ? guestMobile.trim() : stripCC(String(senderMobile || "")),
        firstName: buyerName.split(" ")[0],
        lastName: buyerName.split(" ").slice(1).join(" "),
        userId: isGuest ? getAnonymousId() : (userProfile?.userId || userProfile?._id || getAnonymousId()),
      });
    }

    trackCheckoutStep({ step: currentStep, stepLabel: "payment", isGuest });
    trackAddPaymentInfo({ items: buildTrackItems(), value: totalToPay, paymentMethod, isGuest });

    if (isGuest) {
      try {
        const orderResult = await createGuestOrder({
          items: cartItems.map((i) => ({
            productId: i.mongoId || i.id.split(":")[0], quantity: i.quantity,
            variant: (i.selectedVariant && i.selectedVariant !== "N/A") ? i.selectedVariant : (cartSelections[i.id]?.variant || "N/A"),
            ...(i.sku ? { sku: i.sku } : {}), // stable variant id: the server matches it before the name
          })),
          guestInfo: { name: guestName.trim(), email: guestEmail.trim().toLowerCase(), mobile: guestMobile.trim() },
          deliveryAddress: {
            formattedAddress: address, deliveryAddressFull: address,
            pinCode: pinCode ? parseInt(pinCode, 10) : null,
            landmark: preciseDetails.landmark, flatOrFloorNumber: preciseDetails.flatNo,
            lat: addressForm?.lat || 0,
            long: addressForm?.long || 0,
          },
          paymentMethod,
          magic: useMagic, // server skips address/shipping and sends line_items
        claimedGifts, // free gifts the shopper explicitly claimed; the server re-validates each one
        appliedOffers, // offers the shopper applied (admin applyMode "manual"); the server re-checks eligibility
          ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
          // Guests have no server-side cart to read this from - the boolean
          // intent has to come from the request. Price is still never
          // trusted from here; the server re-prices from the live offer
          // config (see rp.payment.controller.js).
          giftWrap: giftWrapSelected,
          giftWrapNoteOptions: giftWrapNoteOptions,
          ...getFbCookies(), // _fbp / _fbc → stored on order for CAPI match quality
          anonymousId: getAnonymousId(), // fallback externalId for guest CAPI
          ...getGaIds(), // GA4 client/session id → webhook fallback purchase joins the same GA4 session
          attribution: getOrderAttribution(), // where this shopper came from → order.attribution
        }).unwrap();

        trackOrderCreated({
          orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId,
          userType: "guest",
          paymentMethod: orderResult.data?.paymentMethod || paymentMethod,
        });

        if (!await loadRazorpay()) { showNotification("Could not load payment.", "error"); return; }
        const isCODOrder = orderResult.data?.paymentMethod === "COD";
        const rp = new window.Razorpay({
          key: razorpayKeyData?.data,
          amount: orderResult.data?.amount || orderResult.amount,
          currency: "INR", name: "Urban Nook",
          description: isCODOrder ? "COD Advance - Urban Nook" : "Purchase from Urban Nook",
          image: "/assets/logo.webp",
          order_id: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId,
          handler: (response) => {
            paymentCompletedRef.current = true;
            trackPurchase({
              transactionId: response.razorpay_order_id,
              eventId: orderResult.data?.orderId, // dedup key - matches server CAPI event_id
              value: totalToPay, shipping: pricingDetails.shipping, tax: 0,
              paymentMethod,
              // Feed buyer PII to the browser Purchase pixel (guest = no prior login → boosts web EMQ)
              email: guestEmail.trim(), phone: guestMobile.trim(), name: guestName.trim(), externalId: getAnonymousId(),
              items: cartItems.map((i) => ({ itemId: i.mongoId || i.id, sku: i.sku, itemName: i.name, itemVariant: i.selectedVariant || "N/A", price: i.price, quantity: i.quantity })),
            });
            dispatch(clearCart());
            localStorage.removeItem("guestCart"); localStorage.removeItem("guestId");
            sessionStorage.removeItem(CHECKOUT_STATE_KEY);
            sessionStorage.removeItem("un_begin_checkout_fired"); // allow begin_checkout again for the next order
            navigate(`/payment-processing/${response.razorpay_order_id}`);
          },
          prefill: { name: guestName.trim(), email: guestEmail.trim(), contact: guestMobile.trim() },
          ...magicCheckoutOptions(orderResult),
          notes: { address, pinCode }, theme: { color: "#E63329" },
          modal: { ondismiss: () => { handleModalDismiss(orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId, totalToPay); }, escape: false, confirm_close: true },
        });
        rp.on("payment.failed", (r) => {
          trackPaymentFailed({ errorCode: r.error?.code, errorDescription: r.error?.description, paymentMethod, value: totalToPay, orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId });
          setPaymentError(r.error.description || "Payment failed. Please try again.");
          lastPayFailRef.current = { orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId, message: r.error?.description || "The payment did not go through." };
          setPayHelp({ reason: "payment_failed", orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId });
          setShowRetry(true);
        });
        rp.open();
      } catch (e) {
        if (handleGiftClaimError(e)) return;
        const msg = e?.data?.message || e?.message || "Failed to initialize payment.";
        showNotification(msg, "error"); setPaymentError(msg); setShowRetry(true); setPayHelp({ reason: "payment_error" });
        // Express skipped our forms on the promise that Magic would collect
        // everything. If the server declined it, the order has no address and
        // this rejection is the only signal we get - put the steps back rather
        // than leaving the customer on a screen that cannot succeed.
        if (payChoice === "EXPRESS" || opts.forceMagic) { setPayChoice("FORM"); goToStep(1); } // payChoice is the pre-tap value in this closure, so the express button's forceMagic must count too
      }
      return;
    }

    const senderMobileStr = stripCC(String(senderMobile || ""));
    // Express skipped these screens on purpose - Magic collects the number and
    // the address in its own modal, and the server skips the same checks for a
    // Magic order. Demanding them here would block the very path that exists
    // to avoid asking.
    if (!useMagic && (!profileName || !profileEmail)) { showNotification("Please enter your full name and email", "error"); goToStep(contactStep); return; }
    if (!useMagic && (!senderMobileStr || !validateMobile(senderMobileStr))) { showNotification("Please enter a valid mobile number", "error"); goToStep(contactStep); return; }
    const deliveryMobileStr = stripCC(String(deliveryMobile || ""));
    if (useDifferentDeliveryContact && deliveryMobileStr && !validateMobile(deliveryMobileStr)) {
      showNotification("Please enter a valid delivery contact", "error"); return;
    }
    if (!useMagic && !address.trim()) { showNotification("Please select a delivery address", "error"); return; }
    try {
      const selectedFullAddr = savedAddress.find((a) => a.addressId === currentAddressId);
      const orderResult = await createOrder({
        items: cartItems.map((i) => ({
          productId: i.mongoId || i.id.split(":")[0], quantity: i.quantity,
          variant: (i.selectedVariant && i.selectedVariant !== "N/A") ? i.selectedVariant : (cartSelections[i.id]?.variant || "N/A"),
          ...(i.sku ? { sku: i.sku } : {}), // stable variant id: the server matches it before the name
        })),
        senderMobile: senderMobileStr, userEmail: profileEmail,
        receiverMobile: useDifferentDeliveryContact && deliveryMobileStr ? deliveryMobileStr : senderMobileStr,
        addressId: currentAddressId,
        deliveryAddress: {
          addressId: currentAddressId, fullName: profileName,
          mobileNumber: useDifferentDeliveryContact && deliveryMobileStr ? deliveryMobileStr : senderMobileStr,
          formattedAddress: address, deliveryAddressFull: address,
          pinCode: pinCode ? parseInt(pinCode, 10) : null,
          landmark: preciseDetails.landmark, flatOrFloorNumber: preciseDetails.flatNo,
          lat: selectedFullAddr?.location?.coordinates?.[1] || selectedFullAddr?.lat || 0,
          long: selectedFullAddr?.location?.coordinates?.[0] || selectedFullAddr?.long || 0,
        },
        paymentMethod,
        magic: useMagic, // server skips address/shipping and sends line_items
        claimedGifts, // free gifts the shopper explicitly claimed; the server re-validates each one
        appliedOffers, // offers the shopper applied (admin applyMode "manual"); the server re-checks eligibility
        ...getFbCookies(), // _fbp / _fbc → stored on order for CAPI match quality
        anonymousId: getAnonymousId(), // links the order to this device's visits (Order Journey)
        ...getGaIds(), // GA4 client/session id → webhook fallback purchase joins the same GA4 session
        attribution: getOrderAttribution(), // where this shopper came from → order.attribution
      }).unwrap();

      trackOrderCreated({
        orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId || orderResult.id,
        userType: "user",
        paymentMethod: orderResult.data?.paymentMethod || paymentMethod,
      });

      if (!await loadRazorpay()) { showNotification("Could not load payment.", "error"); return; }
      const isCODOrder = orderResult.data?.paymentMethod === "COD";
      const rp = new window.Razorpay({
        key: razorpayKeyData?.data,
        amount: orderResult.data?.amount || orderResult.amount,
        currency: "INR", name: "Urban Nook",
        description: isCODOrder ? "COD Advance - Urban Nook" : "Purchase from Urban Nook",
        image: "/assets/logo.webp",
        order_id: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId || orderResult.id,
        handler: async (response) => {
          paymentCompletedRef.current = true;
          try {
            trackPurchase({
              transactionId: response.razorpay_order_id,
              eventId: orderResult.data?.orderId, // dedup key - matches server CAPI event_id
              value: totalToPay, shipping: pricingDetails.shipping, tax: 0,
              paymentMethod,
              // Feed buyer PII to the browser Purchase pixel → boosts web EMQ (phone esp.)
              email: profileEmail, phone: senderMobileStr, name: profileName, externalId: userProfile?.userId || userProfile?._id || getAnonymousId(),
              items: cartItems.map((i) => ({ itemId: i.mongoId || i.id, sku: i.sku, itemName: i.name, itemVariant: i.selectedVariant || "N/A", price: i.price, quantity: i.quantity })),
            });
            sessionStorage.removeItem(CHECKOUT_STATE_KEY);
            sessionStorage.removeItem("un_begin_checkout_fired"); // allow begin_checkout again for the next order
            navigate(`/payment-processing/${response.razorpay_order_id}`);
          } catch {
            setPaymentError("Payment verification failed. Contact support if amount was debited.");
            setPayHelp({ reason: "verify_failed", orderId: response.razorpay_order_id });
          }
        },
        prefill: { name: profileName, email: profileEmail, contact: senderMobileStr },
        ...magicCheckoutOptions(orderResult),
        notes: { address, pinCode }, theme: { color: "#E63329" },
        modal: { ondismiss: () => { handleModalDismiss(orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId || orderResult.id, totalToPay); }, escape: false, confirm_close: true },
      });
      rp.on("payment.failed", (r) => {
        trackPaymentFailed({ errorCode: r.error?.code, errorDescription: r.error?.description, paymentMethod, value: totalToPay, orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId || orderResult.id });
        setPaymentError(r.error.description || "Payment failed. Please try again.");
        lastPayFailRef.current = { orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId || orderResult.id, message: r.error?.description || "The payment did not go through." };
        setPayHelp({ reason: "payment_failed", orderId: orderResult.data?.razorpayOrderId || orderResult.razorpayOrderId || orderResult.id });
        setShowRetry(true);
      });
      rp.open();
    } catch (e) {
      if (handleGiftClaimError(e)) return;
      const msg = e?.data?.message || e?.message || "Failed to initialize payment.";
      showNotification(msg, "error"); setPaymentError(msg); setShowRetry(true); setPayHelp({ reason: "payment_error" });
      // Express skipped the forms expecting Magic to collect everything. If the
      // server declined it, the order has no address and this is the only
      // signal we get - put the steps back.
      if (payChoice === "EXPRESS" || opts.forceMagic) { setPayChoice("FORM"); goToStep(1); } // payChoice is the pre-tap value in this closure, so the express button's forceMagic must count too
    }
  };

  const shippingAmount = typeof pricingDetails.shipping === "number"
    ? pricingDetails.shipping
    : (pricingDetails.shipping?.amount ?? 0);
  // Real carrier rate - COD's 2x advance must be based on this, never on
  // `shippingAmount` above (which is 0 when free shipping applies).
  const realShippingAmount = typeof pricingDetails.shipping === "number"
    ? pricingDetails.shipping
    : (pricingDetails.shipping?.realAmount ?? pricingDetails.shipping?.amount ?? 0);
  // Gift wrap - added on top of subtotal, same as the server's finalAmount
  // formula (subtotal + giftWrap + shipping − discount). Qty auto-scales with
  // total ELIGIBLE UNITS in the cart - 2x the same eligible product is 2
  // gift wraps, not 1 - mirroring rp.payment.controller.js exactly.
  const giftWrapOffer = giftWrapOfferData?.data;
  const giftWrapIds = giftWrapOffer?.eligibleProductIds;
  const giftWrapEligibleCount = cartItems.reduce(
    (sum, i) => (i.giftWrapEligible || giftWrapIds?.includes(String(i.mongoId || i.id)) ? sum + (Number(i.quantity) || 0) : sum),
    0,
  );
  const giftWrapAmount =
    giftWrapSelected && giftWrapOffer?.isActive
      ? (Number(giftWrapOffer.price) || 0) * giftWrapEligibleCount
      : 0;
  // The server refuses an order whose claimed free gift is no longer valid (offer ended, cart changed,
  // out of stock). Drop exactly those claims and tell the shopper - nothing is silently charged or dropped.
  const handleGiftClaimError = (e) => {
    const data = e?.data?.data;
    if (data?.code !== "GIFT_CLAIM_INVALID") return false;
    dispatch(pruneGiftClaims((data.rejected || []).map((r) => r.key)));
    showNotification(e?.data?.message || "A free gift you claimed is no longer available. Please review your cart.", "error");
    setShowRetry(false);
    return true;
  };

  // The COD fee comes on the COD shipping quote (server: COD_FEE in orderAmount.util.js),
  // already 0 when free shipping applies,
  // so this total is what the order will charge - same formula as computeOrderCharge.
  // Before that quote exists (Contact / Address steps - it is only fetched on
  // Review) the fee comes from /free-shipping-offer (`codFee`, same server
  // constant), waived when free shipping already applies. The quote wins once
  // it arrives.
  const quotedCodFee = pricingDetails.shipping ? pricingDetails.shipping.codFee : undefined;
  const codFee = paymentMethod !== "COD"
    ? 0
    : quotedCodFee !== undefined
      ? Number(quotedCodFee) || 0
      : freeShippingNow ? 0 : Number(freeShippingOffer?.codFee) || 0;
  const totalToPay = pricingDetails.subtotal + giftWrapAmount + shippingAmount - pricingDetails.discount + codFee;

  // ── Payment-action helpers (money-critical: never charge a stale amount) ──
  const isShippingFree = shippingAmount === 0 && realShippingAmount > 0;
  const codAdvance = realShippingAmount > 0 ? Math.min(Math.ceil(realShippingAmount) * 2, totalToPay) : 0;
  const codRemaining = Math.max(0, totalToPay - codAdvance);
  // Amount is safe to charge only once shipping has actually settled.
  // ...and once offers are re-priced: switching COD <-> online changes prepaid-only offers.
  // Typed into WhatsApp from the shipping error box at checkout.
  const shippingHelpText = `Hi Urban Nook, at checkout delivery is not showing for pincode ${pinCode || "___"} (${cartItems.length} item${cartItems.length === 1 ? "" : "s"} in my cart). How can I order?`;
  const amountsSettled = !isCalculatingShipping && !isPricingPromotions && !isQuotingCart && pricingDetails.shipping !== null && !shippingError;
  const payBusy = isOrdering || !!pendingPay;
  // COD fee nudge (desktop card above the form, mobile strip in the sticky bar).
  // On Review it waits for the COD quote so the figure is what the order charges.
  const showCodFeeNudge = paymentMethod === "COD" && (codFee > 0 || prepaidOnlySavings > 0) && (currentStep !== reviewStep || amountsSettled);
  const codSaveAmount = (currentStep === reviewStep ? Math.max(codSaving, codFee) : codFee) + prepaidOnlySavings;
  const codSaveLabel = `${currentStep !== reviewStep && !config.features.enableMagicCheckout ? "Switch to online" : "Pay online"} & save ₹${codSaveAmount.toLocaleString()}`;

  // Fire the queued online payment only after the toggle to PREPAID has
  // settled the amount - guarantees full amount, never a stale/lower one.
  useEffect(() => {
    if (pendingPay !== "ONLINE") return;
    if (shippingError) { setPendingPay(null); return; }
    if (paymentMethod === "PREPAID" && amountsSettled && !isOrdering) {
      setPendingPay(null);
      handlePayment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPay, paymentMethod, amountsSettled, shippingError, isOrdering]);

  const handlePayOnline = () => {
    if (payBusy) return;
    // Already prepaid + settled → charge full immediately. Otherwise flip to
    // PREPAID and let the effect above charge once the amount settles.
    if (paymentMethod !== "PREPAID" || !amountsSettled) {
      if (paymentMethod !== "PREPAID") {
        setPaymentMethod("PREPAID");
        trackSelectPaymentMethod({ paymentMethod: "PREPAID" });
      }
      setPendingPay("ONLINE");
      return;
    }
    handlePayment();
  };

  const handleChooseCod = () => {
    if (payBusy) return;
    if (paymentMethod !== "COD") {
      setPaymentMethod("COD");
      trackSelectPaymentMethod({ paymentMethod: "COD" });
    }
    setShowCodSheet(true); // popup shows the breakdown; its Pay btn waits for settle
  };

  const handleConfirmCod = () => {
    // Only chargeable once COD shipping/advance has settled.
    if (!amountsSettled || isOrdering || paymentMethod !== "COD") return;
    setShowCodSheet(false);
    handlePayment();
  };

  // "Pay online & save ₹X" from the COD path (Review-step card and COD sheet).
  // Leaves the COD-only review (payChoice "COD" hides the Pay Online buttons),
  // so if the Razorpay modal is then dismissed the customer sees both options
  // again instead of only the COD button. Still one tap: handlePayOnline flips
  // to PREPAID and charges only once the prepaid amount has settled.
  //
  // Before Review there is no address and no prepaid quote yet:
  //   - Magic half of the trial: open Razorpay Magic, which collects the
  //     address itself (same as tapping Prepaid on the first screen). Queued
  //     via pendingPay "EXPRESS" because handlePayment reads paymentMethod from
  //     state, which is still COD in this render.
  //   - standard half: just switch to prepaid; they pay on Review as usual.
  const handleSwitchToPrepaid = () => {
    if (payBusy) return;
    setShowCodSheet(false);
    if (currentStep !== reviewStep) {
      setPaymentMethod("PREPAID");
      trackSelectPaymentMethod({ paymentMethod: "PREPAID" });
      if (expressAvailable) {
        setPayChoice("EXPRESS");
        setPendingPay("EXPRESS");
      } else if (payChoice === "COD") {
        setPayChoice("FORM");
      }
      return;
    }
    if (payChoice === "COD") setPayChoice("FORM");
    handlePayOnline();
  };

  // Releases the queued Magic payment once the switch to PREPAID has rendered.
  useEffect(() => {
    if (pendingPay !== "EXPRESS") return;
    if (paymentMethod === "PREPAID" && !isOrdering) {
      setPendingPay(null);
      handlePayment({ forceMagic: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPay, paymentMethod, isOrdering]);

  // ── Express (guest + Magic): no forms at all ───────────────────────────────
  // Offered whenever the build flag is on (the Magic-vs-standard trial that
  // hid it from half the shoppers ended 2026-11-17). The SERVER has the final say and
  // may still decline Magic (its own flag, or a guests-only rollout), in which
  // case the order it builds needs an address we never collected - that lands
  // in the guest error path above, which puts the steps back.
  const expressAvailable = config.features.enableMagicCheckout;
  const showPayChoice =
    expressAvailable && (!payChoice || payChoice === "EXPRESS") && cartItems.length > 0;

  const handleExpressPay = () => {
    if (payBusy) return;
    setPayChoice("EXPRESS");
    trackSelectPaymentMethod({ paymentMethod: "PREPAID" });
    // paymentMethod is still PREPAID here: this screen is the first thing the
    // customer sees, so nothing has had the chance to switch it to COD. No
    // need to wait for shipping either - a Magic order's amount never includes
    // it. forceMagic: the payChoice set above has not rendered yet.
    handlePayment({ forceMagic: true });
  };

  const handleChooseCodPath = () => {
    setPayChoice("COD");
    setPaymentMethod("COD");
    trackSelectPaymentMethod({ paymentMethod: "COD" });
    // No goToStep here: a fresh session is already on step 1, and a returning
    // one keeps the step it was restored to, address and all.
  };

  // Having already chosen COD on the way in, the Review step shows one action,
  // not two - offering "Pay Online" again just re-asks a settled question.
  const codOnly = payChoice === "COD";

  // No second "pay online instead" control is needed here: tapping the COD
  // button opens the advance breakdown, and that sheet already carries a
  // "Save ₹X - pay online" action. Two ways back would just crowd the footer.

  const handleLeaveExpress = () => {
    setPayChoice("FORM");
    setPaymentError(null);
  };

  // The two footer/sidebar buttons double as the payment-method selector, but
  // ONE tap always completes the action.
  //
  // These used to switch method on the first tap and return, so a customer on
  // COD tapping "Pay Online" only re-triggered the shipping calculation and had
  // to tap a second time to actually pay. Nothing on screen said so, so the
  // common reading was that the button was broken - a straight drop at the last
  // step of checkout.
  //
  // The amount is still never charged stale: handlePayOnline queues the payment
  // and the effect above releases it only once `amountsSettled`, and the COD
  // sheet keeps its own "Calculating…" gate on the confirm button.
  const handlePrepaidButton = () => {
    if (payBusy) return;
    handlePayOnline();
  };
  const handleCodButton = () => {
    if (payBusy) return;
    handleChooseCod();
  };

  // Rendered by both the pay-choice screen and the full checkout - the
  // pay-choice screen returns early, so it needs its own copy.
  const cancelFeedbackModal = cancelFeedback?.razorpayOrderId ? (
    <Suspense fallback={null}>
      <PaymentCancelFeedbackModal
        razorpayOrderId={cancelFeedback.razorpayOrderId}
        value={cancelFeedback.value}
        failedMessage={cancelFeedback.failedMessage}
        onClose={() => setCancelFeedback(null)}
        rescue={paymentMethod === "COD"
          // already on COD: the amount in question is the advance, and "pay a little now" is what they just left
          ? { total: codAdvance, codAdvance: 0, codRemaining: 0, onRetry: handleConfirmCod }
          : { total: totalToPay, codAdvance, codRemaining, onRetry: handlePayOnline, onCod: handleChooseCod }}
      />
    </Suspense>
  ) : null;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white pt-32">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-gray-400 font-medium tracking-wide uppercase">Loading checkout</p>
        </div>
      </div>
    );
  }

  /* ── How would you like to pay? ─────────────────────────────────────────
     The whole point of this screen is that it comes BEFORE any field. Paying
     online needs nothing from us - Magic collects it. COD needs the address
     first, because the advance is priced off the live carrier rate for that
     pincode. Shipping is deliberately not shown as a number here: on the
     online path Razorpay rates it against the address it is about to collect,
     and quoting a figure we cannot stand behind would be worse than saying so. */
  if (showPayChoice) {
    const unitCount = cartItems.reduce((n, i) => n + (Number(i.quantity) || 0), 0);
    const itemsTotal = pricingDetails.subtotal + giftWrapAmount - pricingDetails.discount;
    // Delivery shown BEFORE the pincode: the charge is a static rule on the cart value (server shipping.service.js,
    // sent as `standardDelivery`), so it is known now. Free shipping (threshold or a free_shipping promotion) shows the
    // charge struck through next to FREE. Missing rule = old behaviour (no delivery row).
    const stdDelivery = freeShippingOffer?.standardDelivery;
    const deliveryCartValue = cartItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0) - ruleDiscountSavings;
    const deliveryFee = stdDelivery ? (deliveryCartValue >= stdDelivery.threshold ? stdDelivery.atOrAbove : stdDelivery.below) : null;
    const deliveryCharged = deliveryFee == null || freeShippingNow ? 0 : deliveryFee;
    const toFreeShipping = !freeShippingNow && freeShippingOffer?.isActive && freeShippingOffer.thresholdAmount > 0
      ? Math.ceil(freeShippingOffer.thresholdAmount - deliveryCartValue) : 0;
    // Locked while the order is being built and the modal opened. A dismissal
    // or a failed payment records an error, and that unlocks it again -
    // otherwise the customer is left staring at a dead "Opening…" button.
    const busy = isOrdering || (payChoice === "EXPRESS" && !paymentError);

    return (
      <div className="bg-[#f5f7f5] min-h-[80vh] pt-3 lg:pt-8">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-xs text-gray-400 font-medium hover:text-ink transition-colors mb-2"
          >
            <i className="fa-solid fa-chevron-left text-[10px]" /> Cart
          </button>

          <h1 className="text-[26px] sm:text-[32px] font-bold text-ink leading-tight tracking-tight">
            How would you like to pay?
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {unitCount} {unitCount === 1 ? "item" : "items"} ready to go.
          </p>
          <p className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-ink">
            <i className="fa-solid fa-truck-fast text-brand" aria-hidden="true" />
            Expected delivery by {getDeliveryWindow().label}
          </p>
          {siteShipNotice && <p className="mt-1 text-[11px] leading-snug text-gray-400">{siteShipNotice}</p>}
          {/* unclaimed free gift: claim it right here before paying. An already-claimed one is not listed here
              (it is in the parcel and the order summary), only a gift that still needs the shopper. */}
          <div className="mt-3 empty:hidden"><GiftClaimList hideClaimed /></div>

          {/* ── What it costs so far ───────────────────────────────────── */}
          <div className="mt-3 bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="font-semibold text-ink tabular-nums">₹{Math.round(pricingDetails.subtotal + ruleDiscountSavings).toLocaleString("en-IN")}</span>
            </div>
            {ruleDiscountSavings > 0 && <div className="mt-2.5 flex items-center justify-between text-sm text-save"><span>Promotion savings</span><span className="font-bold tabular-nums">−₹{ruleDiscountSavings.toLocaleString('en-IN')}</span></div>}
            {giftWrapAmount > 0 && (
              <div className="flex items-center justify-between text-sm mt-2.5">
                <span className="text-gray-500">Gift wrap</span>
                <span className="font-semibold text-ink tabular-nums">₹{Math.round(giftWrapAmount).toLocaleString("en-IN")}</span>
              </div>
            )}
            {pricingDetails.discount > 0 && (
              <div className="flex items-center justify-between text-sm mt-2.5">
                <span className="flex items-center gap-1.5 text-emerald-600 font-medium">
                  <i className="fa-solid fa-tag text-[10px]" />
                  {appliedCoupon || "Discount"}
                </span>
                <span className="font-semibold text-emerald-600 tabular-nums">
                  −₹{Math.round(pricingDetails.discount).toLocaleString("en-IN")}
                </span>
              </div>
            )}
            {deliveryFee != null && (
              <div className="flex items-center justify-between text-sm mt-2.5">
                <span className="text-gray-500">Delivery</span>
                {freeShippingNow ? (
                  <span className="flex items-center gap-2 tabular-nums">
                    <span className="text-gray-400 line-through">₹{deliveryFee.toLocaleString("en-IN")}</span>
                    <span className="font-bold text-emerald-600">FREE</span>
                  </span>
                ) : (
                  <span className="font-semibold text-ink tabular-nums">₹{deliveryFee.toLocaleString("en-IN")}</span>
                )}
              </div>
            )}
            {toFreeShipping > 0 && deliveryFee != null && (
              <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">Add ₹{toFreeShipping.toLocaleString("en-IN")} more to get free delivery</p>
            )}
            <div className="flex items-center justify-between pt-3.5 mt-3.5 border-t border-gray-100">
              <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400">{deliveryFee != null ? "Total" : "Items total"}</span>
              <span className="text-xl font-bold text-ink tabular-nums">₹{Math.round(itemsTotal + deliveryCharged).toLocaleString("en-IN")}</span>
            </div>
            <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
              {deliveryFee != null ? "Delivery is confirmed once we have your pincode." : "Delivery is priced once we have your pincode - free on eligible orders."}
            </p>
          </div>

          {/* the first checkout screen - the cart-value gift nudge belongs here too */}
          <div className="mt-4 empty:hidden"><CartGiftProgress promotions={checkoutPromotions} /></div>

          {/* Prepaid opens Razorpay Magic straight away, so coupons are picked here (code box + tickets). Applied only on tap. */}
          <CheckoutCouponTickets
            appliedCoupon={appliedCoupon}
            discount={pricingDetails.discount}
            cartTotal={cartTotalAmount}
            isGuest={isGuest}
            userId={userProfile?.userId}
            items={couponItems}
            guestEmail={guestEmail.trim()}
            guestMobile={guestMobile.trim()}
            onApplied={isGuest ? handleGuestCouponApplied : handleCouponApplied}
            onRemove={isGuest ? handleGuestCouponRemoved : handleCouponRemoved}
          />

          {/* ── Something went wrong on the last attempt ───────────────── */}
          {paymentError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
              <i className="fa-solid fa-circle-exclamation text-red-500 text-xs mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs text-red-600 leading-relaxed">{paymentError}</p>
                {payHelp && <CheckoutHelpLine reason={payHelp.reason} orderId={payHelp.orderId} value={totalToPay} className="mt-3" />}
              </div>
            </div>
          )}

          {/* ── The choice ─────────────────────────────────────────────────
              Two rows in one card, not two pitches. The only thing that
              actually differs for the customer is WHEN the money leaves, so
              that is the only thing each row says. The COD fee is not quoted
              here: it is shown on the COD path itself (Review step card and the
              COD sheet), next to a "pay online and save" way back. */}
          <div className="mt-4 space-y-3">
            <button
              onClick={handleExpressPay}
              disabled={busy}
              className="w-full text-left rounded-2xl bg-white border-2 border-ink px-5 py-4 flex items-center gap-4 transition-colors hover:bg-gray-50 disabled:cursor-wait disabled:hover:bg-white group"
            >
              <span className="w-2 h-2 rounded-full bg-ink shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-[15px] text-ink">Prepaid</span>
                {busy && (
                  <span className="block text-[13px] text-gray-500 mt-0.5">Opening payment…</span>
                )}
              </span>
              {busy ? (
                <span className="w-4 h-4 border-2 border-gray-300 border-t-ink rounded-full animate-spin shrink-0" />
              ) : (
                <i className="fa-solid fa-chevron-right text-[11px] text-gray-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
              )}
            </button>

            <button
              onClick={handleChooseCodPath}
              disabled={busy}
              className="w-full text-left rounded-2xl bg-white border border-gray-300 px-5 py-4 flex items-center gap-4 transition-colors hover:border-gray-400 disabled:opacity-50 group"
            >
              <span className="w-2 h-2 rounded-full bg-gray-300 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-[15px] text-ink">Partial COD</span>
              </span>
              <i className="fa-solid fa-chevron-right text-[11px] text-gray-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          {/* Only offered to someone who HAS a saved address - for a guest
              there is nothing on file to go back to. */}
          {!isGuest && (
            <button
              onClick={handleLeaveExpress}
              disabled={busy}
              className="mt-4 text-xs text-gray-400 hover:text-ink transition-colors disabled:opacity-40"
            >
              Use a saved address instead
            </button>
          )}

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400 mt-5">
            <i className="fa-solid fa-lock text-[9px]" /> Secured by Razorpay
          </p>
        </div>
        {cancelFeedbackModal}
      </div>
    );
  }


  return (
    <div className="bg-[#f5f7f5]">
      {/* Offer reminder: only if the shopper opened an offer and added part of it; "No thanks" never blocks checkout */}
      <OfferCheckoutReminder />
      {/* ── Step wizard ────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100 pt-8 lg:pt-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-6">
          {/* breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-6">
            <button onClick={() => currentStep > 1 ? goToStep(currentStep - 1) : navigate(-1)} className="hover:text-ink transition-colors flex items-center gap-1.5">
              <i className="fa-solid fa-chevron-left text-[10px]" /> {currentStep > 1 ? STEPS[currentStep - 2]?.label : "Cart"}
            </button>
            <span>/</span>
            <span className="text-ink font-semibold">{STEPS[currentStep - 1]?.label}</span>
          </div>

          {/* Mobile progress bar (app-style) */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-ink">{STEPS[currentStep - 1]?.label}</span>
              <span className="text-[11px] font-bold text-gray-400">Step {currentStep} of {STEPS.length}</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full bg-brand rounded-full transition-all duration-500 ease-out" style={{ width: `${(currentStep / STEPS.length) * 100}%` }} />
            </div>
          </div>

          {/* Step circles (desktop) */}
          <div className="hidden lg:flex items-start max-w-sm">
            {STEPS.map((step, idx) => (
              <Fragment key={step.number}>
                <div className="flex flex-col items-center gap-2">
                  <button
                    onClick={() =>
                      currentStep > step.number && goToStep(step.number)
                    }
                    disabled={currentStep <= step.number}
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                      currentStep > step.number
                        ? "bg-brand text-white cursor-pointer hover:bg-brandHi shadow-md"
                        : currentStep === step.number
                        ? "bg-brand text-white ring-[5px] ring-brand/20 shadow-lg shadow-brand/25"
                        : "bg-gray-100 text-gray-300 cursor-default"
                    }`}
                  >
                    {currentStep > step.number ? (
                      <i className="fa-solid fa-check text-xs" />
                    ) : (
                      step.number
                    )}
                  </button>
                  <span className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap leading-none transition-colors duration-300 ${
                    currentStep === step.number ? "text-ink"
                      : currentStep > step.number ? "text-gray-400"
                      : "text-gray-300"
                  }`}>
                    {step.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mt-5 mx-3 sm:mx-4 rounded-full transition-all duration-500 ${
                    currentStep > step.number ? "bg-brand" : "bg-gray-150 bg-gray-200"
                  }`} />
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Site-wide shipping note: one small line on every step, gone by itself on its end date (config/siteShippingNotice.js). */}
      {siteShipNotice && (
        <p className="max-w-5xl mx-auto px-4 sm:px-6 pt-3 text-center text-[11px] leading-snug text-ink/60">{siteShipNotice}</p>
      )}

      {/* ── Shipping delay notice - Review & Pay step only, while the
          affected product is in cart, auto-hides past its configured expiry
          (see hooks/useShippingDelayNotice.js). */}
      {shippingDelayMessage && currentStep === reviewStep && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
            <i className="fa-solid fa-triangle-exclamation text-amber-500 text-sm shrink-0" />
            <p className="text-xs sm:text-sm font-semibold text-amber-800">{shippingDelayMessage}</p>
          </div>
        </div>
      )}

      {/* ── Site offer ──────────────────────────────────────────────────────
          Review & Pay only. Account, Contact and Address are all the same
          /checkout route, so without the step check this rode along on every
          one of them - and a coupon is noise until there is a total to apply it
          to. Also takes itself away when the campaign window closes. */}
      {isOfferLive() && currentStep === reviewStep && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-3">
          <SiteOfferBanner
            cartTotal={cartTotalAmount}
            appliedCoupon={appliedCoupon}
            isApplying={isApplyingOffer}
            onApply={handleApplyOfferCode}
          />
        </div>
      )}
      {/* Free-shipping threshold - admin-controlled (free_shipping Promotion);
          renders nothing while that promotion is off. Only shown here while
          NOT YET unlocked (the "add ₹X more" progress nudge) - once it IS
          unlocked, the order summary's own SavingsBanner below is the single
          place that confirms it, so the two don't show the same "FREE
          SHIPPING UNLOCKED" seal card twice on one page. */}
      {currentStep === reviewStep && cartTotalAmount < (Number(freeShippingOfferData?.data?.thresholdAmount) || Infinity) && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 space-y-3">
          <FreeShippingStrip cartTotal={cartTotalAmount} />
          <PromotionBannerList promotions={checkoutPromotions} pricing={checkoutPromotionsData?.data?.pricing} />
          <ManualOfferList promotions={checkoutPromotions} />
        </div>
      )}
      {/* Once unlocked, PromotionBannerList (other active offers) still needs
          to render somewhere - same spot, standalone. */}
      {currentStep === reviewStep && cartTotalAmount >= (Number(freeShippingOfferData?.data?.thresholdAmount) || Infinity) && checkoutPromotions.length > 0 && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4">
          <PromotionBannerList promotions={checkoutPromotions} pricing={checkoutPromotionsData?.data?.pricing} />
          <ManualOfferList promotions={checkoutPromotions} />
        </div>
      )}
      {/* COD fee + the way back to prepaid, on every step of the COD path.
          Contact / Address: the fee comes from /free-shipping-offer (no quote
          yet). Review: only once the COD quote has settled, so it is exactly
          what the order will charge. Hidden when the fee is waived (free
          shipping → codFee 0). The pay-choice screen deliberately does not
          mention the fee. */}
      {showCodFeeNudge && (
        <div className="hidden lg:block max-w-5xl mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <i className="fa-solid fa-hand-holding-dollar text-amber-600 text-sm mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900">
                  {codFee > 0 ? `₹${codFee.toLocaleString()} extra for Cash on Delivery` : `₹${prepaidOnlySavings.toLocaleString()} offer is only for online payment`}
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  {codFee > 0 && (currentStep === reviewStep && codSaving > codFee
                    ? `COD fee plus a higher COD delivery charge. Pay online and save ₹${codSaving.toLocaleString()}.`
                    : "This COD fee is added to your total. Pay online and skip it.")}
                  {prepaidOnlySavings > 0 && `${codFee > 0 ? " " : ""}Paying online also gets ₹${prepaidOnlySavings.toLocaleString()} off - this offer is for prepaid orders only.`}
                </p>
              </div>
            </div>
            <button
              onClick={handleSwitchToPrepaid}
              disabled={payBusy}
              className="shrink-0 h-10 px-4 rounded-xl bg-emerald-600 text-white text-[13px] font-bold hover:bg-emerald-700 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {payBusy ? (
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <><i className="fa-solid fa-bolt text-[11px]" /> {codSaveLabel}</>
              )}
            </button>
          </div>
        </div>
      )}
      {/* dispatch promise - every step, so it's seen before paying */}
      <p className="max-w-5xl mx-auto px-4 sm:px-6 pt-3 flex items-center gap-2 text-[13px] text-ink"><i className="fa-solid fa-truck-fast text-brand" aria-hidden="true" /><span>Expected delivery by <b>{getDeliveryWindow().label}</b></span></p>
      {isNcrPincode(pinCode) && <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-2"><NcrSameDay pincode={pinCode} placement="checkout" /></div>}
      {/* Cart-value free gift still locked ("add ₹X more") - every step, it's the nudge that grows the order */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 empty:hidden"><CartGiftProgress promotions={checkoutPromotions} /></div>
      {/* free gifts: a gift that still needs the shopper (pick one / claim) shows here; an already-claimed one is
          not listed again (it is in the parcel and the order summary) */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 empty:hidden"><GiftClaimList hideClaimed /></div>
      {/* ── Main ───────────────────────────────────────────────────────── */}
      <div className={`max-w-5xl mx-auto px-4 sm:px-6 pt-4 lg:pt-8 lg:pb-14 lg:grid lg:grid-cols-[1fr_360px] lg:gap-10 lg:items-start ${showCodFeeNudge ? "pb-48" : "pb-36"} lg:pb-14`}>
        {/* ── Left: form ───────────────────────────────────────────────── */}
        <div className="min-w-0">
          {/* ══════════ STEP - CONTACT ════════════════════════════════ */}
          {currentStep === contactStep && (
            <div className="space-y-4 step-fade checkout-sheet">
              {/* mobile sheet grab handle + a way out: close goes back, same as the "< Cart" link above */}
              <div className="lg:hidden relative flex justify-center pt-2 pb-1">
                <span className="h-1.5 w-11 rounded-full bg-gray-200" />
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  aria-label="Close and go back"
                  className="absolute -right-2 -top-1 grid h-11 w-11 place-items-center rounded-full text-gray-500 hover:text-ink"
                >
                  <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
                </button>
              </div>
              {isGuest && (
                <button
                  type="button"
                  onClick={() => {
                    dispatch(setLoginCallback("navigate:/checkout"));
                    dispatch(setShowLoginModal(true));
                  }}
                  className="w-full flex items-center justify-between gap-3 bg-surface hover:bg-hair/60 border border-hair rounded-2xl px-5 py-3.5 transition-colors text-left"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <i className="fa-solid fa-user text-ink text-sm shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-ink">
                        Have an account?
                      </span>
                      <span className="block text-xs text-gray-400">
                        Sign in to skip typing your details
                      </span>
                    </span>
                  </span>
                  <span className="gl-lbl text-[10px] text-brand shrink-0">
                    Sign in
                  </span>
                </button>
              )}

              {/* Contact form card */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2.5 px-4 py-3 border-b border-gray-50">
                  <div className="w-8 h-8 rounded-xl bg-brand/8 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-address-card text-ink text-sm" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800">
                      Contact Information
                    </p>
                    <p className="text-xs text-gray-400">
                      Used for delivery updates
                    </p>
                  </div>
                </div>

                <div className="p-4 space-y-3.5">
                  {/* Full Name */}
                  <Field
                    label="Full Name"
                    required={isGuest || needsName}
                    error={isGuest ? guestErrors.name : memberErrors.name}
                  >
                    {!isGuest && needsName
                      ? iconInput(
                          "fa-user",
                          <input
                            type="text"
                            value={memberName}
                            onChange={(e) => {
                              setMemberName(e.target.value);
                              setMemberErrors((p) => ({ ...p, name: "" }));
                            }}
                            placeholder="e.g. Priya Sharma"
                            className={`${inputCls(memberErrors.name)} pl-10`}
                          />,
                        )
                      : isGuest
                      ? iconInput(
                          "fa-user",
                          <input
                            type="text"
                            value={guestName}
                            onChange={(e) => {
                              setGuestName(e.target.value);
                              setGuestErrors((p) => ({ ...p, name: "" }));
                            }}
                            placeholder="e.g. Priya Sharma"
                            className={`${inputCls(guestErrors.name)} pl-10`}
                          />,
                        )
                      : iconInput(
                          "fa-user",
                          <div
                            className={`${inputCls(false)} pl-10 flex items-center bg-gray-50 cursor-default text-gray-500`}
                          >
                            {userProfile?.userName || userProfile?.name || "-"}
                          </div>,
                        )}
                  </Field>

                  {/* Email */}
                  <Field
                    label="Email Address"
                    required={isGuest || needsEmail}
                    error={isGuest ? guestErrors.email : memberErrors.email}
                  >
                    {!isGuest && needsEmail
                      ? iconInput(
                          "fa-envelope",
                          <input
                            type="email"
                            value={memberEmail}
                            onChange={(e) => {
                              setMemberEmail(e.target.value);
                              setMemberErrors((p) => ({ ...p, email: "" }));
                            }}
                            placeholder="you@example.com"
                            className={`${inputCls(memberErrors.email)} pl-10`}
                          />,
                        )
                      : isGuest
                      ? iconInput(
                          "fa-envelope",
                          <input
                            type="email"
                            value={guestEmail}
                            onChange={(e) => {
                              setGuestEmail(e.target.value);
                              setGuestErrors((p) => ({ ...p, email: "" }));
                            }}
                            placeholder="you@example.com"
                            className={`${inputCls(guestErrors.email)} pl-10`}
                          />,
                        )
                      : iconInput(
                          "fa-envelope",
                          <div
                            className={`${inputCls(false)} pl-10 flex items-center bg-gray-50 cursor-default text-gray-500`}
                          >
                            {userProfile?.email || "-"}
                          </div>,
                        )}
                  </Field>

                  {/* Mobile */}
                  <Field
                    label="Mobile Number"
                    required
                    error={isGuest ? guestErrors.mobile : ""}
                  >
                    {isGuest ? (
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                          <span className="text-sm text-gray-400 font-medium">
                            +91
                          </span>
                        </div>
                        <input
                          type="tel"
                          maxLength={10}
                          value={guestMobile}
                          onChange={(e) => {
                            setGuestMobile(
                              e.target.value.replace(/\D/g, "").slice(0, 10),
                            );
                            setGuestErrors((p) => ({ ...p, mobile: "" }));
                          }}
                          placeholder="Enter mobile number"
                          className={`${inputCls(guestErrors.mobile)} pl-12`}
                        />
                      </div>
                    ) : (
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                          <span className="text-sm text-gray-400 font-medium">
                            +91
                          </span>
                        </div>
                        <input
                          type="tel"
                          maxLength={10}
                          value={
                            senderMobile && senderMobile !== "N/A"
                              ? senderMobile
                              : ""
                          }
                          onChange={(e) =>
                            setSenderMobile(
                              e.target.value.replace(/\D/g, "").slice(0, 10),
                            )
                          }
                          placeholder="Enter mobile number"
                          className={`${inputCls(false)} pl-12`}
                        />
                      </div>
                    )}
                  </Field>

                  {/* Different delivery contact */}
                  {!isGuest && (
                    <div className="pt-1 border-t border-gray-50 space-y-3">
                      <button
                        onClick={() => {
                          setUseDifferentDeliveryContact((p) => !p);
                          if (useDifferentDeliveryContact) {
                            setDeliveryMobile("");
                            setDeliveryMobileErrors("");
                          }
                        }}
                        className="flex items-center gap-3 w-full text-left group"
                      >
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 ${useDifferentDeliveryContact ? "bg-brand border-ink" : "border-gray-200 group-hover:border-brand/60"}`}>
                          {useDifferentDeliveryContact && <i className="fa-solid fa-check text-white text-[9px]" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">
                            Deliver to a different person
                          </p>
                          <p className="text-xs text-gray-400">
                            Gift for someone else?
                          </p>
                        </div>
                      </button>
                      {useDifferentDeliveryContact && (
                        <div className="animate-in fade-in slide-in-from-top-1 duration-200 pl-8">
                          <Field
                            label="Recipient's Mobile"
                            required
                            error={deliveryMobileErrors}
                          >
                            {iconInput(
                              "fa-mobile-screen-button",
                              <input
                                type="tel"
                                maxLength={10}
                                value={deliveryMobile}
                                onChange={(e) =>
                                  setDeliveryMobile(
                                    e.target.value
                                      .replace(/\D/g, "")
                                      .slice(0, 10),
                                  )
                                }
                                onBlur={() => {
                                  if (
                                    deliveryMobile &&
                                    !validateMobile(deliveryMobile)
                                  )
                                    setDeliveryMobileErrors(
                                      "Enter a valid 10-digit mobile number (must start with 6-9)",
                                    );
                                  else setDeliveryMobileErrors("");
                                }}
                                placeholder="Recipient's mobile"
                                className={`${inputCls(deliveryMobileErrors)} pl-10`}
                              />,
                            )}
                          </Field>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleStep1Next}
                className="w-full h-14 bg-brand text-white rounded-2xl font-bold text-sm hover:bg-brandHi active:scale-[0.99] transition-all hidden lg:flex items-center justify-center gap-3 shadow-lg shadow-brand/20"
              >
                Continue to Address
                <i className="fa-solid fa-arrow-right text-xs" />
              </button>
            </div>
          )}

          {/* ══════════ STEP - ADDRESS ═════════════════════════════════ */}
          {currentStep === addressStep && (
            <div className="space-y-5 step-fade">

              <div>
                <h1 className="text-2xl sm:text-3xl font-inter text-gray-900 leading-tight">Delivery Address</h1>
                <p className="text-sm text-gray-400 mt-1.5">Where should we send your order?</p>
              </div>

              {isGuest ? (
                <div className="space-y-4">
                  {address ? (
                    <div className="bg-white rounded-2xl border-2 border-ink/15 shadow-sm overflow-hidden">
                      <div className="bg-brand/4 px-5 py-3.5 border-b border-ink/8 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-brand flex items-center justify-center">
                            <i className="fa-solid fa-check text-white text-[9px]" />
                          </div>
                          <span className="text-xs font-bold text-ink uppercase tracking-wider">Delivering to this address</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button onClick={() => setShowMapModal(true)} className="text-xs font-bold text-brand hover:text-ink transition-colors">Edit</button>
                          <span className="text-gray-200 text-xs">|</span>
                          <button
                            onClick={handleResetAddress}
                            className="text-xs font-bold text-red-400 hover:text-red-600 transition-colors"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                      <div className="p-5">
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {address}
                        </p>
                        {pinCode && (
                          <p className="text-xs text-gray-400 mt-1.5 font-mono font-medium">
                            PIN - {pinCode}
                          </p>
                        )}
                        {preciseDetails.flatNo && (
                          <p className="text-xs text-gray-500 mt-1">
                            {preciseDetails.flatNo}
                          </p>
                        )}
                        {preciseDetails.landmark && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            Near {preciseDetails.landmark}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowMapModal(true)}
                      className="w-full py-12 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center gap-4 hover:border-brand/50 hover:bg-brand/3 transition-all group bg-white"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-brand/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-brand/20 transition-all">
                        <i className="fa-solid fa-map-location-dot text-2xl text-brand" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-bold text-gray-700 group-hover:text-ink transition-colors">Add Delivery Address</p>
                        <p className="text-xs text-gray-400 mt-1">Use your current location or search by address</p>
                      </div>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {address ? (
                    <div className="bg-white rounded-2xl border-2 border-ink/15 shadow-sm overflow-hidden">
                      <div className="bg-brand/4 px-5 py-3.5 border-b border-ink/8 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-brand flex items-center justify-center">
                            <i className="fa-solid fa-check text-white text-[9px]" />
                          </div>
                          <span className="text-xs font-bold text-ink uppercase tracking-wider">Delivering to this address</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button onClick={() => setShowMapModal(true)} className="text-xs font-bold text-brand hover:text-ink transition-colors">Edit</button>
                          <span className="text-gray-200 text-xs">|</span>
                          <button
                            onClick={handleResetAddress}
                            className="text-xs font-bold text-red-400 hover:text-red-600 transition-colors"
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                      <div className="p-5">
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {address}
                        </p>
                        {pinCode && (
                          <p className="text-xs text-gray-400 mt-1.5 font-mono font-medium">
                            PIN - {pinCode}
                          </p>
                        )}
                        {preciseDetails.flatNo && (
                          <p className="text-xs text-gray-500 mt-1">
                            {preciseDetails.flatNo}
                          </p>
                        )}
                        {preciseDetails.landmark && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            Near {preciseDetails.landmark}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowMapModal(true)}
                      className="w-full py-12 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center gap-4 hover:border-brand/50 hover:bg-brand/3 transition-all group bg-white"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-brand/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-brand/20 transition-all">
                        <i className="fa-solid fa-map-location-dot text-2xl text-brand" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-bold text-gray-700 group-hover:text-ink transition-colors">Add Delivery Address</p>
                        <p className="text-xs text-gray-400 mt-1">Use your current location or search by address</p>
                      </div>
                    </button>
                  )}

                  {savedAddress.length > 0 && !address && (
                    <div className="space-y-3">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 px-1 flex items-center gap-2">
                        <i className="fa-solid fa-clock-rotate-left text-[9px]" />{" "}
                        Saved Addresses
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(showAllAddresses
                          ? savedAddress
                          : savedAddress.slice(0, 4)
                        ).map((addr, i) => (
                          <div
                            key={addr.addressId || i} onClick={() => selectSavedAddress(addr)}
                            className="bg-white border border-gray-100 hover:border-ink/25 rounded-xl p-4 cursor-pointer transition-all group relative hover:shadow-sm"
                          >
                            <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-lg bg-gray-50 group-hover:bg-brand/8 flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                                <i className="fa-solid fa-location-dot text-gray-300 text-xs group-hover:text-ink transition-colors" />
                              </div>
                              <div className="flex-1 min-w-0 pr-5">
                                <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed group-hover:text-gray-800 transition-colors">
                                  {addr.formattedAddress}
                                </p>
                                <p className="text-[10px] text-gray-400 font-mono mt-1">
                                  {addr.pinCode}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAddress(addr.addressId);
                              }}
                              className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded-full text-gray-200 hover:text-red-400 hover:bg-red-50 transition-all"
                            >
                              <i className="fa-solid fa-xmark text-xs" />
                            </button>
                          </div>
                        ))}
                      </div>
                      {savedAddress.length > 4 && (
                        <button onClick={() => setShowAllAddresses((p) => !p)} className="text-xs font-semibold text-brand hover:text-ink transition-colors flex items-center gap-1.5 px-1">
                          <i className={`fa-solid fa-chevron-${showAllAddresses ? "up" : "down"} text-[10px]`} />
                          {showAllAddresses ? "Show less" : `View all ${savedAddress.length} addresses`}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="hidden lg:flex gap-3">
                <button
                  onClick={() => goToStep(contactStep)}
                  className="h-14 px-5 border border-gray-200 text-gray-600 rounded-2xl font-bold text-sm hover:bg-gray-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-arrow-left text-xs" />
                  Back
                </button>
                <button
                  onClick={handleStep2Next}
                  disabled={!address.trim()}
                  className="flex-1 h-14 bg-brand text-white rounded-2xl font-bold text-sm hover:bg-brandHi active:scale-[0.99] transition-all flex items-center justify-center gap-3 shadow-lg shadow-brand/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  <>
                    Continue to Review
                    <i className="fa-solid fa-arrow-right text-xs" />
                  </>
                </button>
              </div>
            </div>
          )}

          {/* ══════════ STEP - REVIEW & PAY ═══════════════════════════ */}
          {currentStep === reviewStep && (
            <div className="space-y-3 lg:space-y-5 step-fade">

              <div>
                <h1 className="text-xl sm:text-3xl font-inter text-gray-900 leading-tight">Review Your Order</h1>
                <p className="hidden sm:block text-sm text-gray-400 mt-1.5">Almost there - confirm everything looks right</p>
              </div>

              {/* Shipping error banner */}
              {shippingError && (
                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 flex items-start gap-4" role="alert">
                  <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-triangle-exclamation text-red-500 text-lg" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-red-800 mb-1">
                      {shippingErrorKind === "not_serviceable" ? `Courier delivery is not showing for ${pinCode}` : "We couldn't calculate shipping"}
                    </p>
                    <p className="text-xs text-red-600 leading-relaxed">
                      {shippingErrorKind === "not_serviceable"
                        ? "Our courier partners don't list this pincode yet. Message us on WhatsApp and we will check other ways to get your order to you, or use a different address."
                        : "This is usually a short network problem, not your pincode. Please try again, or message us and we will help you order."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {shippingErrorKind !== "not_serviceable" && (
                        <button
                          onClick={() => { setShippingError(""); setShippingRetry((n) => n + 1); }}
                          className="text-xs font-bold text-white bg-red-600 px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
                        >
                          <i className="fa-solid fa-rotate-right text-xs" /> Try again
                        </button>
                      )}
                      <a
                        href={getSupportWhatsAppUrl(shippingHelpText, WA_SOURCE.PIN_CHECKOUT)}
                        onClick={onSupportWhatsAppClick(shippingHelpText, WA_SOURCE.PIN_CHECKOUT)}
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-white bg-[#25D366] px-4 py-2 rounded-lg hover:bg-[#1ebe5b] transition-colors flex items-center gap-2"
                      >
                        <i className="fa-brands fa-whatsapp text-sm" /> Ask on WhatsApp
                      </a>
                      <button
                        onClick={() => {
                          goToStep(addressStep);
                          setShowMapModal(true);
                          setShippingError("");
                        }}
                        className="text-xs font-bold text-red-600 border-2 border-red-300 px-4 py-2 rounded-lg hover:bg-red-100 transition-colors flex items-center gap-2"
                      >
                        <i className="fa-solid fa-location-dot text-xs" /> Change Address
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Mobile order summary accordion */}
              <div className="lg:hidden bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-ink text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-ink/8 flex items-center justify-center">
                      <i className="fa-solid fa-bag-shopping text-ink text-xs" />
                    </div>
                    <span className="text-sm font-bold text-gray-800">
                      Order Summary
                    </span>
                    <span className="text-[10px] bg-ink text-white px-2 py-0.5 rounded-md font-bold">
                      {cartItems.length}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-ink">
                    ₹{totalToPay.toLocaleString()}
                  </span>
                </div>
                <div className="border-t border-gray-50">
                  <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                    {cartItems.map((item) => {
                      const displayName = resolveVariantTitle(
                        item.name,
                        item.variantTitleTemplate,
                        item.selectedVariant,
                      );
                      return (
                        <div
                          key={`${item.id}-${item.selectedVariant || "default"}`}
                          className="flex items-center gap-3 px-5 py-3"
                        >
                          <div className="relative shrink-0">
                            <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 overflow-hidden">
                              <img
                                src={item.image || "/placeholder.jpg"}
                                alt={displayName}
                                className="w-full h-full object-contain mix-blend-multiply"
                              />
                            </div>
                            <button
                              onClick={() =>
                                handleRemoveItem(item.id, item.selectedVariant)
                              }
                              title={`Remove ${displayName}`}
                              aria-label={`Remove ${displayName}`}
                              className="absolute -top-1.5 -left-1.5 z-10 w-5 h-5 flex items-center justify-center rounded-full bg-paper border border-hair shadow-sm text-ink hover:bg-brand hover:text-white hover:border-brand transition-colors"
                            >
                              <i className="fa-solid fa-xmark text-[9px]" />
                            </button>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-gray-800 truncate">
                              {displayName}
                            </p>
                            {item.selectedVariant &&
                              item.selectedVariant !== "N/A" && (
                                <span className="inline-block mt-1 mb-0.5 px-2 py-0.5 rounded-full bg-ink text-white text-[10px] font-semibold">
                                  {item.selectedVariant}
                                </span>
                              )}
                            <p className="text-[10px] text-gray-400">
                              Qty {item.quantity}
                            </p>
                          </div>
                          {(() => {
                            const rawPrice = Number(item.price) || 0;
                            const qty = Number(item.quantity) || 0;
                            const rawLineTotal = rawPrice * qty;
                            const priceLine = checkoutPriceLine(item);
                            return (
                              <div className="shrink-0 text-right">
                                {priceLine?.savings > 0 && <p className="text-[11px] text-gray-400 line-through">₹{priceLine.originalLineTotal.toLocaleString('en-IN')}</p>}
                                <p className="text-sm font-bold text-gray-800">₹{(priceLine?.lineTotal ?? rawLineTotal).toLocaleString('en-IN')}</p>
                                {priceLine?.savings > 0 && <p className="text-[10px] font-bold text-save">Save ₹{priceLine.savings.toLocaleString('en-IN')}</p>}
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>
                  <div className="px-5 py-4 border-t border-gray-50">
                    <PriceRows
                      subtotal={pricingDetails.subtotal}
                      promotionSavings={ruleDiscountSavings}
                      shipping={pricingDetails.shipping}
                      discount={pricingDetails.discount}
                      giftWrapAmount={giftWrapAmount}
                      codFee={codFee}
                      appliedCoupon={appliedCoupon}
                      totalToPay={totalToPay}
                      itemCount={cartItems.length}
                      isLoadingShipping={isCalculatingShipping}
                      paymentMethod={paymentMethod}
                      onApplyCoupon={openCouponModal}
                      onRemoveCoupon={
                        isGuest ? handleGuestCouponRemoved : handleCouponRemoved
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Coupon moved into the price breakdown ("Apply Coupon" row above
                  Total); the input + available-coupons list now live in the
                  showCouponModal popup below. */}

              {/* Contact + Address combined card - kept last (name, address, details) */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* Header */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-50">
                  <span className="w-6 h-6 rounded-full bg-ink text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center">
                    <i className="fa-solid fa-truck text-brand text-sm" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-800">
                      Delivery Details
                    </p>
                    <p className="text-xs text-gray-400">
                      Where your order will arrive
                    </p>
                  </div>
                </div>
                {/* Contact row */}
                <div className="flex items-start gap-3 px-4 py-2.5">
                  <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center shrink-0 mt-0.5">
                    <i className="fa-solid fa-user text-brand text-xs" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800">
                      {isGuest
                        ? guestName
                        : profileName}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">
                      {isGuest ? guestEmail : profileEmail}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5 font-medium">
                      {isGuest ? guestMobile : senderMobile}
                    </p>
                  </div>
                  <button onClick={() => goToStep(contactStep)} className="flex items-center gap-1 text-xs font-bold text-brand hover:text-ink transition-colors shrink-0">
                    <i className="fa-solid fa-pen text-[9px]" /> Edit
                  </button>
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100 mx-4" />

                {/* Address row */}
                <div className="flex items-start gap-3 px-4 py-2.5">
                  <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center shrink-0 mt-0.5">
                    <i className="fa-solid fa-location-dot text-brand text-xs" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">
                      {address}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 font-mono font-medium">
                      PIN {pinCode}
                    </p>
                    {(preciseDetails.flatNo || preciseDetails.landmark) && (
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {[preciseDetails.flatNo, preciseDetails.landmark]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <button onClick={() => { goToStep(addressStep); setShowMapModal(true); }} className="flex items-center gap-1 text-xs font-bold text-brand hover:text-ink transition-colors shrink-0">
                    <i className="fa-solid fa-pen text-[9px]" /> Edit
                  </button>
                </div>
              </div>


              {/* Coupon - available to all (guests + members) */}
             

              
              {/* Payment error */}
              {paymentError && (
                <div className="bg-red-50 border border-red-100 rounded-2xl p-5 flex items-start gap-4">
                  <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                    <i className="fa-solid fa-triangle-exclamation text-red-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-red-800">
                      Payment Failed
                    </p>
                    <p className="text-xs text-red-600 mt-1 leading-relaxed">
                      {paymentError}
                    </p>
                    {showRetry && (
                      <button
                        onClick={() => {
                          setPaymentError(null);
                          setShowRetry(false);
                        }}
                        className="mt-3 text-xs font-bold text-red-500 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors"
                      >
                        Dismiss &amp; Retry
                      </button>
                    )}
                    {payHelp && (
                      <CheckoutHelpLine reason={payHelp.reason} orderId={payHelp.orderId} value={totalToPay} className="mt-4 pt-3 border-t border-red-100" />
                    )}
                  </div>
                </div>
              )}

              {/* Desktop pay button (also in sidebar, shown here as fallback on md) */}
              <div className="lg:hidden flex gap-3">
                <button
                  onClick={() => goToStep(addressStep)}
                  className="h-14 px-5 border border-gray-200 text-gray-600 rounded-2xl font-bold text-sm hover:bg-gray-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-arrow-left text-xs" />
                  Back
                </button>
              </div>

              <p className="text-center text-[11px] text-gray-300 flex items-center justify-center gap-2">
                <i className="fa-solid fa-shield-halved text-brand" />
                256-bit SSL encrypted · Razorpay secured
              </p>
            </div>
          )}
        </div>

        {/* ── Right: sticky sidebar ─────────────────────────────────────── */}
        <div className="hidden lg:block sticky top-40 self-start">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-brand/8 flex items-center justify-center">
                  <i className="fa-solid fa-bag-shopping text-ink text-xs" />
                </div>
                <span className="text-sm font-bold text-gray-800">
                  Your Order
                </span>
              </div>
              <span className="text-[10px] font-bold bg-brand text-white px-2.5 py-1 rounded-lg">
                {cartItems.length} item{cartItems.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Items */}
            <div
              className="divide-y divide-gray-50 max-h-[260px] overflow-y-auto"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "#e5e7eb transparent",
              }}
            >
              {cartItems.map((item) => {
                const displayName = resolveVariantTitle(
                  item.name,
                  item.variantTitleTemplate,
                  item.selectedVariant,
                );
                return (
                <div key={`${item.id}-${item.selectedVariant || "default"}`} className="flex items-center gap-3 px-5 py-3.5 group hover:bg-gray-50/60 transition-colors">
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 overflow-hidden">
                      <img src={item.image || "/placeholder.jpg"} alt={displayName} className="w-full h-full object-contain mix-blend-multiply" />
                    </div>
                    <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-brand rounded-full flex items-center justify-center">
                      <span className="text-[9px] font-bold text-white">{item.quantity}</span>
                    </div>
                    <button
                      onClick={() => handleRemoveItem(item.id, item.selectedVariant)}
                      title={`Remove ${displayName}`}
                      aria-label={`Remove ${displayName}`}
                      className="absolute -top-1.5 -left-1.5 z-10 w-5 h-5 flex items-center justify-center rounded-full bg-paper border border-hair shadow-sm text-ink hover:bg-brand hover:text-white hover:border-brand transition-colors"
                    >
                      <i className="fa-solid fa-xmark text-[9px]" />
                    </button>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate leading-tight">{displayName}</p>
                    {item.selectedVariant && item.selectedVariant !== "N/A" && (
                      <span className="inline-block mt-1 mb-0.5 px-2 py-0.5 rounded-full bg-ink text-white text-[10px] font-semibold">
                        {item.selectedVariant}
                      </span>
                    )}
                  </div>
                  {(() => {
                    const rawPrice = Number(item.price) || 0;
                    const qty = Number(item.quantity) || 0;
                    const rawLineTotal = rawPrice * qty;
                    const priceLine = checkoutPriceLine(item);
                    return (
                      <div className="shrink-0 text-right">
                        {priceLine?.savings > 0 && <p className="text-[10px] text-gray-400 line-through">₹{priceLine.originalLineTotal.toLocaleString('en-IN')}</p>}
                        <p className="text-xs font-bold text-gray-800">₹{(priceLine?.lineTotal ?? rawLineTotal).toLocaleString('en-IN')}</p>
                        {priceLine?.savings > 0 && <p className="text-[10px] font-bold text-save">Save ₹{priceLine.savings.toLocaleString('en-IN')}</p>}
                      </div>
                    );
                  })()}
                </div>
                );
              })}
            </div>

            {/* Price */}
            <div className="px-5 py-5 border-t border-gray-100">
              <PriceRows
                subtotal={pricingDetails.subtotal}
                promotionSavings={ruleDiscountSavings}
                shipping={pricingDetails.shipping}
                discount={pricingDetails.discount}
                giftWrapAmount={giftWrapAmount}
                codFee={codFee}
                appliedCoupon={appliedCoupon}
                totalToPay={totalToPay}
                itemCount={cartItems.length}
                isLoadingShipping={isCalculatingShipping}
                paymentMethod={paymentMethod}
                onApplyCoupon={openCouponModal}
                onRemoveCoupon={
                  isGuest ? handleGuestCouponRemoved : handleCouponRemoved
                }
              />
            </div>

            {/* Pay buttons (review step only) */}
            {currentStep === reviewStep && (
              <div className="px-5 pb-5 space-y-3">
                {/* Pay Online → primary CTA with fancy Save tooltip.
                    Hidden when COD was already chosen on the way in. */}
                <div className={`relative ${codOnly ? "hidden" : ""}`}>
                  {!payBusy && amountsSettled && onlineSaving > 0 && (
                    <div className="pointer-events-none absolute -top-2.5 right-3 z-10">
                      <span className="savings-tip inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-[10px] font-extrabold shadow-md shadow-emerald-600/40">
                        <i className="fa-solid fa-bolt text-[8px]" /> SAVE ₹{onlineSaving}
                      </span>
                    </div>
                  )}
                  <button
                    onClick={handlePrepaidButton}
                    disabled={payBusy || !amountsSettled}
                    className={`w-full h-14 rounded-xl font-bold text-sm active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 border-2 ${
                      paymentMethod === "PREPAID"
                        ? "bg-ink text-white border-ink shadow-lg shadow-ink/25"
                        : "bg-white text-ink border-ink hover:bg-ink/5"
                    }`}
                  >
                    {paymentMethod === "PREPAID" && (isOrdering || pendingPay) ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />{" "}
                        Processing…
                      </>
                    ) : paymentMethod === "PREPAID" && isCalculatingShipping ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />{" "}
                        Calculating…
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-lock text-xs opacity-70" />{" "}
                        Pay Online · ₹{totalToPay.toLocaleString()}
                      </>
                    )}
                  </button>
                </div>
                {/* Pay on Delivery → filled gold when selected, outline otherwise */}
                <button
                  onClick={handleCodButton}
                  disabled={payBusy || !amountsSettled}
                  className={`w-full h-14 rounded-xl font-bold text-sm active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 border-2 ${
                    paymentMethod === "COD"
                      ? "bg-brand text-white border-brand shadow-lg shadow-brand/25"
                      : "bg-brand/10 text-brand border-brand hover:bg-brand/20"
                  }`}
                >
                  <i className="fa-solid fa-hand-holding-dollar text-xs opacity-80" />{" "}
                  {codOnly && amountsSettled ? `Pay ₹${codAdvance.toLocaleString()} now` : "Pay on Delivery"}
                </button>

                <div className="flex items-center justify-center gap-3">
                  <i className="fa-brands fa-cc-visa text-gray-300 text-lg" />
                  <i className="fa-brands fa-cc-mastercard text-gray-300 text-lg" />
                  <i className="fa-brands fa-google-pay text-gray-300 text-lg" />
                  <i className="fa-solid fa-building-columns text-gray-300 text-base" />
                </div>
                <PaymentTrustLine />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Mobile app-style sticky action bar (Contact / Address / Review) ──
          Shown on every step. It used to be suppressed for guests on the
          Contact step, which left them stranded: the inline "Continue to
          Address" button is lg-only, so on a phone there was no way forward. */}
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden">
          {/* "more content below" hint on the review step - floats just above the bar */}
          {currentStep === reviewStep && !mobileSummaryOpen && (
            <div className="pointer-events-none absolute -top-9 inset-x-0 flex justify-center">
              <span className="w-7 h-7 rounded-full bg-white shadow-md border border-gray-100 grid place-items-center text-gray-400 animate-bounce">
                <i className="fa-solid fa-chevron-down text-[11px]" />
              </span>
            </div>
          )}
          {/* Collapsible order summary - tap the total to expand */}
          {mobileSummaryOpen && (
            <div className="bg-white border-t border-gray-100 px-4 pt-3 pb-2 max-h-[45vh] overflow-y-auto shadow-[0_-12px_40px_rgba(0,0,0,0.12)] animate-in fade-in duration-200">
              <div className="max-w-sm mx-auto">
                <PriceRows subtotal={pricingDetails.subtotal} promotionSavings={ruleDiscountSavings} shipping={pricingDetails.shipping} discount={pricingDetails.discount} giftWrapAmount={giftWrapAmount} codFee={codFee} appliedCoupon={appliedCoupon} totalToPay={totalToPay} itemCount={cartItems.length} isLoadingShipping={isCalculatingShipping} paymentMethod={paymentMethod} />
              </div>
            </div>
          )}
          <div className="bg-white/95 backdrop-blur-xl border-t border-gray-100 px-4 py-3 pb-5 shadow-[0_-12px_40px_rgba(0,0,0,0.1)]">
            {/* COD fee + one tap back to prepaid, right by the Continue / Pay
                button (the desktop card above the form is hidden here - the
                mobile form sheet covers that area). */}
            {showCodFeeNudge && (
              <div className="max-w-sm mx-auto mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5">
                <span className="text-[11px] text-gray-700 min-w-0">
                  <span className="font-bold text-gray-900">₹{codFee.toLocaleString()}</span> COD fee added
                </span>
                <button
                  onClick={handleSwitchToPrepaid}
                  disabled={payBusy}
                  className="shrink-0 text-[11px] font-bold text-emerald-700 disabled:opacity-50 flex items-center gap-1"
                >
                  {payBusy ? (
                    <div className="w-3 h-3 border-2 border-emerald-200 border-t-emerald-700 rounded-full animate-spin" />
                  ) : (
                    <><i className="fa-solid fa-bolt text-[9px]" /> {codSaveLabel} →</>
                  )}
                </button>
              </div>
            )}
            <div className="max-w-sm mx-auto flex items-center gap-3">
              <button onClick={() => setMobileSummaryOpen((o) => !o)} className="text-left shrink-0" aria-label="Toggle order summary">
                <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest flex items-center gap-1">
                  {currentStep === reviewStep && paymentMethod === "COD" ? "Pay Now" : "Total"}
                  <i className={`fa-solid fa-chevron-${mobileSummaryOpen ? "down" : "up"} text-[8px]`} />
                </p>
                <p className="text-lg font-bold text-ink">
                  ₹{(currentStep === reviewStep && paymentMethod === "COD" && realShippingAmount > 0
                    ? Math.min(Math.ceil(realShippingAmount) * 2, totalToPay)
                    : totalToPay
                  ).toLocaleString()}
                </p>
                {currentStep === reviewStep && paymentMethod === "COD" && (
                  <p className="text-[8px] leading-tight text-gray-400">COD advance amount is non-refundable</p>
                )}
              </button>

              {currentStep === contactStep && (
                <button onClick={handleStep1Next} className="flex-1 h-12 bg-brand text-white rounded-xl font-bold text-sm hover:bg-brandHi active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg">
                  Continue <i className="fa-solid fa-arrow-right text-xs" />
                </button>
              )}
              {currentStep === addressStep && (
                <button onClick={handleStep2Next} disabled={!address.trim()} className="flex-1 h-12 bg-brand text-white rounded-xl font-bold text-sm hover:bg-brandHi active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none">
                  Continue <i className="fa-solid fa-arrow-right text-xs" />
                </button>
              )}
              {/* COD chosen on the way in → one action, full width, plus a
                  quiet way back for a last-minute change of mind. */}
              {currentStep === reviewStep && codOnly && (
                <button
                  onClick={handleCodButton}
                  disabled={payBusy || !amountsSettled}
                  className="flex-1 min-w-0 h-12 rounded-xl font-bold text-[13px] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 border-2 bg-brand text-white border-brand shadow-lg"
                >
                  {isOrdering || pendingPay || isCalculatingShipping ? (
                    <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <i className="fa-solid fa-hand-holding-dollar text-[11px] opacity-80" />{" "}
                      {amountsSettled ? `Pay ₹${codAdvance.toLocaleString()} now` : "Pay on Delivery"}
                    </>
                  )}
                </button>
              )}

              {currentStep === reviewStep && !codOnly && (
                <>
                  {/* Pay on Delivery - outline until selected */}
                  <button
                    onClick={handleCodButton}
                    disabled={payBusy || !amountsSettled}
                    className={`flex-1 basis-0 min-w-0 h-12 px-2 rounded-xl font-bold text-[12px] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 border-2 ${
                      paymentMethod === "COD"
                        ? "bg-brand text-white border-brand shadow-lg"
                        : "bg-brand/10 text-brand border-brand hover:bg-brand/20"
                    }`}
                  >
                    <i className="fa-solid fa-hand-holding-dollar text-[11px] opacity-80" /> Pay on Delivery
                  </button>

                  {/* Pay Online - keeps the prepaid savings tooltip */}
                  <div className="relative flex-1 basis-0 min-w-0">
                    {!payBusy && amountsSettled && onlineSaving > 0 && (
                      <div className="pointer-events-none absolute -top-[26px] left-1/2 -translate-x-1/2 z-10">
                        <div className="savings-tip relative px-2 py-[3px] rounded-full bg-save text-white text-[9px] font-extrabold tracking-wide shadow-md shadow-save/40 whitespace-nowrap">
                          <i className="fa-solid fa-bolt text-[8px] mr-0.5" /> SAVE ₹{onlineSaving}
                          <span className="absolute left-1/2 -bottom-[3px] -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-save" />
                        </div>
                      </div>
                    )}
                    <button
                      onClick={handlePrepaidButton}
                      disabled={payBusy || !amountsSettled}
                      className={`w-full h-12 rounded-xl font-bold text-[13px] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 border-2 ${
                        paymentMethod === "PREPAID"
                          ? "bg-ink text-white border-ink shadow-lg"
                          : "bg-white text-ink border-ink hover:bg-ink/5"
                      }`}
                    >
                      {paymentMethod === "PREPAID" && (isOrdering || pendingPay || isCalculatingShipping) ? (
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      ) : (
                        <><i className="fa-solid fa-lock text-[10px] opacity-70" /> Pay Online</>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
            <style>{`
              @keyframes savingsFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-2px)} }
              .savings-tip{ animation: savingsFloat 1.8s ease-in-out infinite; }
            `}</style>
          </div>
      </div>

      {/* ── COD advance breakdown popup ──────────────────────────────────── */}
      {showCodSheet && (
        <div
          className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => !isOrdering && setShowCodSheet(false)}
        >
          <div
            className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl p-5 pb-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-ink">Cash / UPI on Delivery</h3>
              <button
                onClick={() => !isOrdering && setShowCodSheet(false)}
                className="text-gray-400 hover:text-gray-600 disabled:opacity-40"
                disabled={isOrdering}
              >
                <i className="fa-solid fa-xmark text-lg" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Cart value</span>
                <span className="font-semibold text-gray-800">
                  ₹{pricingDetails.subtotal.toLocaleString()}
                </span>
              </div>
              {giftWrapAmount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Gift wrap</span>
                  <span className="font-semibold text-gray-800">
                    ₹{giftWrapAmount.toLocaleString()}
                  </span>
                </div>
              )}
              {pricingDetails.discount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Discount</span>
                  <span className="font-semibold text-emerald-600">
                    −₹{pricingDetails.discount.toLocaleString()}
                  </span>
                </div>
              )}
              {/* One tap now opens this sheet at the same moment the switch to
                  COD re-triggers the shipping call, so these figures are
                  still prepaid-based for a beat. Showing a placeholder beats
                  showing a number the customer would watch change. */}
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Shipping</span>
                {!amountsSettled ? (
                  <AmountPlaceholder />
                ) : isShippingFree ? (
                  <span className="font-semibold">
                    <span className="text-gray-400 line-through mr-1">
                      ₹{Math.ceil(realShippingAmount).toLocaleString()}
                    </span>
                    <span className="text-emerald-600">FREE</span>
                  </span>
                ) : (
                  <span className="font-semibold text-gray-800">
                    ₹{Math.ceil(realShippingAmount).toLocaleString()}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">COD fee</span>
                {!amountsSettled ? (
                  <AmountPlaceholder />
                ) : codFee === 0 && freeShippingNow ? (
                  <span className="font-semibold text-emerald-600">FREE</span>
                ) : (
                  <span className="font-semibold text-gray-800">
                    ₹{codFee.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="border-t border-dashed border-gray-200 my-1" />

              <div className="flex items-center justify-between">
                <span className="font-bold text-ink">
                  Pay now (advance)
                </span>
                {!amountsSettled ? (
                  <AmountPlaceholder />
                ) : (
                  <span className="font-bold text-ink">
                    ₹{codAdvance.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Pay on delivery</span>
                {!amountsSettled ? (
                  <AmountPlaceholder />
                ) : (
                  <span className="font-semibold text-gray-800">
                    ₹{codRemaining.toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={handleSwitchToPrepaid}
              disabled={payBusy || !amountsSettled}
              className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 py-2 text-[13px] font-bold text-emerald-700 hover:bg-emerald-100 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              <i className="fa-solid fa-bolt text-[11px]" />{" "}
              {onlineSaving > 0 ? `Save ₹${onlineSaving.toLocaleString()} - pay online instead →` : "Pay online instead →"}
            </button>

            <button
              onClick={handleConfirmCod}
              disabled={!amountsSettled || isOrdering}
              className="mt-4 w-full h-12 bg-ink text-white rounded-xl font-bold text-sm hover:bg-brandHi active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 shadow-lg disabled:opacity-50"
            >
              {isOrdering ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />{" "}
                  Processing…
                </>
              ) : !amountsSettled ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />{" "}
                  Calculating…
                </>
              ) : (
                <>
                  <i className="fa-solid fa-lock text-xs opacity-70" /> Pay ₹
                  {codAdvance.toLocaleString()} Advance
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ── Modals ───────────────────────────────────────────────────────── */}
      <Suspense fallback={
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-10 h-10 border-2 border-brand border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <GoogleAddressFormModal
          isOpen={showMapModal}
          onClose={() => setShowMapModal(false)}
          onAddressConfirm={handleAddressConfirm}
          showNotification={showNotification}
          prefillName={
            isGuest
              ? guestName
              : profileName
          }
          prefillPhone={
            isGuest
              ? guestMobile
              : String(userProfile?.mobileNumber || "") || senderMobile || ""
          }
          isGuest={isGuest}
          initialData={addressForm}
        />
      </Suspense>

      <Suspense fallback={null}>
        <MobileNumberModal
          showMobileModal={showMobileModal}
          setShowMobileModal={setShowMobileModal}
          userProfile={userProfile}
          onSaveMobileNumber={handleSaveMobileNumber}
          showNotification={showNotification}
          isSaving={isSavingMobile}
        />
      </Suspense>

      {cancelFeedbackModal}

      {showCouponModal && (
        <div
          className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowCouponModal(false)}
        >
          <div
            className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[88vh] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center">
                  <i className="fa-solid fa-percent text-brand" />
                </div>
                <p className="font-bold text-gray-800">Available Coupons</p>
              </div>
              <button
                onClick={() => setShowCouponModal(false)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
              >
                <i className="fa-solid fa-xmark text-gray-500 text-sm" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto max-h-[calc(88vh-72px)] space-y-5">
              {/* Manual code entry - moved here from the checkout page */}
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Have a coupon code?
                </p>
                <CouponInput
                  key={appliedCoupon || "none"}
                  appliedCoupon={appliedCoupon}
                  discount={pricingDetails.discount}
                  isGuest={isGuest}
                  cartTotal={cartTotalAmount}
                  guestEmail={guestEmail.trim()}
                  guestMobile={guestMobile.trim()}
                  items={cartItems.map((i) => ({ productId: i.mongoId || i.id.split(":")[0] }))}
                  onCouponApplied={
                    isGuest ? handleGuestCouponApplied : handleCouponApplied
                  }
                  onCouponRemoved={
                    isGuest ? handleGuestCouponRemoved : handleCouponRemoved
                  }
                />
              </div>
              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                  Available coupons
                </p>
                <Suspense fallback={<ComponentLoader />}>
                  <CouponList
                    onCouponApplied={
                      isGuest ? handleGuestCouponApplied : handleCouponApplied
                    }
                    userId={userProfile?.userId}
                    isGuest={isGuest}
                    cartTotal={cartTotalAmount}
                    items={cartItems.map((i) => ({ productId: i.mongoId || i.id.split(":")[0] }))}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
