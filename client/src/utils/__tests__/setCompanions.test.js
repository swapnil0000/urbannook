import { describe, it, expect } from 'vitest';
import { companionProducts, setCompanions } from '../setCompanions';

const v = (sku, price, extra = {}) => ({ sku, variantName: sku, variantPrice: price, variantImage: [`${sku}.jpg`], isActive: true, ...extra });
const stand = { productId: 'stand', productName: 'Stand', productStatus: 'in_stock', variantDetails: [v('triple', 649), v('single', 399)] };
const pen = { productId: 'pen', productName: 'Pen Stand', productStatus: 'in_stock', variantDetails: [v('puffer', 299)] };

describe('setCompanions', () => {
  it('offers the cheapest design at its normal price', () => {
    expect(setCompanions({ products: [stand] })).toEqual([
      { productId: 'stand', productName: 'Stand', variantName: 'single', sku: 'single', price: 399, image: 'single.jpg' },
    ]);
  });

  it('skips designs that are off or out of stock, and products with nothing left', () => {
    const p = { ...stand, variantDetails: [v('off', 100, { isActive: false }), v('gone', 200, { variantQuantity: 0 }), v('left', 649)] };
    expect(setCompanions({ products: [p] })[0].sku).toBe('left');
    expect(setCompanions({ products: [{ ...stand, variantDetails: [v('gone', 200, { variantOutOfStock: true })] }] })).toEqual([]);
    expect(setCompanions({ products: [{ ...stand, productStatus: 'out_of_stock' }] })).toEqual([]);
  });

  it('skips what is already in the cart', () => {
    expect(setCompanions({ products: [stand, pen], cartIds: ['stand'] }).map((c) => c.productId)).toEqual(['pen']);
  });

  it('skips what a qualifying offer already gives cheaper, but not a locked offer', () => {
    const offer = (qualifying) => [{ qualifying, rewardProductIds: ['stand'] }];
    expect(setCompanions({ products: [stand], promotions: offer(true) })).toEqual([]);
    expect(setCompanions({ products: [stand], promotions: offer(false) })).toHaveLength(1);
  });

  it('shows nothing when a qualifying offer does not say what it rewards (older server)', () => {
    expect(setCompanions({ products: [stand], promotions: [{ qualifying: true }] })).toEqual([]);
    expect(setCompanions({ products: [stand], promotions: [{ qualifying: false }] })).toHaveLength(1);
  });

  it('shows two at most', () => {
    expect(setCompanions({ products: [stand, pen, { ...pen, productId: 'x' }] })).toHaveLength(2);
  });
});

describe('companionProducts', () => {
  it('collects the companions of every cart product once, ignoring unknown ids', () => {
    const catalog = [{ productId: 'a', comboProductIds: ['stand', 'missing'] }, { productId: 'b', comboProductIds: ['stand', 'pen'] }, stand, pen];
    expect(companionProducts(['a', 'b', 'nope'], catalog)).toEqual([stand, pen]);
  });
});
