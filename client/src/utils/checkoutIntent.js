// Every "Checkout" button goes through here.
//
// From the cart drawer itself the button goes straight on to /checkout (`beforeGo` closes the drawer).
// From anywhere else (product page "Buy now", Offers page, offers sheet, wishlist) it opens the CART DRAWER
// first, so the shopper sees every detail (items, offers, free gifts, total) before the payment page,
// and the drawer's own "Proceed to checkout" button takes them on.
//
// window.__unCheckoutFx(go), if something registers it, may delay `go` for an effect.
// Nothing registers it now (the Santa flight made checkout wait seconds and janked
// low-end phones), so checkout goes at once.
export const openCartToReview = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('openCartDrawer'));
};

export const requestCheckout = (navigate, beforeGo) => {
  if (typeof beforeGo !== 'function') { openCartToReview(); return; }
  const go = () => {
    beforeGo();
    navigate('/checkout');
  };
  const fx = typeof window !== 'undefined' ? window.__unCheckoutFx : null;
  if (typeof fx === 'function') fx(go); else go();
};
