import { createSlice } from '@reduxjs/toolkit';

// --- Guest Cart localStorage helpers ---
const GUEST_CART_KEY = 'guestCart';
const GUEST_ID_KEY = 'guestId';
// Seasonal gift-wrap intent (boolean only — price is never trusted from here,
// always re-fetched live from the offers config on read and, authoritatively,
// at checkout). Separate key so it survives independently of the item list.
const GUEST_GIFT_WRAP_KEY = 'guestGiftWrap';
// Which note option(s) (birthday/rakhi/none) the guest picked, alongside the
// gift-wrap boolean above — multi-select, stored as a JSON array.
const GUEST_GIFT_NOTE_KEY = 'guestGiftWrapNote';

export const getOrCreateGuestId = () => {
  let guestId = localStorage.getItem(GUEST_ID_KEY);
  if (!guestId) {
    guestId = 'guest_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem(GUEST_ID_KEY, guestId);
  }
  return guestId;
};

const saveGuestCart = (items) => {
  try {
    const json = JSON.stringify(items);
    localStorage.setItem(GUEST_CART_KEY, json);
  } catch (e) {
    console.error('[saveGuestCart] Failed to save:', e);
  }
};

export const loadGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return parsed;
  } catch (e) {
    console.error('[loadGuestCart] Error parsing:', e);
    return [];
  }
};

export const clearGuestCart = () => {
  localStorage.removeItem(GUEST_CART_KEY);
  localStorage.removeItem(GUEST_GIFT_WRAP_KEY);
  localStorage.removeItem(GUEST_GIFT_NOTE_KEY);
};

const loadGuestGiftWrap = () => localStorage.getItem(GUEST_GIFT_WRAP_KEY) === 'true';
const saveGuestGiftWrap = (selected) => {
  try {
    localStorage.setItem(GUEST_GIFT_WRAP_KEY, selected ? 'true' : 'false');
  } catch (e) {
    console.error('[saveGuestGiftWrap] Failed to save:', e);
  }
};

const loadGuestGiftNote = () => {
  try {
    const raw = localStorage.getItem(GUEST_GIFT_NOTE_KEY);
    const parsed = raw ? JSON.parse(raw) : ['none'];
    return Array.isArray(parsed) && parsed.length ? parsed : ['none'];
  } catch {
    return ['none'];
  }
};
const saveGuestGiftNote = (noteOptions) => {
  try {
    localStorage.setItem(GUEST_GIFT_NOTE_KEY, JSON.stringify(noteOptions?.length ? noteOptions : ['none']));
  } catch (e) {
    console.error('[saveGuestGiftNote] Failed to save:', e);
  }
};

// Free gifts the shopper CLAIMED (explicit claiming — nothing is ever added automatically).
// Only {promotionId, productId, variantSku, quantity}: the server re-validates every claim against the
// live cart on each pricing call and at order time, so this list can never grant anything by itself.
// Kept in its own key so it survives refreshes and the guest → login switch.
const CLAIMED_GIFTS_KEY = 'claimedGifts';
export const giftClaimKey = (g) => `${g.promotionId}:${g.productId}:${g.variantSku || ''}`;
const loadClaimedGifts = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const parsed = JSON.parse(localStorage.getItem(CLAIMED_GIFTS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((g) => g && g.promotionId && g.productId) : [];
  } catch {
    return [];
  }
};
const saveClaimedGifts = (claims) => {
  try {
    if (claims.length) localStorage.setItem(CLAIMED_GIFTS_KEY, JSON.stringify(claims));
    else localStorage.removeItem(CLAIMED_GIFTS_KEY);
  } catch (e) {
    console.error('[saveClaimedGifts] Failed to save:', e);
  }
};

// Offers the shopper applied themselves (admin applyMode "manual", e.g. ₹100 off a
// katana): promotion ids only. Sent with every pricing call and the order; the
// server still decides whether the cart qualifies. Same storage pattern as gifts.
const APPLIED_OFFERS_KEY = 'appliedOffers';
const loadAppliedOffers = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const parsed = JSON.parse(localStorage.getItem(APPLIED_OFFERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean).slice(0, 20) : [];
  } catch {
    return [];
  }
};
const saveAppliedOffers = (ids) => {
  try {
    if (ids.length) localStorage.setItem(APPLIED_OFFERS_KEY, JSON.stringify(ids));
    else localStorage.removeItem(APPLIED_OFFERS_KEY);
  } catch (e) {
    console.error('[saveAppliedOffers] Failed to save:', e);
  }
};

