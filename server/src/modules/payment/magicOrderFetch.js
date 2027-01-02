/**
 * Fetch a Magic order and give Razorpay a moment to attach the customer's address (`customer_details`).
 * A single fetch made right when the payment webhook fires can come back without it, or fail outright
 * (`razorpayFetchOrderService` answers null on any error), and nothing retried: that order then stayed paid with NO
 * address. Tries up to `attempts` times, `delayMs` apart, stops at the first answer that carries an address, and returns
 * the last order it got (null when every fetch failed).
 *
 * Its own file, taking the fetch function as an argument, so it has no import of the Razorpay service (tests mock that one).
 *
 * @param {(razorpayOrderId: string) => Promise<object|null>} fetchOrder  razorpayFetchOrderService
 */
export const fetchOrderWithAddress = async (
  fetchOrder,
  razorpayOrderId,
  { attempts = 3, delayMs = 800, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {},
) => {
  let last = null;
  for (let i = 0; i < attempts; i += 1) {
    const rpOrder = await fetchOrder(razorpayOrderId);
    if (rpOrder) last = rpOrder;
    const cd = rpOrder?.customer_details;
    if (cd?.shipping_address || cd?.billing_address) return rpOrder;
    if (i < attempts - 1) await sleep(delayMs);
  }
  return last;
};
