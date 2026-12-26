import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const dispatch = vi.fn();
const addToCart = vi.fn();
const tracked = vi.fn();
let isAuthenticated = false;
vi.mock('react-redux', () => ({ useDispatch: () => dispatch, useSelector: (fn) => fn({ auth: { isAuthenticated } }) }));
vi.mock('../../store/api/userApi', () => ({ useAddToCartMutation: () => [(body) => ({ unwrap: () => addToCart(body) })] }));
vi.mock('../../store/slices/cartSlice', () => ({ addItem: (payload) => ({ type: 'add', payload }) }));
vi.mock('../../utils/analytics', () => ({ trackAddToCart: (e) => tracked(e) }));

const { default: CompleteTheSet } = await import('../CompleteTheSet');

const card = { productId: 'stand', productName: 'Stand', variantName: 'Single Stand', sku: 'S1', price: 1399, image: 's.jpg' };
const show = (props) => render(<MemoryRouter><CompleteTheSet companions={[card]} placement="cart_set" {...props} /></MemoryRouter>);

describe('CompleteTheSet', () => {
  beforeEach(() => { vi.clearAllMocks(); isAuthenticated = false; localStorage.clear(); addToCart.mockResolvedValue({}); });

  it('renders nothing without companions', () => {
    expect(show({ companions: [] }).container).toBeEmptyDOMElement();
  });

  it('guest: one tap adds that design at its normal price', async () => {
    show();
    expect(screen.getByText('₹1,399')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(tracked).toHaveBeenCalledTimes(1));
    expect(dispatch.mock.calls[0][0].payload).toMatchObject({ id: 'stand', price: 1399, quantity: 1, selectedVariant: 'Single Stand', sku: 'S1' });
    expect(addToCart).not.toHaveBeenCalled();
  });

  it('signed in: goes through the cart API, and a second tap while adding is ignored', async () => {
    isAuthenticated = true;
    show();
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(tracked).toHaveBeenCalledTimes(1));
    expect(addToCart).toHaveBeenCalledTimes(1);
    expect(addToCart).toHaveBeenCalledWith({ productId: 'stand', quantity: 1, variant: 'Single Stand', image: 's.jpg' });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('adds the main item first, and stops when that failed', async () => {
    const beforeAdd = vi.fn().mockResolvedValue(false);
    show({ beforeAdd, addLabel: 'Add both' });
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
    expect(beforeAdd).toHaveBeenCalledTimes(1);
    expect(dispatch).not.toHaveBeenCalled();
    expect(tracked).not.toHaveBeenCalled();
  });

  it('adds the companion after the main item went in', async () => {
    const order = [];
    dispatch.mockImplementation(() => order.push('companion'));
    show({ beforeAdd: async () => { order.push('main'); return true; } });
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(order).toEqual(['main', 'companion']));
  });

  it('shows the server message when the add fails', async () => {
    isAuthenticated = true;
    addToCart.mockRejectedValue({ data: { message: 'Out of stock' } });
    show();
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Out of stock');
  });
});
