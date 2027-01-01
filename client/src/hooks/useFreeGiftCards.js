import { useGiftClaims } from './useGiftClaims';

/**
 * Free "pick one" gifts the cart has unlocked (e.g. the free poster set: choose a size), as cards on the offers
 * page. Tap a card -> a small sheet asks which one (size), "Apply free gift" claims it and it shows as applied.
 * Same claim the cart / checkout uses (useGiftClaims), so the server still decides what is really free.
 * Renders nothing until the cart has unlocked such a gift.
 */
export function useFreeGiftCards() {
  const { claimable, claimed } = useGiftClaims();
  const seen = new Set();
  // claimed ones first so "Applied" is visible; one card per gift
  return [...claimed, ...claimable].filter((g) => {
    if (!g.choice || !(g.options || []).length || seen.has(g.key)) return false;
    seen.add(g.key);
    return true;
  });
}
