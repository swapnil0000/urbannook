import { describe, it, expect } from 'vitest';
import { parseCourierDays, deliveryWindow, formatDeliveryWindow, ETA_MIN_BUFFER, ETA_MAX_BUFFER } from '../deliveryEta';

describe('parseCourierDays', () => {
  it('reads the courier "N Days" format', () => {
    expect(parseCourierDays('3 Days')).toBe(3);
    expect(parseCourierDays('1 Days')).toBe(1);
    expect(parseCourierDays(' 4 day ')).toBe(4);
  });
  it('refuses anything that is not a real estimate', () => {
    expect(parseCourierDays('24-48 hours')).toBeNull(); // flat-rate fallback text
    expect(parseCourierDays('')).toBeNull();
    expect(parseCourierDays(null)).toBeNull();
    expect(parseCourierDays(undefined)).toBeNull();
    expect(parseCourierDays('0 Days')).toBeNull();
    expect(parseCourierDays('40 Days')).toBeNull();
  });
});

describe('deliveryWindow', () => {
  it('adds the dispatch + transit buffer to the courier estimate', () => {
    expect(deliveryWindow(1)).toEqual({ minDays: 1 + ETA_MIN_BUFFER, maxDays: 1 + ETA_MAX_BUFFER });
    expect(deliveryWindow(4)).toEqual({ minDays: 5, maxDays: 7 });
  });
  it('is null without a usable estimate', () => {
    expect(deliveryWindow(null)).toBeNull();
    expect(deliveryWindow(0)).toBeNull();
  });
});

describe('formatDeliveryWindow', () => {
  const now = new Date('2026-12-08T10:00:00');
  it('collapses a same-month window', () => {
    expect(formatDeliveryWindow({ minDays: 5, maxDays: 7 }, now)).toBe('13-15 Dec');
  });
  it('spans months when needed', () => {
    expect(formatDeliveryWindow({ minDays: 22, maxDays: 25 }, now)).toBe('30 Dec - 2 Jan');
  });
  it('is null without a window', () => {
    expect(formatDeliveryWindow(null, now)).toBeNull();
  });
});
