import { useEffect } from 'react';
import { useChristmasEffects } from './xmasEffects';

// the buttons that put something in the bag, by what they say ("Add to Cart", "Buy Now")
const BAG_BUTTON = /^(add to cart|buy now)\b/i;

/**
 * Christmas only, wherever the shopper is: a burst of gold stars from Add to Cart and Buy Now (one click
 * listener for the whole site, so no button component is touched).
 *
 * Checkout buttons deliberately get NO effect: they used to send Santa across the screen first and wait for him
 * to land (a few seconds, and it janked on low-end phones). They now go straight to the checkout page.
 * Renders nothing.
 */
const ChristmasButtonFx = () => {
  const { celebrate, enabled } = useChristmasEffects();
  useEffect(() => {
    if (!enabled) return undefined;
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
    return () => document.removeEventListener('click', onClick, true);
  }, [enabled, celebrate]);
  return null;
};

export default ChristmasButtonFx;
