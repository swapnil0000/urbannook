import { describe, it, expect, beforeEach } from 'vitest';
import reducer, { applyOffer, removeOffer, clearCart } from '../cartSlice';

// Offers the shopper applies themselves (₹100 off): ids only, saved like gift claims.
describe('cart.appliedOffers', () => {
  beforeEach(() => localStorage.clear());
  const start = () => reducer(undefined, { type: '@@init' });

  it('Apply adds once, Remove drops it, and both are saved for the next visit', () => {
    let s = reducer(start(), applyOffer('flash'));
    s = reducer(s, applyOffer('flash'));
    expect(s.appliedOffers).toEqual(['flash']);
    expect(JSON.parse(localStorage.getItem('appliedOffers'))).toEqual(['flash']);
    s = reducer(s, removeOffer('flash'));
    expect(s.appliedOffers).toEqual([]);
    expect(localStorage.getItem('appliedOffers')).toBeNull();
  });

  it('an emptied cart (e.g. after an order) forgets applied offers', () => {
    const s = reducer(reducer(start(), applyOffer('flash')), clearCart());
    expect(s.appliedOffers).toEqual([]);
  });
});
