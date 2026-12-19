import { describe, it, expect, vi, afterEach } from 'vitest';

afterEach(() => { vi.useRealTimers(); vi.resetModules(); });

describe('afterPageLoad', () => {
  it('waits for the page to finish loading, then a quiet moment, and is one shared promise', async () => {
    vi.useFakeTimers();
    vi.resetModules();
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    const { afterPageLoad } = await import('../afterLoad');
    let done = false;
    const p = afterPageLoad();
    expect(afterPageLoad()).toBe(p);
    p.then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).toBe(false); // the page has not loaded yet: nothing starts
    window.dispatchEvent(new Event('load'));
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).toBe(true);
    state.mockRestore();
  });

  it('an already loaded page only waits for the quiet moment', async () => {
    vi.useFakeTimers();
    vi.resetModules();
    const { afterPageLoad } = await import('../afterLoad');
    let done = false;
    afterPageLoad().then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(5000);
    expect(done).toBe(true);
  });
});
