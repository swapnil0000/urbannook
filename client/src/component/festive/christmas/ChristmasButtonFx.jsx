import { useEffect } from 'react';
import { useChristmasEffects, santaThen } from './xmasEffects';
import { afterPageLoad } from './afterLoad';

// the buttons that put something in the bag, by what they say ("Add to Cart", "Buy Now")
const BAG_BUTTON = /^(add to cart|buy now)\b/i;

/**
 * Christmas only, wherever the shopper is:
 *  - a burst of gold stars from Add to Cart and Buy Now (one click listener for the whole site, so no button
 *    component is touched);
 *  - every checkout button (they all go through utils/checkoutIntent.requestCheckout) first sends Santa across
 *    the screen in a snowfall and opens the checkout as he leaves. The cart's prices are computed by the server
 *    as usual in the background; the flight only delays the move by about two and a half seconds.
 * Renders nothing.
 */
const ChristmasButtonFx = () => {
  const { celebrate, enabled } = useChristmasEffects();
  useEffect(() => {
    if (!enabled) return undefined;
    // the sleigh picture (the biggest effect file) is fetched quietly once the page is idle, so the first flight is instant
    let cancelled = false;
    afterPageLoad().then(() => {
      if (cancelled || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const img = new Image();
      img.fetchPriority = 'low';
      img.src = '/christmas/assets/santa-flight.webp';
    });
    let last = 0;
    const onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('button, a') : null;
      if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
      const label = (btn.getAttribute('aria-label') || btn.innerText || btn.textContent || '').trim();
      if (!BAG_BUTTON.test(label)) return;
      const now = Date.now();
      if (now - last < 600) return; // a double tap is one burst
      last = now;
      celebrate(['stars'], { currentTarget: btn });
    };
    document.addEventListener('click', onClick, true);

    // the button being tapped, so Santa can fly over it (this listener runs before the button's own handler)
    let tapped = null;
    const onTap = (e) => { tapped = e.target instanceof Element ? e.target.closest('button, a') : null; };
    document.addEventListener('click', onTap, true);

    let flying = false;
    const checkoutFx = (go) => {
      if (flying) return; // a second tap while Santa is in the air changes nothing
      flying = true;
      santaThen(() => { flying = false; go(); }, tapped);
    };
    window.__unCheckoutFx = checkoutFx;
    return () => {
      cancelled = true;
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('click', onTap, true);
      if (window.__unCheckoutFx === checkoutFx) delete window.__unCheckoutFx;
    };
  }, [enabled, celebrate]);
  return null;
};

export default ChristmasButtonFx;
