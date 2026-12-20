import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useGuestCouponSync } from '../useGuestCouponSync';

const flat100 = { discountType: 'FLAT', discountValue: 100, minCartValue: 1000 };
const items = [{ productId: 'katana' }];

// lookup mock shaped like an RTK mutation trigger: lookup(args).unwrap()
const lookupReturning = (data) => vi.fn(() => ({ unwrap: () => Promise.resolve({ data }) }));
const run = async (ms = 300) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

describe('useGuestCouponSync (a guest coupon stays honest as the cart changes)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = (over = {}) => {
    const onValid = vi.fn(); const onInvalid = vi.fn();
    const lookup = over.lookup || lookupReturning([flat100]);
    const props = { enabled: true, code: 'SANTA100', cartTotal: 11395, items, email: '', mobile: '', lookup, onValid, onInvalid, ...over };
    const hook = renderHook((p) => useGuestCouponSync(p), { initialProps: props });
    return { ...hook, props, onValid, onInvalid, lookup };
  };

  it('after "add one more katana" the real discount comes back (the reported bug: applied with ₹0 off)', async () => {
    const { onValid, onInvalid, lookup } = setup();
    await run();
    expect(lookup).toHaveBeenCalledWith({ code: 'SANTA100', email: undefined, mobile: undefined, items });
    expect(onValid).toHaveBeenCalledWith(100);
    expect(onInvalid).not.toHaveBeenCalled();
  });

  it('re-checks when the cart total changes, and drops the coupon once the cart falls under its minimum', async () => {
    const { rerender, props, onValid, onInvalid } = setup();
    await run();
    rerender({ ...props, cartTotal: 900 });
    await run();
    expect(onInvalid).toHaveBeenCalledWith('needs a minimum order of ₹1,000');
    expect(onValid).toHaveBeenCalledTimes(1);
  });

  it('a coupon the lookup no longer finds is dropped', async () => {
    const { onInvalid } = setup({ lookup: lookupReturning([]) });
    await run();
    expect(onInvalid).toHaveBeenCalledWith('is no longer valid');
  });

  it('does nothing when not enabled (signed-in, no coupon, empty cart)', async () => {
    const { lookup, onValid, onInvalid } = setup({ enabled: false });
    await run();
    expect(lookup).not.toHaveBeenCalled();
    expect(onValid).not.toHaveBeenCalled();
    expect(onInvalid).not.toHaveBeenCalled();
  });

  it('typing an email does not trigger a lookup (only cart / coupon changes do)', async () => {
    const { rerender, props, lookup } = setup({ email: 'a@b.in' });
    await run();
    rerender({ ...props, email: '' });
    rerender({ ...props, email: 'x@y' });
    await run();
    expect(lookup).toHaveBeenCalledTimes(1);
  });

  it('a coupon assigned to a person is KEPT when the email was cleared since the last check (not "gone")', async () => {
    const targeted = lookupReturning([flat100]);
    const { rerender, props, onInvalid } = setup({ email: 'me@x.in', lookup: targeted });
    await run(); // found, with an email
    const gone = lookupReturning([]); // server shows a targeted coupon only to its owner
    rerender({ ...props, email: '', lookup: gone, cartTotal: 12000 });
    await run();
    expect(gone).toHaveBeenCalled();
    expect(onInvalid).not.toHaveBeenCalled();
  });

  it('a lookup failure (offline) keeps what is shown', async () => {
    const lookup = vi.fn(() => ({ unwrap: () => Promise.reject(new Error('offline')) }));
    const { onValid, onInvalid } = setup({ lookup });
    await run();
    expect(onValid).not.toHaveBeenCalled();
    expect(onInvalid).not.toHaveBeenCalled();
  });

  it('a stale answer is ignored when the cart changed while it was in flight', async () => {
    let release;
    const slow = vi.fn(() => ({ unwrap: () => new Promise((r) => { release = () => r({ data: [flat100] }); }) }));
    const { rerender, props, onValid } = setup({ lookup: slow });
    await vi.advanceTimersByTimeAsync(300); // first lookup is now waiting
    rerender({ ...props, cartTotal: 5000, lookup: lookupReturning([flat100]) });
    await act(async () => { release(); await Promise.resolve(); });
    await run();
    expect(onValid).toHaveBeenCalledTimes(1); // only the newest answer counted
  });
});
