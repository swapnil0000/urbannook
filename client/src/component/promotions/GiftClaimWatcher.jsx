import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { pruneGiftClaims, claimGift, giftClaimKey } from '../../store/slices/cartSlice';
import { useCartPromotions } from '../../hooks/useCartPromotions';
import { useUI } from '../../hooks/useRedux';
import { useChristmasEffects } from '../festive/christmas/xmasEffects';

/**
 * Mounted once at the app root (renders nothing). After EVERY cart change the cart pricing is
 * re-evaluated on the server (the claims travel with the request); if a claimed free gift is no
 * longer valid the server says so, and this drops exactly that claim and tells the shopper —
 * a gift is never kept (or turned into a charge) silently.
 */
const GiftClaimWatcher = () => {
  const dispatch = useDispatch();
  const { showNotification } = useUI();
  const items = useSelector((s) => s.cart.items);
  const claimed = useSelector((s) => s.cart.claimedGifts);
  const { invalidGiftClaims, gifts, promotions, isFetching, ready } = useCartPromotions('cart');
  const { celebrate } = useChristmasEffects();

  // An offer unlocking (the discounted stand or combo becomes available / applies): Santa flies across the screen.
  // The ids come from the server's evaluation of the cart, so this fires when the new price is known, and the
  // flight is simply the moment the shopper sees it land. Offers already there when the page opened are only noted;
  // one that disappears and unlocks again later flies again. Free gifts have their own confetti above.
  const seenOffers = useRef(null);
  useEffect(() => {
    if (!ready) return;
    const ids = promotions
      .filter((p) => p.displayType !== 'free_shipping' && p.displayType !== 'free_gift' && (p.applied || (p.rewardTargetPending && p.qualifying)))
      .map((p) => String(p.id));
    const before = seenOffers.current;
    seenOffers.current = new Set(ids);
    if (before === null) return;
    if (ids.some((id) => !before.has(id))) celebrate(['santa']);
  }, [promotions, ready, celebrate]);

  // A free gift becoming claimable while the shopper is here (they just added enough to the cart):
  // Christmas confetti. Gifts already claimable when the page opened are only noted, so
  // reopening the site with a qualifying cart does not replay it, and a gift that is removed and
  // claimable again does not either.
  const seenGifts = useRef(null);
  useEffect(() => {
    if (!ready) return;
    const keys = gifts.filter((g) => g.status !== 'claimed').map((g) => g.key);
    if (seenGifts.current === null) { seenGifts.current = new Set(keys); return; }
    const fresh = keys.filter((k) => !seenGifts.current.has(k));
    keys.forEach((k) => seenGifts.current.add(k));
    if (fresh.length) celebrate(['gift']);
  }, [gifts, ready, celebrate]);

  // an emptied cart has nothing to claim against
  useEffect(() => {
    if (!items?.length && claimed.length) dispatch(pruneGiftClaims(claimed.map(giftClaimKey)));
  }, [items?.length, claimed, dispatch]);

  // the cart shrank (e.g. 4 lamps → 2): a claim for more units than are still entitled is lowered to
  // what is valid, so a later re-growth can never silently re-claim the old, larger amount
  useEffect(() => {
    if (isFetching) return;
    for (const g of gifts) {
      const stored = claimed.find((c) => giftClaimKey(c) === `${g.promotionId}:${g.productId}:${g.variantSku || ''}`);
      if (stored && g.claimedQuantity > 0 && stored.quantity > g.claimedQuantity) {
        dispatch(claimGift({ ...stored, quantity: g.claimedQuantity }));
      }
    }
  }, [gifts, claimed, isFetching, dispatch]);

  useEffect(() => {
    if (isFetching || !invalidGiftClaims.length) return;
    dispatch(pruneGiftClaims(invalidGiftClaims.map((c) => c.key)));
    const names = [...new Set(invalidGiftClaims.map((c) => c.promotionName).filter(Boolean))];
    showNotification(
      `Your free gift${names.length ? ` from "${names.join('", "')}"` : ''} was removed because your cart no longer qualifies. You can claim it again when it does.`,
      'info',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invalidGiftClaims, isFetching]);

  return null;
};

export default GiftClaimWatcher;
