import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const campaign = { themeKey: 'christmas', gifts: true };
vi.mock('../../../../hooks/useSiteCampaign', () => ({
  useSiteCampaign: () => ({ themeKey: campaign.themeKey, can: (e) => e === 'gifts' && campaign.gifts }),
}));

const played = [];
beforeAll(() => {
  // stands in for the supplied christmas.js, which defines the real <xmas-magic>
  customElements.define('xmas-santa', class extends HTMLElement {});
  customElements.define('xmas-magic', class extends HTMLElement { play() { played.push(this.getAttribute('type')); } });
});
afterEach(() => { played.length = 0; campaign.themeKey = 'christmas'; campaign.gifts = true; vi.useRealTimers(); });

import { useChristmasEffects, playXmas, flySanta, santaThen } from '../xmasEffects';

describe('xmasEffects', () => {
  it('santaThen: the move happens after a short flight, and at once when there is no flight', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const go = vi.fn();
    await santaThen(go);
    expect(document.querySelector('xmas-santa').getAttribute('duration')).toBe('2.6');
    expect(go).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3700);
    expect(go).toHaveBeenCalledTimes(1);
    // reduced motion: no flight, no wait
    const mm = window.matchMedia;
    window.matchMedia = () => ({ matches: true });
    const quick = vi.fn();
    await santaThen(quick);
    window.matchMedia = mm;
    expect(quick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(11000);
  });

  it('Santa: one sleigh, told to start at once and never repeat, lifted over the cart drawer, removed after its flight', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await flySanta();
    await flySanta(); // already in the air: no second one
    const els = document.querySelectorAll('xmas-santa');
    expect(els).toHaveLength(1);
    expect(els[0].getAttribute('delay')).toBe('0');
    expect(Number(els[0].getAttribute('every'))).toBeGreaterThan(1000);
    expect(els[0].style.cssText).toContain('10001');
    vi.advanceTimersByTime(11000);
    expect(document.querySelector('xmas-santa')).toBeNull();
    await playXmas('santa', { x: 0, y: 0 }); // the same through the common entry point
    expect(document.querySelectorAll('xmas-santa')).toHaveLength(1);
    vi.advanceTimersByTime(11000);
  });

  it('playXmas plays the effect on a throw-away invisible <xmas-magic> and removes it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await playXmas('gift', { x: 50, y: 60 });
    expect(played).toEqual(['gift']);
    expect(document.querySelector('xmas-magic')).not.toBeNull(); // removed a moment later, once play() has started
    vi.advanceTimersByTime(100);
    expect(document.querySelector('xmas-magic')).toBeNull();
    expect(document.querySelectorAll('script[src="/christmas/christmas.js"]')).toHaveLength(1); // loaded once, never duplicated
  });

  it('celebrate plays each effect, a beat apart, on Christmas', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { result } = renderHook(() => useChristmasEffects());
    expect(result.current.enabled).toBe(true);
    await act(async () => { result.current.celebrate(['gift', 'snow']); await vi.advanceTimersByTimeAsync(500); });
    expect(played).toEqual(['gift', 'snow']);
  });

  it('is a complete no-op outside a Christmas campaign or with the Gift switch off', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    for (const [themeKey, gifts] of [['diwali', true], ['christmas', false], [null, false]]) {
      campaign.themeKey = themeKey; campaign.gifts = gifts;
      const { result } = renderHook(() => useChristmasEffects());
      expect(result.current.enabled).toBe(false);
      await act(async () => { result.current.celebrate(['gift', 'bell', 'snow']); await vi.advanceTimersByTimeAsync(800); });
    }
    expect(played).toEqual([]);
  });
});
