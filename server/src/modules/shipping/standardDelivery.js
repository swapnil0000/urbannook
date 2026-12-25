// The static delivery rule: a cart under Rs 1,000 pays Rs 99, Rs 1,000 and above pays Rs 149 (no weight / size / courier).
// Its own file (no imports) so the free-shipping config can send it to the storefront without pulling in shipping.service.js
// (couriers, axios, product model). shipping.service.js uses the same constants to price the order.
export const STATIC_SHIPPING_BELOW = 99;
export const STATIC_SHIPPING_FROM_THRESHOLD = 149;
export const STATIC_SHIPPING_THRESHOLD = 1000;
export const staticShippingCharge = (cartValue) =>
  Number(cartValue) >= STATIC_SHIPPING_THRESHOLD ? STATIC_SHIPPING_FROM_THRESHOLD : STATIC_SHIPPING_BELOW;
// Sent to the storefront as `standardDelivery` on GET /free-shipping, so the checkout page shows the charge before a pincode.
export const STANDARD_DELIVERY = { below: STATIC_SHIPPING_BELOW, atOrAbove: STATIC_SHIPPING_FROM_THRESHOLD, threshold: STATIC_SHIPPING_THRESHOLD };
