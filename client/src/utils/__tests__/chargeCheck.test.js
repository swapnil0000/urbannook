import { describe, it, expect } from 'vitest';
import { expectedChargeRupees, chargeComparison, chargePath } from '../chargeCheck';

describe('expectedChargeRupees', () => {
  it('prepaid: the whole total shown', () => {
    expect(expectedChargeRupees({ magic: false, paymentMethod: 'PREPAID', totalToPay: 1648, shippingAmount: 149 })).toBe(1648);
  });
  it('magic: the shipping shown is not part of the amount the order is created at', () => {
    expect(expectedChargeRupees({ magic: true, paymentMethod: 'PREPAID', totalToPay: 1648, shippingAmount: 149 })).toBe(1499);
    expect(expectedChargeRupees({ magic: true, paymentMethod: 'PREPAID', totalToPay: 1499, shippingAmount: 0 })).toBe(1499); // pincode not known yet
  });
  it('cod: only the advance is charged online', () => {
    expect(expectedChargeRupees({ magic: false, paymentMethod: 'COD', totalToPay: 1697, shippingAmount: 149, codAdvance: 298 })).toBe(298);
  });
  it('cannot judge without a total', () => {
    expect(expectedChargeRupees({ magic: false, paymentMethod: 'PREPAID', totalToPay: NaN })).toBeNull();
    expect(expectedChargeRupees({ magic: false, paymentMethod: 'PREPAID' })).toBeNull();
  });
});

describe('chargeComparison', () => {
  it('within ₹1 is not a mismatch', () => {
    expect(chargeComparison({ chargedPaise: 164800, expectedRupees: 1648 })).toMatchObject({ mismatch: false, diff: 0 });
    expect(chargeComparison({ chargedPaise: 164800, expectedRupees: 1647.4 }).mismatch).toBe(false); // rounding of a fractional carrier rate
    expect(chargeComparison({ chargedPaise: 164900, expectedRupees: 1648 }).mismatch).toBe(false);
  });
  it('more than ₹1 either way is, with the signed difference', () => {
    expect(chargeComparison({ chargedPaise: 164900, expectedRupees: 1647 })).toMatchObject({ mismatch: true, diff: 2, charged: 1649, expected: 1647 });
    expect(chargeComparison({ chargedPaise: 150000, expectedRupees: 1649 })).toMatchObject({ mismatch: true, diff: -149 });
  });
  it('does not judge unreadable input', () => {
    expect(chargeComparison({ chargedPaise: undefined, expectedRupees: 1648 })).toBeNull();
    expect(chargeComparison({ chargedPaise: 0, expectedRupees: 1648 })).toBeNull();
    expect(chargeComparison({ chargedPaise: 164800, expectedRupees: NaN })).toBeNull();
    expect(chargeComparison({ chargedPaise: 164800, expectedRupees: null })).toBeNull(); // unknown is not 'expected 0'
    expect(chargeComparison({ chargedPaise: 164800, expectedRupees: undefined })).toBeNull();
    expect(chargeComparison({ chargedPaise: null, expectedRupees: 1648 })).toBeNull();
  });
});

describe('chargePath', () => {
  it('names the path', () => {
    expect(chargePath({ magic: true, paymentMethod: 'PREPAID' })).toBe('magic');
    expect(chargePath({ magic: false, paymentMethod: 'COD' })).toBe('cod');
    expect(chargePath({ magic: false, paymentMethod: 'PREPAID' })).toBe('prepaid');
  });
});
