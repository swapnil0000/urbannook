// Every "Checkout" button goes through here, and it goes straight to /checkout:
// no offers sheet in between. Offers and coupons are browsed on purpose, from the
// product page chips ("View all" / "+N more"), which open PromotionUnlockSheet.
//
// `beforeGo` runs just before the move (the cart drawer closes itself there).
// window.__unCheckoutFx(go), if something registers it, may delay `go` for an effect.
// Nothing registers it now (the Santa flight made checkout wait seconds and janked
// low-end phones), so checkout goes at once.
export const requestCheckout = (navigate, beforeGo) => {
  const go = () => {
    if (typeof beforeGo === 'function') beforeGo();
    navigate('/checkout');
  };
  const fx = typeof window !== 'undefined' ? window.__unCheckoutFx : null;
  if (typeof fx === 'function') fx(go); else go();
};
