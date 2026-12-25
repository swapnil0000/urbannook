// Expected delivery window shown on the product page and the "How would you
// like to pay?" checkout screen. Not pincode-specific (the courier quote is not
// used for the promise): ships within 2 days (see ShipsWithinNote) plus transit.
export const DELIVERY_MIN_DAYS = 4;
export const DELIVERY_MAX_DAYS = 6;

const DAY_MS = 86400000;
const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
// "28 Dec - 30 Dec", or just "28 Dec" when both ends are the same day (a 1-day courier estimate).
const rangeLabel = (from, to) => (fmt(from) === fmt(to) ? fmt(from) : `${fmt(from)} - ${fmt(to)}`);

export function getDeliveryWindow(now = new Date()) {
  const base = now instanceof Date ? now.getTime() : Number(now);
  const from = new Date(base + DELIVERY_MIN_DAYS * DAY_MS);
  const to = new Date(base + DELIVERY_MAX_DAYS * DAY_MS);
  return { from, to, label: rangeLabel(from, to) };
}

// Dispatch takes up to 2 days (ShipsWithinNote); DELIVERY_MIN/MAX_DAYS above are that plus 2-4 days of transit.
export const DISPATCH_DAYS = 2;

/**
 * Delivery window for ONE pincode, from the courier's own estimate (`estimatedDays` of the shipping rate, e.g.
 * "3-5 days" or "4 days"). Only an estimate in DAYS is used: anything else ("24-48 hours", missing, nonsense) falls back
 * to the general window, so the page never promises something the courier did not say.
 * Returns { from, to, label, fromCourier }.
 */
export function getDeliveryWindowForTransit(estimatedDays, now = new Date()) {
  const m = /(\d{1,2})\s*(?:-|to|–)?\s*(\d{1,2})?\s*(?:business\s*)?days?/i.exec(String(estimatedDays || ''));
  const lo = m ? Number(m[1]) : NaN;
  const hi = m ? Number(m[2] || m[1]) : NaN;
  if (!Number.isFinite(lo) || lo < 1 || hi < lo || hi > 15) return { ...getDeliveryWindow(now), fromCourier: false };
  const base = now instanceof Date ? now.getTime() : Number(now);
  const from = new Date(base + (DISPATCH_DAYS + lo) * DAY_MS);
  const to = new Date(base + (DISPATCH_DAYS + hi) * DAY_MS);
  return { from, to, label: rangeLabel(from, to), fromCourier: true };
}

// ── Delhi NCR ──
// NCR = Delhi, Gurgaon, Noida / Greater Noida, Ghaziabad, Faridabad. Same-day delivery there is arranged by contacting us
// (component/support/NcrSameDay.jsx), never promised automatically.
const NCR_PIN_RANGES = [
  [110001, 110099], // Delhi
  [121001, 121107], // Faridabad
  [122001, 122102], // Gurgaon
  [201001, 201017], // Ghaziabad
  [201301, 201318], // Noida, Greater Noida
];

export function isNcrPincode(pin) {
  const t = String(pin || '').trim();
  const n = Number(t);
  return /^\d{6}$/.test(t) && NCR_PIN_RANGES.some(([a, b]) => n >= a && n <= b);
}
