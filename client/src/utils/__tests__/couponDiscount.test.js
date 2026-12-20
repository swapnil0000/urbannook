import { describe, it, expect } from 'vitest';
import { evaluateGuestCoupon } from '../couponDiscount';

const flat100 = { discountType: 'FLAT', discountValue: 100, minCartValue: 1000 };

describe('evaluateGuestCoupon (a guest coupon, re-checked as the cart changes)', () => {
  it('gives the real worth for the current cart', () => {
    expect(evaluateGuestCoupon(flat100, 11395)).toEqual({ ok: true, discount: 100 });
    expect(evaluateGuestCoupon({ discountType: 'PERCENTAGE', discountValue: 10, maxDiscountCap: 500, minCartValue: 0 }, 9000)).toEqual({ ok: true, discount: 500 });
    expect(evaluateGuestCoupon({ discountType: 'PERCENTAGE', discountValue: 10, minCartValue: 0 }, 2000)).toEqual({ ok: true, discount: 200 });
  });
  it('drops a coupon the cart no longer fits, with a reason', () => {
    expect(evaluateGuestCoupon(undefined, 5000)).toMatchObject({ ok: false, reason: 'is no longer valid' });
    expect(evaluateGuestCoupon(flat100, 900)).toMatchObject({ ok: false, reason: 'needs a minimum order of ₹1,000' });
    expect(evaluateGuestCoupon({ ...flat100, productGateFailed: true }, 5000)).toMatchObject({ ok: false });
    expect(evaluateGuestCoupon({ ...flat100, membersOnly: true }, 5000)).toMatchObject({ ok: false });
    expect(evaluateGuestCoupon({ ...flat100, alreadyUsed: true }, 5000)).toMatchObject({ ok: false });
  });
  it('a cart of 99 or less never gets a coupon', () => {
    expect(evaluateGuestCoupon({ discountType: 'FLAT', discountValue: 50, minCartValue: 0 }, 99)).toMatchObject({ ok: false });
  });
});
