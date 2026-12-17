// Every "Checkout" button goes through here. PromotionUnlockSheet (mounted at
// the app root) checks the cart for an offer that is one step away or a free
// gift not yet claimed, and shows it once with "Continue to checkout";
// otherwise it goes straight to /checkout. The cart is the source of truth,
// so it doesn't matter where or when the items were added.
//
// `beforeGo` runs just before the move (the cart drawer closes itself there).
// A Christmas campaign can register window.__unCheckoutFx(go): it plays Santa's
// flight and calls `go` when it lands, so the checkout opens as the sleigh
// leaves. Nothing registered (no campaign) = it goes at once, exactly as before.
export const requestCheckout = (navigate, beforeGo) => {
  const go = () => {
    if (typeof beforeGo === 'function') beforeGo();
    if (typeof window !== 'undefined' && window.__unOfferSheetReady) {
      window.dispatchEvent(new CustomEvent('un:checkout-intent'));
    } else {
      navigate('/checkout');
    }
  };
  const fx = typeof window !== 'undefined' ? window.__unCheckoutFx : null;
  if (typeof fx === 'function') fx(go); else go();
};
