import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';

const celebrate = vi.fn();
const state = { enabled: true };
vi.mock('../xmasEffects', () => ({ useChristmasEffects: () => ({ celebrate, enabled: state.enabled }) }));

import ChristmasButtonFx from '../ChristmasButtonFx';

afterEach(() => { celebrate.mockReset(); state.enabled = true; delete window.__unCheckoutFx; vi.useRealTimers(); });

const page = () => render(
  <div>
    <ChristmasButtonFx />
    <button>Add to Cart</button>
    <button>Buy Now</button>
    <button>Proceed to Checkout →</button>
    <button>Checkout</button>
    <button disabled>Add to Cart</button>
    <button>Add to Wishlist</button>
    <button aria-label="Buy now"><i /></button>
  </div>,
);

describe('ChristmasButtonFx', () => {
  it('bursts stars from Add to Cart and Buy Now (and the icon-only Buy now), and from nothing else — checkout has Santa instead', () => {
    vi.useFakeTimers({ now: 1_000_000 });
    const { getAllByRole, getByText } = page();
    const click = (el) => { fireEvent.click(el); vi.setSystemTime(Date.now() + 1000); };
    const btns = getAllByRole('button');
    click(getByText('Add to Cart', { selector: 'button:not([disabled])' }));
    click(getByText('Buy Now'));
    click(getByText(/Proceed to Checkout/));
    click(getByText('Checkout', { exact: true }));
    expect(celebrate).toHaveBeenCalledTimes(2);
    click(btns[4]); // disabled
    click(getByText('Add to Wishlist'));
    expect(celebrate).toHaveBeenCalledTimes(2);
    expect(celebrate.mock.calls.every(([types]) => types.length === 1 && types[0] === 'stars')).toBe(true);
    click(btns[6]); // aria-label only
    expect(celebrate).toHaveBeenCalledTimes(3);
  });

  it('a double tap is one burst', () => {
    vi.useFakeTimers({ now: 2_000_000 });
    const { getByText } = page();
    fireEvent.click(getByText('Buy Now'));
    fireEvent.click(getByText('Buy Now'));
    expect(celebrate).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no Christmas campaign is live here', () => {
    state.enabled = false;
    const { getByText } = page();
    fireEvent.click(getByText('Buy Now'));
    expect(celebrate).not.toHaveBeenCalled();
  });

  it('never delays checkout: no Santa flight is registered, with or without a live Christmas campaign', () => {
    page();
    expect(window.__unCheckoutFx).toBeUndefined();
    state.enabled = false;
    page();
    expect(window.__unCheckoutFx).toBeUndefined();
  });
});
