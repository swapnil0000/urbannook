import { describe, it, expect } from 'vitest';
import { couponFitsProducts, cartLineProductId } from '../couponFit';

describe('couponFitsProducts', () => {
  it('an unrestricted coupon fits any product, even none', () => {
    expect(couponFitsProducts({ eligibleProductIds: [] }, ['a'])).toBe(true);
    expect(couponFitsProducts({}, [])).toBe(true);
  });
  it('a restricted coupon fits only its own products', () => {
    const lamp = { eligibleProductIds: ['lamp-1'] };
    expect(couponFitsProducts(lamp, ['lamp-1'])).toBe(true);
    expect(couponFitsProducts(lamp, ['katana-1'])).toBe(false);
    expect(couponFitsProducts(lamp, ['katana-1', 'lamp-1'])).toBe(true);
    expect(couponFitsProducts(lamp, [])).toBe(false);
    expect(couponFitsProducts(lamp, [undefined, null])).toBe(false);
  });
});

describe('cartLineProductId', () => {
  it('reads the product id of a cart line the way checkout does', () => {
    expect(cartLineProductId({ mongoId: 'p1', id: 'p1:Blue' })).toBe('p1');
    expect(cartLineProductId({ productId: 'p2', id: 'x' })).toBe('p2');
    expect(cartLineProductId({ id: 'p3:Red:XL' })).toBe('p3');
    expect(cartLineProductId({})).toBe('');
  });
  it('lets a variant line unlock a product-specific coupon', () => {
    const lamp = { eligibleProductIds: ['lamp-1'] };
    expect(couponFitsProducts(lamp, [cartLineProductId({ id: 'lamp-1:Warm' })])).toBe(true);
  });
});
