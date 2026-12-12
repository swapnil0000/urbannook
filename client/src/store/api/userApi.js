import { apiSlice } from "./apiSlice";
import { getApiV2Url } from '../../config/appUrls';
import { unpackCards } from "../../utils/cardTable";
import { getApiUrl } from "../../config/appUrls";
import { recordSuccessfulAdd } from "../slices/cartSlice";

const cartAddSnapshot = (state, productId, variant) => ({
  previousSubtotal: state.cart.totalAmount,
  previousQuantity: state.cart.items
    .filter((item) => String(item.productId || item.mongoId || item.id) === String(productId)
      && (item.selectedVariant || "N/A") === (variant || "N/A"))
    .reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
});

async function recordCartMutationAdd(data, { dispatch, getState, queryFulfilled }) {
  const before = cartAddSnapshot(getState(), data.productId, data.variant);
  try {
    await queryFulfilled;
    dispatch(recordSuccessfulAdd({
      productId: data.productId,
      selectedVariant: data.variant || "N/A",
      quantity: Number(data.quantity) || 1,
      ...before,
    }));
  } catch {
    // A failed add must never open the promotion sheet.
  }
}

export const userApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Profile APIs
    getUserProfile: builder.query({
      query: () => "user/profile",
      providesTags: ["User"],
    }),
    updateUserProfile: builder.mutation({
      query: (userData) => ({
        url: "user/profile/update",
        method: "PATCH",
        body: userData,
      }),
      invalidatesTags: ["User"],
    }),

    // Cart APIs
    addToCart: builder.mutation({
      query: (data) => ({
        url: "user/cart/add",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Cart"],
      onQueryStarted: recordCartMutationAdd,
    }),
    updateCart: builder.mutation({
      query: (data) => ({
        url: "user/cart/update",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Cart"],
      onQueryStarted: (data, api) => data.action === "add" ? recordCartMutationAdd(data, api) : undefined,
    }),
    mergeGuestCart: builder.mutation({
      query: (data) => ({
        url: "user/cart/merge",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Cart"],
    }),
    // Debounced write of an in-progress GUEST checkout (Contact-step details +
    // current cart) — no auth needed, keyed by anonymousId. See
    // guestCart.route.js / server-side syncGuestCartService.
    syncGuestCart: builder.mutation({
      query: (data) => ({
        url: "guest-cart/sync",
        method: "POST",
        body: data,
      }),
    }),
    toggleGiftWrap: builder.mutation({
      query: ({ selected, noteOptions } = {}) => ({
        url: "user/cart/gift-wrap",
        method: "POST",
        body: { selected, noteOptions },
      }),
      invalidatesTags: ["Cart"],
    }),
    removeFromCart: builder.mutation({
      query: (productId) => ({
        url: `user/cart/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Cart"],
    }),
    getCart: builder.query({
      query: () => "user/cart/get",
      providesTags: ["Cart"],
      keepUnusedDataFor: 0, // Never cache cart — always fetch fresh
    }),
    clearCart: builder.mutation({
      query: () => ({
        url: "user/cart/clear",
        method: "DELETE",
      }),
      invalidatesTags: ["Cart"],
    }),

    // Wishlist APIs
    addToWishlist: builder.mutation({
      query: (data) => ({
        url: "user/wishlist/add",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Wishlist", "User"],
    }),
    getWishlist: builder.query({
      query: () => "user/wishlist/get",
      providesTags: ["Wishlist", "User"],
    }),
    removeFromWishlist: builder.mutation({
      query: (productId) => ({
        url: `user/wishlist/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Wishlist", "User"],
    }),

    orderHistory: builder.query({
      // The query argument is an account-specific cache key, never authority.
      query: () => ({
        url: "user/order/history",
        method: "POST",
        body: {},
      }),
      providesTags: ["Orders"],
    }),

    // Customer order experience: one consolidated read per order (payment, items, pricing, shipments),
    // light rows for the archive, and the admin-linked "complete your collection" products. Money and
    // tracking state — refetched on every mount, never served stale.
    getOrderView: builder.query({
      query: (orderId) => ({ url: `user/order/view/${encodeURIComponent(orderId)}`, method: "GET" }),
      keepUnusedDataFor: 0,
      providesTags: ["Orders"],
    }),
    getOrderSummaries: builder.query({
      query: () => ({ url: "user/orders/summaries", method: "GET" }),
      keepUnusedDataFor: 0,
      providesTags: ["Orders"],
    }),
    getOrderRecommendations: builder.query({
      query: (orderId) => ({ url: `user/order/recommendations/${encodeURIComponent(orderId)}`, method: "GET" }),
    }),
    // Presigned link to an invoice that already exists (the page only offers it when one does).
    getInvoiceLink: builder.mutation({
      query: (razorpayOrderId) => ({ url: "user/order/generate-invoice", method: "POST", body: { razorpayOrderId } }),
    }),

    // Coupon APIs
    applyCoupon: builder.mutation({
      // paymentMethod: the quote (summary.subtotal) is priced for it - prepaid-only offers.
      query: ({ couponCode, email, paymentMethod, appliedOffers }) => ({
        url: "coupon/apply",
        method: "POST",
        body: { couponCodeName: couponCode, email, paymentMethod, appliedOffers },
      }),
      invalidatesTags: ["User"],
    }),
    // `items` (cart productIds) only matters for guests — a logged-in
    // user's cart is read server-side instead, so it's safe to pass
    // undefined/omit for that case. Needed so a product-gated coupon
    // (Coupon.eligibleProductIds) is filtered out of this list until the
    // required product is actually in the (guest) cart.
    getAvailableCoupons: builder.query({
      query: (arg) => {
        const { userId, items } = typeof arg === "object" && arg !== null ? arg : { userId: arg };
        return {
          url: "coupon/list",
          method: "POST",
          body: { userId, items },
        };
      },
      providesTags: ["Coupon"],
    }),
    // "Offers & Discounts" cards — admin coupons, never including the code itself.
    getCouponOffers: builder.query({
      // _for only keys the cache (guest / signed in); the server reads the session.
      query: (arg) => ({ url: `${getApiV2Url()}/coupons/offers`, params: { _for: arg || "guest" } }),
      providesTags: ["Coupon"],
      keepUnusedDataFor: 60,
    }),
    // Releases a code only after the server confirms the verified mobile number.
    revealCouponCode: builder.mutation({
      query: ({ couponId, mobile }) => ({
        url: "coupon/reveal",
        method: "POST",
        body: { couponId, mobile },
      }),
    }),
    // Look up a single coupon by exact code (used by guests for hidden/secret codes).
    // Same endpoint as the list — returns [] if the code is unknown.
    // Accepts a bare code, or { code, email, mobile } — a guest's email/mobile only
    // ever unlock a coupon the admin assigned to that email/mobile.
    lookupCoupon: builder.mutation({
      query: (arg) => ({
        url: "coupon/list",
        method: "POST",
        body: typeof arg === "string" ? { code: arg } : arg,
      }),
    }),

    // Community APIs
    joinCommunity: builder.mutation({
      query: (data) => ({
        url: "join/community",
        method: "POST",
        body: data,
      }),
    }),
    getRazorpayKey: builder.query({
      query: () => "rp/get-key",
    }),
    createOrder: builder.mutation({
      query: (data) => ({
        url: "user/create-order",
        method: "POST",
        body: data,
      }),
    }),
    createGuestOrder: builder.mutation({
      query: (data) => ({
        url: "guest/create-order",
        method: "POST",
        body: data,
      }),
    }),

    // Contact APIs
    submitContact: builder.mutation({
      query: (contactData) => ({
        url: "contact/submit",
        method: "POST",
        body: contactData,
      }),
    }),

    /* Customization request. Sent as FormData because the reference picture is
       optional — prepareHeaders deliberately sets no Content-Type, so the
       browser adds the multipart boundary itself. Lands in the same admin
       inbox as contact messages, under the "Customization" subject. */
    submitCustomization: builder.mutation({
      query: (form) => ({
        url: "contact/customization",
        method: "POST",
        body: form,
      }),
    }),

    // Invoice APIs
    generateInvoice: builder.mutation({
      queryFn: async (data, api, _extraOptions, baseQuery) => {
        try {
          // Get the base URL from the config
          const baseUrl = getApiUrl();
          
          // Get token from state or localStorage
          const state = api.getState();
          let token = state.auth?.token;
          
          if (!token) {
            token = localStorage.getItem('authToken');
          }
          
          const response = await fetch(`${baseUrl}/user/order/generate-invoice`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              ...(token && { 'Authorization': `Bearer ${token}` }),
            },
            body: JSON.stringify(data),
          });
          
          if (!response.ok) {
            let errorData = {};
            try {
              errorData = await response.json();
            } catch (e) {
              errorData = { message: response.statusText };
            }
            return { error: { status: response.status, data: errorData } };
          }
          
          // Get the blob from response
          const blob = await response.blob();
          
          // Verify it's actually a blob
          if (!(blob instanceof Blob)) {
            return { error: { status: 'INVALID_RESPONSE', data: { message: 'Invalid response format' } } };
          }
          
          return { data: blob };
        } catch (error) {
          console.error('Fetch error:', error);
          return { error: { status: 'FETCH_ERROR', data: { message: error.message } } };
        }
      },
    }),

    // Address APIs
    searchAddress: builder.mutation({
      query: (searchInput) => ({
        url: "user/address/search",
        method: "POST",
        body: { userSearchInput: searchInput },
      }),
    }),
    getAddressSuggestions: builder.mutation({
      query: ({ lat, long }) => ({
        url: "user/address/suggestion",
        method: "POST",
        body: { lat, long },
      }),
    }),
    createAddress: builder.mutation({
      query: (addressData) => ({
        url: "user/address/create",
        method: "POST",
        body: addressData,
      }),
      invalidatesTags: ["Address"],
    }),
    getSavedAddresses: builder.query({
      query: () => "user/address/saved",
      providesTags: ["Address"],
    }),
    updateAddress: builder.mutation({
      query: (addressData) => ({
        url: "user/address/update",
        method: "POST",
        body: addressData,
      }),
      invalidatesTags: ["Address"],
    }),
    deleteAddress: builder.mutation({
      query: (addressId) => ({
        url: "user/address/delete",
        method: "POST",
        body: { addressId },
      }),
      invalidatesTags: ["Address"],
    }),

    // Shipping APIs
    calculateShipping: builder.mutation({
      query: (data) => ({
        url: "sp-rate/cal",
        method: "POST",
        body: data,
      }),
    }),

    // Free shipping offer — admin-configured cart-value threshold.
    // keepUnusedDataFor: 0 so an admin toggle (isActive on/off) is reflected on
    // the next page load instead of being served from a stale 60s RTK cache —
    // otherwise flipping the offer off in admin appeared not to work until the
    // cache expired.
    getFreeShippingOffer: builder.query({
      query: () => `${getApiV2Url()}/free-shipping`,
      keepUnusedDataFor: 0,
    }),
    // Gift wrap offer — seasonal, admin-toggled cart add-on (e.g.
    // Rakhi/Diwali). Same keepUnusedDataFor: 0 rationale as above: an admin
    // switching it off must be reflected immediately, not after a stale cache.
    getGiftWrapOffer: builder.query({
      query: () => "offers/gift_wrap",
      keepUnusedDataFor: 0,
    }),
    // ── Promotion Engine V2 Display API (2026-10-09) ───────────────────────
    // The legacy combo-banner system (getFreeShippingBanner/
    // getAllFreeShippingBanners, backed by the now-deleted cart-rule
    // adapter/offers collection) and the generic cart-rule evaluator
    // (evaluateCartRules, /cart-rules/evaluate) were deleted entirely —
    // every discount/promotion signal the storefront needs now comes from
    // these three endpoints (promotion.controller.js's display
    // controllers), already sanitized through promotionPresentation
    // .service.js (never raw conditionTree/rewards). `keepUnusedDataFor: 0`
    // on all three so an admin toggling a promotion is reflected on the next
    // fetch, not served from a stale cache.
    //
    // UI consuming this data is still to be (re)built — these hooks are the
    // data-fetching layer only, deliberately shipped ahead of any component
    // using them, same convention as the Promotion V2 hooks this replaces.
    getProductPromotions: builder.query({
      query: (productId) => `${getApiV2Url()}/products/${encodeURIComponent(productId)}/offers`,
      keepUnusedDataFor: 0,
    }),
    getCartPromotions: builder.query({
      query: ({ items, placement = "cart", subtotal, couponCode, addedItem, previewPromotionIds, claimedGifts, appliedOffers } = {}) => ({
        url: "promotions/display/cart",
        method: "POST",
        body: { items: items || [], placement, subtotal, couponCode, addedItem, previewPromotionIds, claimedGifts, appliedOffers },
      }),
      keepUnusedDataFor: 0,
    }),
    getCheckoutPromotions: builder.query({
      // paymentMethod: prepaid-only offers are priced for the method picked on the page.
      // appliedOffers: offers the shopper applied (admin applyMode "manual").
      query: ({ items, subtotal, customerType, orderCount, deliveryAddress, couponCode, paymentMethod, appliedOffers } = {}) => ({
        url: "promotions/display/checkout",
        method: "POST",
        body: { items: items || [], subtotal, customerType, orderCount, deliveryAddress, couponCode, paymentMethod, appliedOffers },
      }),
      keepUnusedDataFor: 0,
    }),
    // Homepage combo cards — promotions with placements including "home"
    // whose conditionTree names exactly 2 products (a "buy A+B together"
    // shape). Server resolves the 2 products, runs the SAME evaluatePromotions
    // engine checkout uses against a hypothetical 1-each cart, and returns
    // the real computed mrp/price/save — nothing here is a parallel pricing
    // system. keepUnusedDataFor: 0 so an admin edit is reflected immediately.
    getHomeComboOffers: builder.query({
      // ?lite=1: no variant lists (only the combo-builder sheet reads them; see getHomeComboOffersFull).
      query: () => `${getApiV2Url()}/home/offers?lite=1`,
      keepUnusedDataFor: 0,
    }),
    // The same offers with variant lists, fetched when a combo-builder sheet opens (?dedupe=1: repeated cards sent once).
    getHomeComboOffersFull: builder.query({
      query: () => `${getApiV2Url()}/home/offers?dedupe=1`,
      transformResponse: (res) => (res?.data ? { ...res, data: unpackCards(res.data) } : res),
      keepUnusedDataFor: 0,
    }),
  }),
});

export const {
  useGetUserProfileQuery,
  useUpdateUserProfileMutation,
  useAddToCartMutation,
  useUpdateCartMutation,
  useMergeGuestCartMutation,
  useSyncGuestCartMutation,
  useToggleGiftWrapMutation,
  useRemoveFromCartMutation,
  useGetCartQuery,
  useClearCartMutation,
  useAddToWishlistMutation,
  useGetWishlistQuery,
  useRemoveFromWishlistMutation,
  useOrderHistoryQuery,
  useGetOrderViewQuery,
  useGetOrderSummariesQuery,
  useGetOrderRecommendationsQuery,
  useGetInvoiceLinkMutation,
  useApplyCouponMutation,
  useGetAvailableCouponsQuery,
  useGetCouponOffersQuery,
  useRevealCouponCodeMutation,
  useLookupCouponMutation,
  useGetRazorpayKeyQuery,
  useCreateOrderMutation,
  useCreateGuestOrderMutation,
  useJoinCommunityMutation,
  useSubmitContactMutation,
  useSubmitCustomizationMutation,
  useGenerateInvoiceMutation,
  useSearchAddressMutation,
  useGetAddressSuggestionsMutation,
  useCreateAddressMutation,
  useGetSavedAddressesQuery,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useCalculateShippingMutation,
  useGetFreeShippingOfferQuery,
  useGetGiftWrapOfferQuery,
  useGetProductPromotionsQuery,
  useGetCartPromotionsQuery,
  useGetCheckoutPromotionsQuery,
  useGetHomeComboOffersQuery,
  useGetHomeComboOffersFullQuery,
} = userApi;
