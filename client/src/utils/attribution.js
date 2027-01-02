/**
 * Where a visitor came from: pure helpers, no window / localStorage, so they
 * are unit-tested (__tests__/attribution.test.js). analytics.js wires them to
 * the browser:
 *   - first touch  (`un_attribution`): the first identifiable source, kept forever;
 *   - visit touches (`un_touches`):    one entry per arrival on the site (the last 10),
 *     so "came from a Meta ad, came back from Google, bought" is visible;
 *   - at checkout, orderAttribution() is sent with the order and stored on it
 *     (order.attribution), so an order's source no longer depends on the events
 *     collection, which keeps only a few days.
 */

/** Hostname of a referrer string, '' if unparseable. Handles android-app:// too. */
export function referrerHost(ref) {
  try {
    return new URL(ref).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

/**
 * Collapse the raw landing signals into ONE channel string, so queries never
 * have to re-implement referrer regex. This is the field to group/filter by.
 *
 * Google organic vs Google paid: Google Ads auto-tagging always appends `gclid`
 * (or `gbraid`/`wbraid` on iOS app campaigns), so a google.* referrer WITHOUT
 * one of those and without a paid utm_medium is genuine organic search.
 * ⚠️ If auto-tagging is ever turned off in Google Ads AND no utm_medium is set,
 * paid clicks become indistinguishable from organic — keep auto-tagging on.
 *
 * Returns one of: google_organic | google_ads | google_shopping_free |
 * other_search | meta_ads | meta_organic | whatsapp | email | referral | direct
 * | <utm_source> (for any campaign we tagged ourselves).
 */
export function classifyChannel({ utmSource, utmMedium, gclid, fbclid, srsltid, referrer }) {
  const src = (utmSource || '').toLowerCase();
  const med = (utmMedium || '').toLowerCase();
  const isPaidMedium = /^(cpc|ppc|paid|paidsocial|paid_social|display|cpm)$/.test(med);

  // 1. Paid click IDs are unambiguous and beat everything else.
  if (gclid) return 'google_ads';

  // 2. Campaigns we tagged ourselves.
  if (src) {
    if (src === 'google') return isPaidMedium ? 'google_ads' : 'google_organic';
    if (/^(facebook|fb|instagram|ig|meta)$/.test(src)) return isPaidMedium ? 'meta_ads' : 'meta_organic';
    return src; // our own named source (whatsapp, newsletter, influencer, …)
  }

  // 3. fbclid with no utm = a Meta link (organic post or ad without utm tagging).
  if (fbclid) return 'meta_ads';

  // 4. Google Merchant Center free product listings.
  if (srsltid) return 'google_shopping_free';

  // 5. Fall back to where the browser says it came from.
  const host = referrerHost(referrer);
  if (!host) return 'direct';
  // Search only — the host must BE google.<tld> (www already stripped), plus
  // Google News and the Google app on Android. Deliberately anchored so that
  // mail.google.com / drive.google.com / docs.google.com are NOT counted as
  // organic search: a Gmail click is email traffic, not a Google search.
  if (/^google\.[a-z.]+$/.test(host) || host === 'news.google.com' || host.includes('googlequicksearchbox')) {
    return 'google_organic';
  }
  if (host.includes('mail.google') || /(^|\.)(mail|outlook|gmail)\./.test(host)) return 'email';
  if (/(^|\.)(bing|yahoo|duckduckgo|ecosia|brave|yandex)\./.test(host)) return 'other_search';
  if (/(^|\.)(facebook|fb|instagram)\./.test(host) || host === 'fb.me') return 'meta_organic';
  if (host.includes('whatsapp') || host === 'wa.me') return 'whatsapp';
  return 'referral';
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
// Meta Ads URL parameters ({{campaign.id}} etc.): ids survive a campaign/ad rename, names do not.
const AD_ID_KEYS = ['campaign_id', 'adset_id', 'ad_id', 'placement'];
// Payment pages and couriers send people back to us; that return is not a new source.
const NOT_A_SOURCE = /(^|\.)(razorpay\.com|rzp\.io|paytm\.com|phonepe\.com|cashfree\.com|payu\.in|shipmozo\.com)$/;
export const MAX_TOUCHES = 10;
const SAME_VISIT_MS = 30 * 60 * 1000;

/**
 * This page load as one "touch": its channel (classifyChannel), utm tags, click ids,
 * referrer host and landing page. null when it is not a new arrival: a reload or a
 * link from our own site (or from a payment page) without any campaign tag.
 */
export function visitTouch({ search = '', referrer = '', hostname = '', path = '/', now = Date.now() } = {}) {
  const p = new URLSearchParams(search);
  const touch = {};
  [...UTM_KEYS, ...AD_ID_KEYS].forEach((k) => {
    const v = p.get(k);
    if (v) touch[k] = v.slice(0, 100);
  });
  const gclid = p.get('gclid') || p.get('gbraid') || p.get('wbraid');
  const fbclid = p.get('fbclid');
  const srsltid = p.get('srsltid');
  const refHost = referrerHost(referrer);
  const self = String(hostname).toLowerCase().replace(/^www\./, '');
  const ownSite = !!refHost && !!self && (refHost === self || refHost.endsWith(`.${self}`));
  const external = !!refHost && !ownSite && !NOT_A_SOURCE.test(refHost);
  const tagged = Object.keys(touch).length > 0 || !!(gclid || fbclid || srsltid);
  if (refHost && !external && !tagged) return null;

  touch.channel = classifyChannel({
    utmSource: touch.utm_source,
    utmMedium: touch.utm_medium,
    gclid,
    fbclid,
    srsltid,
    referrer: external ? referrer : '',
  });
  if (gclid) touch.gclid = gclid.slice(0, 200);
  if (fbclid) touch.fbclid = fbclid.slice(0, 200);
  if (external) touch.referrer = refHost;
  touch.landing_page = String(path || '/').slice(0, 200);
  touch.at = new Date(now).toISOString();
  return touch;
}

/**
 * Append a touch to the visit list. Two arrivals from the same source within 30
 * minutes are one visit, and back-to-back direct visits collapse into the first,
 * so the 10 slots hold the real path. Returns a new array.
 */
export function addTouch(list, touch) {
  const prev = Array.isArray(list) ? list.filter((t) => t && t.channel && t.at) : [];
  if (!touch) return prev;
  const last = prev[prev.length - 1];
  if (last && last.channel === touch.channel) {
    if (touch.channel === 'direct') return prev;
    if (Date.parse(touch.at) - Date.parse(last.at) < SAME_VISIT_MS) return prev;
  }
  return [...prev, touch].slice(-MAX_TOUCHES);
}

/**
 * What an order stores about its source (sent with the order at checkout):
 *   firstTouch  the stored first-touch record (else the first visit touch);
 *   lastTouch   the latest visit with a real source (direct only if there is none);
 *   touches     every recorded visit, compact: channel, time, landing page, referrer, campaign, gclid.
 */
export function orderAttribution({ firstTouch, touches } = {}) {
  const list = Array.isArray(touches) ? touches.filter((t) => t && t.channel) : [];
  const real = list.filter((t) => t.channel !== 'direct');
  const first = firstTouch && firstTouch.channel ? firstTouch : real[0] || list[0] || null;
  const last = real[real.length - 1] || list[list.length - 1] || null;
  return {
    firstTouch: first,
    lastTouch: last,
    touches: list.map((t) => ({
      channel: t.channel,
      at: t.at,
      ...(t.landing_page ? { landing_page: t.landing_page } : {}),
      ...(t.referrer ? { referrer: t.referrer } : {}),
      ...(t.utm_campaign ? { utm_campaign: t.utm_campaign } : {}),
      // the Google Ads click id, kept on every visit (not only first / last): an ad click in the
      // middle of the journey is the one Google Ads credits, and the gclid ties it to that click
      ...(t.gclid ? { gclid: t.gclid } : {}),
    })),
  };
}
