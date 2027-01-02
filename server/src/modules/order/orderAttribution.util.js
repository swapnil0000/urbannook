/**
 * order.attribution — where the shopper came from, sent by the browser at checkout
 * (client/src/utils/attribution.js → orderAttribution) and stored on the order, so
 * an order's source no longer depends on the `events` collection (kept a few days).
 *
 *   firstTouch  first identifiable source of this device (utm_*, click ids, channel, landing page)
 *   lastTouch   latest visit with a real source before the order
 *   touches     every recorded arrival (≤ 15): channel, time, landing page, referrer, campaign, gclid
 *
 * It is user input: only known keys, short strings, no nesting. Nothing here is
 * trusted for money or eligibility — it is only reported in the admin.
 */
const KEYS = [
  "channel", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "campaign_id", "adset_id", "ad_id", "placement", // Meta Ads ids (stable when an ad is renamed)
  "gclid", "fbclid", "srsltid", "referrer", "landing_referrer", "landing_page", "at", "landed_at",
];
const LONG = new Set(["gclid", "fbclid", "landing_referrer"]);
const MAX_TOUCHES = 15;

const str = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : "");

function cleanTouch(t) {
  if (!t || typeof t !== "object" || Array.isArray(t)) return null;
  const out = {};
  for (const k of KEYS) {
    const v = str(t[k], LONG.has(k) ? 300 : k === "channel" ? 60 : 200);
    if (v) out[k] = v;
  }
  return out.channel ? out : null;
}

/** The cleaned attribution to store on the order, or undefined when the browser sent none. */
export function sanitizeOrderAttribution(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const firstTouch = cleanTouch(raw.firstTouch);
  const lastTouch = cleanTouch(raw.lastTouch);
  const touches = (Array.isArray(raw.touches) ? raw.touches : []).slice(-MAX_TOUCHES).map(cleanTouch).filter(Boolean);
  if (!firstTouch && !lastTouch && !touches.length) return undefined;
  return {
    ...(firstTouch ? { firstTouch } : {}),
    ...(lastTouch ? { lastTouch } : {}),
    touches,
    capturedAt: new Date(),
  };
}
