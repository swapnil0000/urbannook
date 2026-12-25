import { describe, it, expect } from 'vitest';
import { getSupportWhatsAppUrl, withWhatsAppSource, WA_SOURCE } from '../contactHelper';

describe('WhatsApp source tag', () => {
  it('adds a short Ref line so the team sees which button was pressed', () => {
    expect(withWhatsAppSource('Hi', WA_SOURCE.PIN_PDP)).toBe('Hi\n\nRef: PIN-PDP');
    expect(decodeURIComponent(getSupportWhatsAppUrl('Hi', WA_SOURCE.SAMEDAY_PDP))).toContain('Hi\n\nRef: SAMEDAY-PDP');
  });

  it('leaves the text alone when no source is given', () => {
    expect(withWhatsAppSource('Hi')).toBe('Hi');
    expect(getSupportWhatsAppUrl('Hi')).toBe('https://wa.me/919124081005?text=Hi');
  });

  it('codes are unique, short and uppercase', () => {
    const codes = Object.values(WA_SOURCE);
    expect(new Set(codes).size).toBe(codes.length);
    codes.forEach((c) => expect(c).toMatch(/^[A-Z][A-Z-]{1,14}$/));
  });
});
