/**
 * Delivery estimate shown next to the pincode check (PDP + cart).
 *
 * Source: the courier's own `estimated_delivery` ("3 Days") that the shipping-rate API
 * returns as `estimatedDays`. The courier figure is transit only and runs about two days
 * shorter than what customers actually get (Katana orders, Oct-Dec 2026: NCR median 2.4-2.8
 * days, Maharashtra/Karnataka 5.7-5.9 days from shipping booking), so the customer-facing
 * window adds dispatch time and a transit buffer:
 *
 *     window = [courierDays + ETA_MIN_BUFFER, courierDays + ETA_MAX_BUFFER]
 *
 * When the rate API fell back to the flat rate it sends "24-48 hours" (no real estimate):
 * we return null and the UI shows no delivery date at all rather than invent a promise.
 */

export const ETA_MIN_BUFFER = 1; // dispatch (24-48 h) rolled into the earliest day
export const ETA_MAX_BUFFER = 3; // dispatch + courier delay headroom
const MAX_REASONABLE_DAYS = 15;

/** "3 Days" -> 3.  Anything that is not a plain day count (e.g. "24-48 hours", "", null) -> null. */
export function parseCourierDays(text) {
  if (text == null) return null;
  const m = /^\s*(\d{1,2})\s*days?\s*$/i.exec(String(text));
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= MAX_REASONABLE_DAYS ? n : null;
}

/** Customer-facing window in whole days from today, or null when there is no usable estimate. */
export function deliveryWindow(courierDays) {
  if (!Number.isFinite(courierDays) || courierDays < 1) return null;
  return { minDays: courierDays + ETA_MIN_BUFFER, maxDays: courierDays + ETA_MAX_BUFFER };
}

/** "13-15 Dec" (same month) or "30 Dec - 1 Jan". `now` is injectable for tests. */
export function formatDeliveryWindow(win, now = new Date()) {
  if (!win) return null;
  const start = new Date(now.getTime() + win.minDays * 86400000);
  const end = new Date(now.getTime() + win.maxDays * 86400000);
  const day = (d) => d.toLocaleDateString('en-IN', { day: 'numeric' });
  const mon = (d) => d.toLocaleDateString('en-IN', { month: 'short' });
  if (mon(start) === mon(end)) return `${day(start)}-${day(end)} ${mon(end)}`;
  return `${day(start)} ${mon(start)} - ${day(end)} ${mon(end)}`;
}

/**
 * Shown before the shopper enters a pincode. From Katana deliveries Oct-Dec 2026 (shipping booked -> delivered):
 * NCR / UP / Punjab median 2.4-4 days, Gujarat / Telangana / West Bengal / Karnataka / Maharashtra 5.2-5.9,
 * Andhra / Tamil Nadu 6.5-6.6 (Kerala 8.7, few orders). "3-7 days" covers the large markets honestly; the
 * pincode check then replaces it with a date window for that pincode.
 */
export const DEFAULT_ETA_TEXT = 'Usually delivered in 3-7 days';

