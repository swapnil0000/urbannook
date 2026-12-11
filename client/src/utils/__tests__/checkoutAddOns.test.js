import { describe, it, expect } from 'vitest';
import { anchorProductId, pickAddOns, cartProductId } from '../checkoutAddOns';

const rec = (id, price, over = {}) => ({
  productId: id, productName: `P${id}`, productStatus: 'published',
  variantDetails: [{ variantName: 'Std', variantPrice: price, variantImage: ['i.jpg'], sku: ` S${id} `, isActive: true }],
  ...over,
});
const cart = [{ id: 'k1:Black', mongoId: 'k1', price: 1599, quantity: 1 }, { id: 'g1', mongoId: 'g1', price: 0, quantity: 1 }];

describe('anchorProductId', () => {
  it('is the dearest paid line, never a free gift', () => {
    expect(anchorProductId(cart)).toBe('k1');
    expect(anchorProductId([{ id: 'a', price: 0 }])).toBeNull();
    expect(anchorProductId([])).toBeNull();
  });
  it('reads an id with a variant suffix when there is no mongoId', () => {
    expect(cartProductId({ id: 'abc:Red' })).toBe('abc');
  });
});

describe('pickAddOns', () => {
  const product = { recommendedProductsDetails: [rec('a', 299), rec('b', 799), rec('c', 450), rec('k1', 100), rec('d', 99), rec('e', 120)] };

  it('keeps cheap, in-stock products that are not already in the cart, up to the limit', () => {
    const got = pickAddOns(product, cart);
    expect(got.map((x) => x.productId)).toEqual(['a', 'c', 'd']); // b too dear, k1 in cart, e over the limit of 3
    expect(got[0]).toMatchObject({ name: 'Pa', variant: 'Std', price: 299, image: 'i.jpg', sku: 'Sa' });
  });
  it('skips out-of-stock products and variants', () => {
    const p = { recommendedProductsDetails: [
      rec('x', 200, { productStatus: 'out_of_stock' }),
      rec('y', 200, { variantDetails: [{ variantName: 'S', variantPrice: 200, variantOutOfStock: true, isActive: true }] }),
      rec('z', 200, { variantDetails: [{ variantName: 'S', variantPrice: 200, variantQuantity: 0, isActive: true }] }),
      rec('ok', 200),
    ] };
    expect(pickAddOns(p, cart).map((x) => x.productId)).toEqual(['ok']);
  });
  it('picks the first in-stock variant and skips inactive ones', () => {
    const p = { recommendedProductsDetails: [rec('m', 300, { variantDetails: [
      { variantName: 'Gone', variantPrice: 250, variantOutOfStock: true, isActive: true },
      { variantName: 'Off', variantPrice: 260, isActive: false },
      { variantName: 'Live', variantPrice: 280, isActive: true },
    ] })] };
    const [a] = pickAddOns(p, cart);
    expect(a.variant).toBe('Live');
    expect(a.price).toBe(280);
    expect(a.hasOtherVariants).toBe(true);
  });
  it('shows nothing without recommendations, or when everything is dear', () => {
    expect(pickAddOns({}, cart)).toEqual([]);
    expect(pickAddOns({ recommendedProductsDetails: [rec('b', 999)] }, cart)).toEqual([]);
  });
});
