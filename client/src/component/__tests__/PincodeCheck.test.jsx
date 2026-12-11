import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const calc = vi.fn();
vi.mock("../../store/api/userApi", () => ({ useCalculateShippingMutation: () => [calc, { isLoading: false }] }));
const events = [];
vi.mock("../../utils/analytics", () => ({ trackDeliveryCheck: (p) => events.push(p) }));

import PincodeCheck from "../PincodeCheck";

const items = [{ productId: "p1", quant: 1, price: 1599 }];
const reply = (estimatedDays) => ({ unwrap: async () => ({ data: { estimatedDays } }) });
const fail = (message) => ({ unwrap: async () => { throw { data: { message } }; } });

beforeEach(() => {
  calc.mockReset();
  events.length = 0;
  localStorage.clear();
});

describe("PincodeCheck", () => {
  it("shows an honest delivery range before any pincode is entered", () => {
    render(<PincodeCheck items={items} source="pdp" />);
    expect(screen.getByText(/Usually delivered in 3-7 days/)).toBeTruthy();
    expect(calc).not.toHaveBeenCalled();
  });

  it("renders nothing for an empty cart", () => {
    const { container } = render(<PincodeCheck items={[]} source="cart" />);
    expect(container.firstChild).toBeNull();
  });

  it("a pincode gives the courier estimate plus the buffer, and is tracked with its source", async () => {
    calc.mockReturnValue(reply("3 Days"));
    render(<PincodeCheck items={items} source="pdp" />);
    fireEvent.change(screen.getByLabelText("Delivery pincode"), { target: { value: "560001" } });
    fireEvent.click(screen.getByText("Check"));
    await waitFor(() => expect(screen.getByText(/Delivery available to 560001/)).toBeTruthy());
    expect(screen.getByText(/Estimated delivery:/)).toBeTruthy();
    expect(screen.queryByText(/Usually delivered/)).toBeNull();
    expect(events).toEqual([{ pincode: "560001", serviceable: true, source: "pdp", etaDays: 3 }]);
    expect(localStorage.getItem("un_delivery_pin")).toBe("560001");
  });

  it("the flat-rate fallback text is not a date: availability only, the default range stays", async () => {
    calc.mockReturnValue(reply("24-48 hours"));
    render(<PincodeCheck items={items} source="pdp" />);
    fireEvent.change(screen.getByLabelText("Delivery pincode"), { target: { value: "400001" } });
    fireEvent.click(screen.getByText("Check"));
    await waitFor(() => expect(screen.getByText(/Delivery available to 400001/)).toBeTruthy());
    expect(screen.queryByText(/Estimated delivery:/)).toBeNull();
    expect(screen.getAllByText(/Usually delivered in 3-7 days/).length).toBe(1);
  });

  it("a saved pincode is checked by itself and tagged so it is never mistaken for a shopper action", async () => {
    localStorage.setItem("un_delivery_pin", "110001");
    calc.mockReturnValue(reply("1 Days"));
    render(<PincodeCheck items={items} source="cart" />);
    await waitFor(() => expect(screen.getByText(/Delivery available to 110001/)).toBeTruthy());
    expect(events).toEqual([{ pincode: "110001", serviceable: true, source: "cart_saved", etaDays: 1 }]);
  });

  it("an automatic check that fails stays quiet (no error shown), but is recorded", async () => {
    localStorage.setItem("un_delivery_pin", "700001");
    calc.mockReturnValue(fail("Pincode not serviceable"));
    render(<PincodeCheck items={items} source="pdp" />);
    await waitFor(() => expect(events.length).toBe(1));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(events[0]).toMatchObject({ pincode: "700001", serviceable: false, source: "pdp_saved" });
  });

  it("a manual check that fails tells the shopper", async () => {
    calc.mockReturnValue(fail("Pincode not serviceable"));
    render(<PincodeCheck items={items} source="pdp" />);
    fireEvent.change(screen.getByLabelText("Delivery pincode"), { target: { value: "799999" } });
    fireEvent.click(screen.getByText("Check"));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/isn't serviceable/));
  });
});