const isGuest = () => !localStorage.getItem('authToken');

// The guest cart as stored in this browser. On the SSR server (no
// localStorage) it is always empty; a server-rendered page loads the real one
// after hydration with restoreGuestCart, so the first client render matches
// the HTML.
const guestCartState = () => {
  const hasStorage = typeof window !== 'undefined' && !!window.localStorage;
  const loggedIn = hasStorage && !!localStorage.getItem('authToken');
  const items = hasStorage && !loggedIn ? loadGuestCart() : [];
  return {
    items,
    totalQuantity: items.reduce((t, i) => t + (i.quantity || 0), 0),
    totalAmount: items.reduce((t, i) => t + ((i.price || 0) * (i.quantity || 0)), 0),
    // Boolean only — see GUEST_GIFT_WRAP_KEY comment above for why no price lives here.
    giftWrap: hasStorage && !loggedIn ? loadGuestGiftWrap() : false,
    giftWrapNoteOptions: hasStorage && !loggedIn ? loadGuestGiftNote() : ['none'],
    claimedGifts: loadClaimedGifts(),
    appliedOffers: loadAppliedOffers(),
  };
};

// Load persisted guest cart on app start — only for guests, not logged-in users
const initialState = {
  ...guestCartState(),
  lastSuccessfulAdd: null,
  addSequence: 0,
  selections: {}, // Managed by productId: { quantity, variant }
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    // Explicit free-gift claiming (see giftClaimKey above).
    claimGift: (state, action) => {
      const g = action.payload;
      if (!g?.promotionId || !g?.productId) return;
      const key = giftClaimKey(g);
      const existing = state.claimedGifts.find((c) => giftClaimKey(c) === key);
      if (existing) existing.quantity = Math.max(1, Number(g.quantity) || 1);
      else state.claimedGifts.push({ promotionId: String(g.promotionId), productId: g.productId, variantSku: g.variantSku || '', quantity: Math.max(1, Number(g.quantity) || 1) });
      saveClaimedGifts(state.claimedGifts);
    },
    unclaimGift: (state, action) => {
      state.claimedGifts = state.claimedGifts.filter((c) => giftClaimKey(c) !== action.payload);
      saveClaimedGifts(state.claimedGifts);
    },
    // Drops claims the server said are no longer valid (keys), so they are never re-sent.
    pruneGiftClaims: (state, action) => {
      const drop = new Set(action.payload || []);
      if (!drop.size) return;
      state.claimedGifts = state.claimedGifts.filter((c) => !drop.has(giftClaimKey(c)));
      saveClaimedGifts(state.claimedGifts);
    },
    // Shopper tapped Apply / Remove on a manual offer (see APPLIED_OFFERS_KEY above).
    applyOffer: (state, action) => {
      const id = String(action.payload || '');
      if (!id || state.appliedOffers.includes(id)) return;
      state.appliedOffers = [...state.appliedOffers, id].slice(-20);
      saveAppliedOffers(state.appliedOffers);
    },
    removeOffer: (state, action) => {
      state.appliedOffers = state.appliedOffers.filter((id) => id !== String(action.payload || ''));
      saveAppliedOffers(state.appliedOffers);
    },
    recordSuccessfulAdd: (state, action) => {
      state.addSequence += 1;
      state.lastSuccessfulAdd = { ...action.payload, sequence: state.addSequence };
    },
    // After hydrating a server-rendered page: load this browser's guest cart
    // (the server rendered it empty). No-op change for logged-in users, whose
    // cart comes from the API (useCartSync).
    restoreGuestCart: (state) => {
      if (state.items.length) return;
      Object.assign(state, guestCartState());
    },
    updateSelection: (state, action) => {
      const { productId, quantity, variant } = action.payload;
      state.selections[productId] = {
        quantity: quantity || 1,
        variant: variant || 'N/A'
      };
    },

    addItem: (state, action) => {
      const { id, name, price, image, quantity = 1, mongoId, selectedVariant, giftWrapEligible, sku } = action.payload;
      const effectiveVariant = selectedVariant || 'N/A';
      const itemId = mongoId || id;
      
      const existingItem = state.items.find(item => 
        (item.mongoId === itemId || item.id === itemId) && 
        (item.selectedVariant || 'N/A') === (effectiveVariant)
      );
      const previousSubtotal = state.totalAmount;
      const previousQuantity = existingItem?.quantity || 0;

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        state.items.push({
          id: itemId,
          mongoId: itemId,
          name,
          price: Number(price) || 0,
          image,
          quantity,
          selectedVariant: effectiveVariant,
          giftWrapEligible: !!giftWrapEligible,
          sku: sku || '' // variant SKU → GA4/Google Ads item_id (analytics only)
        });
      }

      state.totalQuantity += quantity;
      state.totalAmount += (Number(price) || 0) * quantity;
      if (quantity > 0) {
        state.addSequence += 1;
        state.lastSuccessfulAdd = { productId: itemId, selectedVariant: effectiveVariant, quantity, previousQuantity, previousSubtotal, sequence: state.addSequence };
      }

      // Persist to localStorage for guest users so cart survives refresh
      const isGuestUser = isGuest();
      if (isGuestUser) {
        getOrCreateGuestId();
        saveGuestCart(state.items);
      }
    },

    removeItem: (state, action) => {
      const { id, selectedVariant } = action.payload;
      const effectiveVariant = selectedVariant || 'N/A';
      
      const existingItem = state.items.find(item => 
        (item.id === id || item.mongoId === id) && 
        (item.selectedVariant || 'N/A') === (effectiveVariant)
      );

      if (existingItem) {
        state.totalQuantity -= existingItem.quantity;
        state.totalAmount -= (Number(existingItem.price) || 0) * existingItem.quantity;
        state.items = state.items.filter(item => 
          !((item.id === id || item.mongoId === id) && (item.selectedVariant || 'N/A') === (effectiveVariant))
        );
      }

      // Cart emptied out via individual removals (not "Clear cart") — gift
      // wrap must not survive it either, otherwise re-adding any product
      // later silently resurrects a stale "added" state never re-confirmed.
      if (state.items.length === 0 && state.giftWrap) {
        state.giftWrap = false;
        state.giftWrapNoteOptions = ['none'];
        if (isGuest()) {
          saveGuestGiftWrap(false);
          saveGuestGiftNote(['none']);
        }
      }

      if (isGuest()) {
        saveGuestCart(state.items);
      }
    },

    updateQuantity: (state, action) => {
      const { id, quantity, selectedVariant } = action.payload;
      const effectiveVariant = selectedVariant || 'N/A';
      
      const existingItem = state.items.find(item => 
        (item.id === id || item.mongoId === id) && 
        (item.selectedVariant || 'N/A') === (effectiveVariant)
      );

      if (existingItem && quantity > 0) {
        const diff = quantity - existingItem.quantity;
        const previousSubtotal = state.totalAmount;
        const previousQuantity = existingItem.quantity;
        existingItem.quantity = quantity;
        state.totalQuantity += diff;
        state.totalAmount += diff * (Number(existingItem.price) || 0);
        if (diff > 0) {
          state.addSequence += 1;
          state.lastSuccessfulAdd = { productId: id, selectedVariant: effectiveVariant, quantity: diff, previousQuantity, previousSubtotal, sequence: state.addSequence };
        }
      }

      if (isGuest()) {
        saveGuestCart(state.items);
      }
    },

    clearCart: (state) => {
      state.items = [];
      state.totalQuantity = 0;
      state.totalAmount = 0;
      state.selections = {};
      state.giftWrap = false;
      state.giftWrapNoteOptions = ['none'];
      state.claimedGifts = []; // an emptied cart (e.g. after an order) forgets its gift claims
      saveClaimedGifts([]);
      state.appliedOffers = []; // ...and the offers the shopper applied
      saveAppliedOffers([]);
    },

    // Sets the gift-wrap boolean intent + which note option(s) were picked
    // (multi-select array). Guests persist both to localStorage (same pattern
    // as guest cart items); logged-in users don't need to — their intent
    // lives server-side (Cart.giftWrap/giftWrapNoteOptions), toggled via
    // useToggleGiftWrapMutation, this reducer just mirrors it locally for
    // immediate UI feedback.
    setGiftWrap: (state, action) => {
      const { selected, noteOptions } = typeof action.payload === 'object'
        ? action.payload
        : { selected: action.payload, noteOptions: state.giftWrapNoteOptions };
      state.giftWrap = !!selected;
      state.giftWrapNoteOptions = state.giftWrap
        ? (Array.isArray(noteOptions) && noteOptions.length ? noteOptions : ['none'])
        : ['none'];
      if (isGuest()) {
        saveGuestGiftWrap(state.giftWrap);
        saveGuestGiftNote(state.giftWrapNoteOptions);
      }
    },

    syncCartFromProfile: (state, action) => {
      const profileCartItems = action.payload || [];
      state.items = profileCartItems.map(item => {
        let quantity = 1;
        if (typeof item.quantity === 'number') {
          quantity = item.quantity;
        } else if (item.quantity !== null && typeof item.quantity === 'object') {
          quantity = typeof item.quantity.quantity === 'number' ? item.quantity.quantity : 1;
        }
        const getPrice = () => {
          if (typeof item.price === 'number') return item.price;
          if (item.variantDetails && item.variantDetails.length > 0) {
            const selectedVariant = item.selectedVariant || 'N/A';
            const variant = item.variantDetails.find(v => v.variantName === selectedVariant);
            return Number(variant?.variantPrice) || Number(item.variantDetails[0].variantPrice) || 0;
          }
          return Number(item.price) || 0;
        };

        return {
          id: item.productId || item._id,
          mongoId: item.productId || item._id,
          name: item.productName || item.name,
          variantTitleTemplate: item.variantTitleTemplate || '',
          price: getPrice(),
          image: item.productImage || item.image || item.productImg,
          quantity,
          selectedVariant: item.selectedVariant || 'N/A',
          // Variant SKU → GA4/Google Ads item_id (analytics only)
          sku: item.variantDetails?.find(v => v.variantName === (item.selectedVariant || 'N/A'))?.sku || item.sku || ''
        };
      });

      state.totalQuantity = state.items.reduce((total, item) => total + item.quantity, 0);
      state.totalAmount = state.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    },

    setCartItems: (state, action) => {
      const cartData = action.payload || [];

      let cartItems = [];

      if (Array.isArray(cartData)) {
        if (cartData.length > 0 && cartData[0]?.items) {
          cartItems = cartData[0].items;
        } else {
          cartItems = cartData;
        }
      } else if (cartData && typeof cartData === 'object') {
        if (cartData.availableItems && Array.isArray(cartData.availableItems)) {
          cartItems = cartData.availableItems;
        } else if (cartData.items && Array.isArray(cartData.items)) {
          cartItems = cartData.items;
        } else if (cartData.data && Array.isArray(cartData.data)) {
          cartItems = cartData.data;
        }
      }

      if (!Array.isArray(cartItems)) {
        cartItems = [];
      }

      state.items = cartItems.map(item => {
        let quantity = 1;
        const rawQty = item.quantity;
        if (typeof rawQty === 'number') {
          quantity = rawQty;
        } else if (rawQty !== null && typeof rawQty === 'object') {
          quantity = typeof rawQty.quantity === 'number' ? rawQty.quantity : 1;
        }

        const price = typeof item.price === 'number' ? item.price : (Number(item.price?.price) || 0);

        return {
          id: item.productId || item._id,
          mongoId: item.productId || item._id,
          name: item.name || item.productName,
          variantTitleTemplate: item.variantTitleTemplate || '',
          price,
          image: item.image || item.productImage || item.productImg,
          quantity,
          selectedVariant: item.selectedVariant || 'N/A',
          giftWrapEligible: !!item.giftWrapEligible
        };
      });

      state.totalQuantity = state.items.reduce((total, item) => total + (item.quantity || 0), 0);
      state.totalAmount = state.items.reduce((total, item) => total + ((item.price || 0) * (item.quantity || 0)), 0);

      // Logged-in gift-wrap intent lives server-side (Cart.giftWrap) — mirror
      // it into redux whenever the server cart response carries it, so the
      // widget reads one consistent `state.cart.giftWrap` regardless of
      // guest vs logged-in.
      if (cartData && typeof cartData === 'object' && cartData.giftWrap) {
        state.giftWrap = !!cartData.giftWrap.selected;
        const serverNotes = cartData.giftWrap.noteOptions;
        state.giftWrapNoteOptions = Array.isArray(serverNotes) && serverNotes.length ? serverNotes : ['none'];
      }
    },
  },
});

export const { claimGift, unclaimGift, pruneGiftClaims, applyOffer, removeOffer, recordSuccessfulAdd, restoreGuestCart, addItem, removeItem, updateQuantity, clearCart, syncCartFromProfile, setCartItems, updateSelection, setGiftWrap } = cartSlice.actions;

export default cartSlice.reducer;
