import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const dispatch = vi.fn();
let authState = { isAuthenticated: false };
vi.mock("react-redux", () => ({ useDispatch: () => dispatch, useSelector: (fn) => fn({ auth: authState }) }));
let productData;
vi.mock("../../store/api/productsApi", () => ({ useGetProductByIdQuery: () => ({ data: productData }) }));
const addToCartAPI = vi.fn();
vi.mock("../../store/api/userApi", () => ({ useAddToCartMutation: () => [addToCartAPI] }));
const refetch = vi.fn();
vi.mock("../../hooks/useCartSync", () => ({ useCartData: () => ({ refetch }) }));
const notify = vi.fn();
vi.mock("../../hooks/useRedux", () => ({ useUI: () => ({ showNotification: notify }) }));
const events = [];
vi.mock("../../utils/analytics", () => ({
  trackAddToCart: (p) => events.push({ name: "add", ...p }),
  trackViewItemList: (p) => events.push({ name: "list", ...p }),
}));

import CheckoutAddOns from "../CheckoutAddOns";

const rec = (id, price) => ({
  productId: id, productName: `Item ${id}`, productStatus: "published",
  variantDetails: [{ variantName: "Std", variantPrice: price, variantImage: ["i.jpg"], sku: `S${id}`, isActive: true }],
});
const cart = [{ id: "k1:Black", mongoId: "k1", price: 1599, quantity: 1 }];

beforeEach(() => {
  dispatch.mockReset(); addToCartAPI.mockReset(); refetch.mockReset(); notify.mockReset(); events.length = 0;
  authState = { isAuthenticated: false };
  localStorage.clear();
  productData = { data: { recommendedProductsDetails: [rec("a", 299), rec("b", 450)] } };
});

describe("CheckoutAddOns", () => {
  it("lists cheap in-stock recommendations and records that they were seen", () => {
    render(<CheckoutAddOns cartItems={cart} />);
    expect(screen.getByText("Item a")).toBeTruthy();
    expect(screen.getByText("Item b")).toBeTruthy();
    const seen = events.filter((e) => e.name === "list");
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ listId: "checkout_addons", placement: "checkout_pay_choice" });
  });

  it("renders nothing when there is nothing to offer", () => {
    productData = { data: { recommendedProductsDetails: [rec("k1", 100), rec("x", 5000)] } };
    const { container } = render(<CheckoutAddOns cartItems={cart} />);
    expect(container.firstChild).toBeNull();
    expect(events).toEqual([]);
  });

  it("a guest add goes into the local cart at the normal price and is tracked", async () => {
    render(<CheckoutAddOns cartItems={cart} />);
    fireEvent.click(screen.getByText("Add ₹299"));
    await waitFor(() => expect(events.some((e) => e.name === "add")).toBe(true));
    const action = dispatch.mock.calls[0][0];
    expect(action.payload).toMatchObject({ id: "a", mongoId: "a", price: 299, quantity: 1, selectedVariant: "Std", sku: "Sa" });
    expect(addToCartAPI).not.toHaveBeenCalled();
    expect(events.find((e) => e.name === "add")).toMatchObject({ itemId: "a", price: 299, placement: "checkout_addon" });
  });

  it("a signed-in add calls the cart API, then re-reads the cart", async () => {
    authState = { isAuthenticated: true };
    addToCartAPI.mockReturnValue({ unwrap: async () => ({}) });
    refetch.mockReturnValue({ unwrap: async () => ({}) });
    render(<CheckoutAddOns cartItems={cart} />);
    fireEvent.click(screen.getByText("Add ₹450"));
    await waitFor(() => expect(refetch).toHaveBeenCalled());
    expect(addToCartAPI).toHaveBeenCalledWith({ productId: "b", quantity: 1, variant: "Std", image: "i.jpg" });
    expect(events.find((e) => e.name === "add")).toMatchObject({ itemId: "b", placement: "checkout_addon" });
  });

  it("a failed add shows the message and tracks no add", async () => {
    authState = { isAuthenticated: true };
    addToCartAPI.mockReturnValue({ unwrap: async () => { throw { data: { message: "Out of stock" } }; } });
    render(<CheckoutAddOns cartItems={cart} />);
    fireEvent.click(screen.getByText("Add ₹299"));
    await waitFor(() => expect(notify).toHaveBeenCalledWith("Out of stock", "error"));
    expect(events.some((e) => e.name === "add")).toBe(false);
  });
});
