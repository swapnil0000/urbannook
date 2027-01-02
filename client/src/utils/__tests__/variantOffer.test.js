import { describe, expect, it } from 'vitest';
import { pickVariantOffer } from '../variantOffer';

const promos = [{ id: 'a' }, { id: 'b', variantOffer: { skus: ['S1', 'S2'], flatOff: 200 } }];

describe('pickVariantOffer', () => {
  it('gives the offer price for a listed variant', () => {
    expect(pickVariantOffer(promos, 'S1', 2899)).toEqual({ id: 'b', flatOff: 200, offerPrice: 2699 });
  });
  it('gives nothing for a variant that is not listed, no sku, or no offers', () => {
    expect(pickVariantOffer(promos, 'S9', 2899)).toBeNull();
    expect(pickVariantOffer(promos, '', 2899)).toBeNull();
    expect(pickVariantOffer(undefined, 'S1', 2899)).toBeNull();
  });
  it('never shows a price at or below zero', () => {
    expect(pickVariantOffer(promos, 'S1', 200)).toBeNull();
  });
});
