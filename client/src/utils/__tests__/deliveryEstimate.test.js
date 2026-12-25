import { describe, it, expect } from 'vitest';
import { getDeliveryWindow, getDeliveryWindowForTransit, DELIVERY_MIN_DAYS, DELIVERY_MAX_DAYS } from '../deliveryEstimate';

describe('delivery window label', () => {
  const now = new Date('2026-12-25T06:00:00Z');
  it('shows one date when the courier gives a single day', () => {
    const w = getDeliveryWindowForTransit('1 days', now);
    expect(w.label).not.toContain(' - ');
    expect(w.label).toMatch(/^\d{1,2} [A-Z][a-z]{2}$/);
  });
  it('keeps the range when the days differ', () => {
    expect(getDeliveryWindowForTransit('3-5 days', now).label).toContain(' - ');
    expect(getDeliveryWindow(now).label).toContain(' - ');
  });
});

describe('getDeliveryWindow', () => {
  it('returns a from/to window offset from the given date', () => {
    const now = new Date('2026-12-15T10:00:00Z');
    const { from, to, label } = getDeliveryWindow(now);
    expect((from - now) / 86400000).toBe(DELIVERY_MIN_DAYS);
    expect((to - now) / 86400000).toBe(DELIVERY_MAX_DAYS);
    expect(label).toMatch(/^\d{1,2} \w{3} - \d{1,2} \w{3}$/);
  });
});

describe('getDeliveryWindowForTransit', () => {
  const now = new Date('2026-12-15T10:00:00Z');
  const days = (w) => [(w.from - now) / 86400000, (w.to - now) / 86400000];

  it('adds the courier transit days to the 2 dispatch days', () => {
    const w = getDeliveryWindowForTransit('3-5 days', now);
    expect(days(w)).toEqual([5, 7]);
    expect(w.fromCourier).toBe(true);
  });

  it('accepts a single number and "to"', () => {
    expect(days(getDeliveryWindowForTransit('4 days', now))).toEqual([6, 6]);
    expect(days(getDeliveryWindowForTransit('2 to 4 Days', now))).toEqual([4, 6]);
  });

  it('falls back to the general window for hours, nothing or nonsense', () => {
    for (const v of ['24-48 hours', '', undefined, 'soon', '40 days']) {
      const w = getDeliveryWindowForTransit(v, now);
      expect(w.fromCourier).toBe(false);
      expect(days(w)).toEqual([DELIVERY_MIN_DAYS, DELIVERY_MAX_DAYS]);
    }
  });
});
