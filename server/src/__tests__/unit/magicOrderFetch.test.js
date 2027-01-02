import { jest } from "@jest/globals";
import { fetchOrderWithAddress } from "../../modules/payment/magicOrderFetch.js";

const withAddr = { id: "order_1", customer_details: { shipping_address: { line1: "12 MG Road", zipcode: "560001" } } };
const noAddr = { id: "order_1" };
const sleep = () => Promise.resolve();

describe("fetchOrderWithAddress (Magic address after payment)", () => {
  it("returns at once when the first fetch already has the address", async () => {
    const fetchOrder = jest.fn().mockResolvedValue(withAddr);
    expect(await fetchOrderWithAddress(fetchOrder, "order_1", { sleep })).toBe(withAddr);
    expect(fetchOrder).toHaveBeenCalledTimes(1);
  });

  it("retries when Razorpay has not attached customer_details yet", async () => {
    const fetchOrder = jest.fn().mockResolvedValueOnce(noAddr).mockResolvedValueOnce(withAddr);
    expect(await fetchOrderWithAddress(fetchOrder, "order_1", { sleep })).toBe(withAddr);
    expect(fetchOrder).toHaveBeenCalledTimes(2);
  });

  it("retries after a failed fetch (null), which the plain fetch used to treat as final", async () => {
    const fetchOrder = jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce(withAddr);
    expect(await fetchOrderWithAddress(fetchOrder, "order_1", { sleep })).toBe(withAddr);
    expect(fetchOrder).toHaveBeenCalledTimes(3);
  });

  it("gives up after the attempts and returns the last order it got (or null)", async () => {
    expect(await fetchOrderWithAddress(jest.fn().mockResolvedValue(noAddr), "order_1", { attempts: 2, sleep })).toBe(noAddr);
    expect(await fetchOrderWithAddress(jest.fn().mockResolvedValue(null), "order_1", { attempts: 2, sleep })).toBeNull();
  });

  it("waits between attempts, not after the last one", async () => {
    const wait = jest.fn().mockResolvedValue();
    await fetchOrderWithAddress(jest.fn().mockResolvedValue(noAddr), "order_1", { attempts: 3, delayMs: 5, sleep: wait });
    expect(wait).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(5);
  });
});
