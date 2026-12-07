/**
 * @module analytics
 * Centralized event tracking for UrbanNook.
 *
 *   App code  →  window.dataLayer.push(...)  →  GTM (GTM-WHPFSBBG)  →  GA4 (G-B7NGCFCRFG) + Meta Pixel
 *
 * Notes for whoever maintains this:
 * - GA4 ecommerce events follow the GA4 recommended schema (snake_case, INR).
 * - Every ecommerce push first clears the previous `ecommerce` object
 *   (GA4 best practice) so stale items[] never leak between events and inflate data.
 * - Everything is gated by config.features.enableAnalytics and wrapped in try/catch
 *   so a tracking failure can never break the UI.
 * - Nothing here sends raw PII (email/phone) to GA4. Hashing for Meta CAPI happens server-side.
 */

import config from '../config/env';
import { classifyChannel, visitTouch, addTouch, orderAttribution } from './attribution';

const CURRENCY = 'INR';
const ATTRIBUTION_KEY = 'un_attribution'; // first-touch utm / click-ids, persisted
const TOUCHES_KEY = 'un_touches'; // one entry per arrival on the site (last 10), see attribution.js

/* ---------------------------------------------------------------------------
 * Low-level helpers
 * ------------------------------------------------------------------------ */

function enabled() {
  return typeof window !== 'undefined' && config.features.enableAnalytics;
}

// Debug logging: ON automatically on localhost, or when VITE_ANALYTICS_DEBUG=true.
// Logs every event to the browser console and tags GA4 events with debug_mode
// so they show up live in GA4 → DebugView. Never active on the real domain.
const IS_LOCAL = typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
function isDebug() {
  return IS_LOCAL || config.features.analyticsDebug;
}

/** Push any object onto the GTM dataLayer. */
function pushEvent(eventData) {
  if (!enabled()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(eventData);
}

/**
 * Send an event straight to GA4 via the on-page Google tag (gtag.js, G-B7NGCFCRFG).
 * THIS is what delivers events to GA4 today — no GTM tags required.
 * The dataLayer pushes are kept alongside so we can move to GTM later with zero code changes.
 */
function sendGtag(eventName, params = {}) {
  if (!enabled()) {
    if (isDebug()) console.warn(`%c⚠️ Analytics OFF → ${eventName} (set VITE_ENABLE_ANALYTICS=true)`, 'color:#D98A5B', params);
    return;
  }
  if (typeof window.gtag !== 'function') {
    if (isDebug()) console.warn(`[Analytics] gtag not loaded — GA4 event skipped: ${eventName}`);
    return;
  }
  const payload = isDebug() ? { ...params, debug_mode: true } : params;
  if (isDebug()) console.log(`%c📊 GA4 → ${eventName}`, 'color:#C6A053;font-weight:bold', payload);
  window.gtag('event', eventName, payload);
}

/**
 * GA4 best practice: clear the previous `ecommerce` object before each new
 * ecommerce event, otherwise items[] from the prior event leak into this one.
 */
export function clearEcommerce() {
  if (!enabled()) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
}

/** Push a GA4 ecommerce event with a guaranteed-clean ecommerce object. */
function pushEcommerce(eventName, ecommerce, dedupeKey) {
  clearEcommerce();
  pushEvent({ event: eventName, ecommerce });   // for future GTM (currently inert)
  sendGtag(eventName, ecommerce);                // direct to GA4 via gtag — this one counts today
  recordEvent(eventName, ecommerce, dedupeKey);  // our own DB
}

/**
 * Relay a pixel event to our server → Meta CAPI.
 * Fire-and-forget: never awaited, never throws to caller.
 * Server adds IP + UA server-side; we provide fbp/fbc + externalId + customData.
 */
function relayCapi(eventName, eventId, customData = {}) {
  if (!enabled()) return;
  try {
    const { fbp, fbc } = getFbCookies();
    const addr = getCachedAddress();
    fetch(`${config.apiBaseUrl}/meta/capi-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventName,
        eventId,
        eventSourceUrl: typeof window !== 'undefined' ? window.location.href : undefined,
        userData: {
          externalId: _currentUserId || getAnonymousId() || undefined,
          email: _currentUserEmail || undefined,
          phone: _currentUserPhone || undefined,
          firstName: _currentUserFirstName || undefined,
          lastName: _currentUserLastName || undefined,
          fbp: fbp || undefined,
          fbc: fbc || undefined,
          zip: addr.zip || undefined,
          city: addr.city || undefined,
          state: addr.state || undefined,
        },
        customData,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch (_) {}
}

/** Send an event to the Meta Pixel (fbq). Silently skips if not loaded. */
function pushPixelEvent(eventName, params = {}, options) {
  if (!enabled()) return;
  if (typeof window.fbq !== 'function') {
    if (isDebug()) console.warn('[Analytics] fbq not loaded, Meta event skipped:', eventName);
    return;
  }
  // Always attach an event_id so Meta can deduplicate this browser event against
  // its server-side counterpart (our CAPI for Purchase; Meta's auto-mirror for the
  // rest). A stable key on every event pushes dedup coverage well past Meta's 75%
  // target. Use the caller's id (e.g. Purchase = orderId) or generate a unique one.
  // eventID MUST be the 4th argument, never inside params.
  const eventID = (options && options.eventID) || uuid();
  if (isDebug()) console.log(`%c📘 Meta → ${eventName}`, 'color:#7e9cc9;font-weight:bold', { params, eventID });
  window.fbq('track', eventName, params, { eventID });
}

/**
 * Map an app product shape → GA4 item. Omits empty/placeholder fields.
 *
 * GOOGLE ONLY: `item_id` is the variant SKU when known, so it matches the `id` column of
 * the Google Merchant feed (server/src/controller/catalog.controller.js → googleProductFeed).
 * That match is what powers Google Ads dynamic remarketing and PMax cart-data reporting.
 * Falls back to productId when there is no SKU. Meta is unaffected: Pixel/CAPI
 * `content_ids` keep using `itemId` (productId), which is what the Meta catalog's
 * item_group_id matches.
 */
function toItem({ itemId, sku, itemName, itemVariant, price, quantity, index, listId, listName } = {}) {
  const item = { item_id: sku || itemId, item_name: itemName };
  if (itemVariant && itemVariant !== 'N/A') item.item_variant = itemVariant;
  if (price != null) item.price = price;
  if (quantity != null) item.quantity = quantity;
  if (index != null) item.index = index;
  if (listId) item.item_list_id = listId;
  if (listName) item.item_list_name = listName;
  return item;
}
/**
 * Map offer identity → flat event params. Every offer-driven event carries the
 * same four keys so the admin side can group by offer without knowing which
 * subsystem produced it (admin combo banner, cart_rule, quantity nudge, coupon).
 *   offer_type: combo_free_shipping | quantity_discount | threshold_free_shipping | coupon
 *   offer_source: admin_banner | cart_rule | coupon
 */
function offerParams({ offerId, offerType, offerName, offerSource } = {}) {
  const out = {};
  if (offerId) out.offer_id = String(offerId);
  if (offerType) out.offer_type = offerType;
  if (offerName) out.offer_name = String(offerName).slice(0, 100);
  if (offerSource) out.offer_source = offerSource;
  return out;
}

const ANON_KEY = 'un_anon_id';
const SESSION_KEY = 'un_session';
const CACHED_ADDRESS_KEY = 'un_last_address';         
const SESSION_TTL = 30 * 60 * 1000;       
const FLUSH_INTERVAL = 5000;              
const MAX_QUEUE = 15;           

let _eventQueue = [];
let _flushTimer = null;
let _currentUserId = null;
let _currentUserEmail = null;
let _currentUserPhone = null;
let _currentUserFirstName = null;
let _currentUserLastName = null;

/** RFC4122-ish id without a dependency. */
function uuid() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch { /* fall through */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * Cache delivery address after checkout — used to send ZIP/city/state in CAPI
 * for future AddToCart/InitiateCheckout events for returning users.
 */
export function cacheAddressForCapi({ zip, city, state } = {}) {
  if (!zip && !city && !state) return;
  try {
    const data = {};
    if (zip) data.zip = String(zip).trim();
    if (city) data.city = String(city).trim();
    if (state) data.state = String(state).trim();
    localStorage.setItem(CACHED_ADDRESS_KEY, JSON.stringify(data));
  } catch (_) {}
}

function getCachedAddress() {
  try {
    const raw = localStorage.getItem(CACHED_ADDRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

/** Persistent per-device id — set once, survives login/logout (enables stitching). */
export function getAnonymousId() {
  if (typeof window === 'undefined') return null;
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) { id = uuid(); localStorage.setItem(ANON_KEY, id); }
    return id;
  } catch { return null; }
}

/** Session id with a 30-min sliding inactivity window. */
function getSessionId() {
  if (typeof window === 'undefined') return null;
  try {
    const now = Date.now();
    const raw = localStorage.getItem(SESSION_KEY);
    let session = raw ? JSON.parse(raw) : null;
    if (!session || !session.id || (now - session.ts) > SESSION_TTL) {
      session = { id: uuid(), ts: now };
    } else {
      session.ts = now; // refresh activity
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session.id;
  } catch { return null; }
}

/** POST the current queue to our backend. keepalive=true for the final unload flush. */
function flushEvents(useKeepalive = false) {
  if (!_eventQueue.length) return;
  const batch = _eventQueue.splice(0, _eventQueue.length);
  try {
    fetch(`${config.apiBaseUrl}/events/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch }),
      keepalive: useKeepalive,
    }).catch(() => { /* analytics must never throw */ });
  } catch { /* ignore */ }
}

function scheduleFlush() {
  if (_flushTimer) return;
  _flushTimer = setTimeout(() => { _flushTimer = null; flushEvents(); }, FLUSH_INTERVAL);
}

/** Queue one event for our own backend (batched). Called by the 3 choke points. */
function recordEvent(eventName, properties = {}, dedupeKey) {
  if (!enabled() || typeof window === 'undefined') return;
  try {
    _eventQueue.push({
      eventName,
      // Set only for events the SERVER also writes (purchase). The server
      // collapses both writers onto this key, so revenue is never counted twice.
      ...(dedupeKey ? { dedupeKey } : {}),
      userId: _currentUserId || undefined,
      anonymousId: getAnonymousId(),
      sessionId: getSessionId(),
      properties,
      url: window.location.href,
      path: window.location.pathname,
      referrer: document.referrer || undefined,
      attribution: getAttribution(),
      timestamp: Date.now(),
    });
    if (_eventQueue.length >= MAX_QUEUE) flushEvents();
    else scheduleFlush();
  } catch (error) {
    if (isDebug()) console.warn('[Analytics] recordEvent:', error);
  }
}

// Final best-effort flush so the last events of a session aren't lost.
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushEvents(true);
  });
  window.addEventListener('pagehide', () => flushEvents(true));
}

/** Generic custom (non-ecommerce) event. */
export function track(eventName, params = {}) {
  try {
    pushEvent({ event: eventName, ...params });  // for future GTM
    sendGtag(eventName, params);                  // direct to GA4 now
    recordEvent(eventName, params);               // our own DB
  } catch (error) {
    console.warn('[Analytics]', eventName, error);
  }
}

/* ---------------------------------------------------------------------------
 * Identity & attribution
 * ------------------------------------------------------------------------ */

/** Associate the current user with all subsequent events (GA4 user_id). */
export function setUserId(userId) {
  if (!userId) return;
  _currentUserId = String(userId); // attach to all subsequent first-party events
  try {
    pushEvent({ event: 'set_user_id', user_id: String(userId) });
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('set', { user_id: String(userId) }); // applies to all later GA4 events
    }
  } catch (error) {
    console.warn('[Analytics] setUserId:', error);
  }
}

/**
 * Manual Advanced Matching — pass a logged-in user's identity to the Meta Pixel so
 * EVERY browser event carries email/phone/name (Meta normalizes + hashes client-side
 * before sending). Biggest EMQ lever for logged-in sessions. Call on login + session restore.
 * Note (DPDP): ideally gate behind marketing consent.
 */
export function setMetaAdvancedMatching({ email, phone, firstName, lastName, userId } = {}) {
  // Cache PII for CAPI relay (AddToCart/InitiateCheckout server-side signals)
  if (email) _currentUserEmail = email;
  if (phone) _currentUserPhone = phone;
  if (firstName) _currentUserFirstName = firstName;
  if (lastName) _currentUserLastName = lastName;

  if (!enabled()) return;
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  const pixelId = config.metaPixelId;
  if (!pixelId) return;
  try {
    const userData = {};
    if (email) userData.em = String(email).trim().toLowerCase();
    if (phone) {
      // Normalize to digits + India country code (91XXXXXXXXXX) to match the server's
      // hashPhone, so the browser and CAPI phone hashes are identical and reinforce matching.
      let digits = String(phone).replace(/\D/g, '');
      if (digits.length === 10) digits = `91${digits}`;
      if (digits) userData.ph = digits;
    }
    if (firstName) userData.fn = String(firstName).trim().toLowerCase();
    if (lastName) userData.ln = String(lastName).trim().toLowerCase();
    if (userId) userData.external_id = String(userId);
    if (Object.keys(userData).length === 0) return;
    // Re-assert autoConfig:false BEFORE re-init so this fbq('init') can never turn Meta's
    // automatic event detection back on (that was the source of the fake AddToCart flood).
    window.fbq('set', 'autoConfig', false, pixelId);
    // Re-init with advanced matching data — Meta merges it for subsequent events (no extra PageView).
    window.fbq('init', pixelId, userData);
    if (isDebug()) console.log('%c📘 Meta Advanced Matching set', 'color:#7e9cc9;font-weight:bold', Object.keys(userData));
  } catch (error) {
    console.warn('[Analytics] setMetaAdvancedMatching:', error);
  }
}

/**
 * This page load's source, added to the visit list once per load (the first call
 * runs on the landing hit, before client-side routing wipes the query string).
 */
let _touchRecorded = false;
function recordVisitTouch() {
  if (_touchRecorded || typeof window === 'undefined') return;
  _touchRecorded = true;
  try {
    const touch = visitTouch({
      search: window.location.search,
      referrer: document.referrer,
      hostname: window.location.hostname,
      path: window.location.pathname,
    });
    const list = JSON.parse(localStorage.getItem(TOUCHES_KEY) || '[]');
    localStorage.setItem(TOUCHES_KEY, JSON.stringify(addTouch(list, touch)));
  } catch { /* attribution must never break the page */ }
}

/**
 * The order's source, sent with the order at checkout and stored on it
 * (order.attribution: firstTouch, lastTouch, touches). Works with analytics off or
 * blocked: it only reads what this browser already recorded.
 */
export function getOrderAttribution() {
  if (typeof window === 'undefined') return null;
  try {
    recordVisitTouch();
    return orderAttribution({
      firstTouch: getAttribution(),
      touches: JSON.parse(localStorage.getItem(TOUCHES_KEY) || '[]'),
    });
  } catch {
    return null;
  }
}

/**
 * First-touch attribution, locked on the landing hit before client-side routing
 * destroys the query string.
 *
 * First-touch with ONE exception: a stored `direct` is not really a source, it
 * just means we couldn't see one. If that same device later arrives with a real
 * source (a Google search, a campaign link), that identifiable source replaces
 * the earlier `direct` — otherwise every visitor whose very first hit was a bare
 * URL would be permanently stamped `direct`, and the Google search that actually
 * brought them back would never be counted. Once a real source is stored, it is
 * never overwritten. This mirrors how GA4 treats direct.
 */
export function captureAttribution() {
  if (typeof window === 'undefined') return null;
  recordVisitTouch();
  try {
    const stored = localStorage.getItem(ATTRIBUTION_KEY);
    const existing = stored ? JSON.parse(stored) : null;
    if (existing && existing.channel && existing.channel !== 'direct') return existing;

    // Records written before channel classification existed have utm/referrer
    // data but no `channel`. Classify them from what they already hold rather
    // than from the CURRENT visit — otherwise every returning visitor would be
    // re-stamped with today's source and their real first touch would be lost.
    if (existing && !existing.channel) {
      const backfilled = classifyChannel({
        utmSource: existing.utm_source,
        utmMedium: existing.utm_medium,
        gclid: existing.gclid,
        fbclid: existing.fbclid,
        srsltid: existing.srsltid,
        referrer: existing.landing_referrer,
      });
      if (backfilled !== 'direct') {
        const merged = { ...existing, channel: backfilled };
        localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(merged));
        return merged;
      }
      // Genuinely unattributable first touch — fall through and let this
      // visit's real source claim it, same as a stored `direct`.
    }

    const p = new URLSearchParams(window.location.search);
    const attribution = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((k) => {
      const v = p.get(k);
      if (v) attribution[k] = v;
    });
    const gclid = p.get('gclid') || p.get('gbraid') || p.get('wbraid');
    if (gclid) attribution.gclid = gclid;
    const fbclid = p.get('fbclid');
    if (fbclid) attribution.fbclid = fbclid;
    const srsltid = p.get('srsltid');
    if (srsltid) attribution.srsltid = srsltid;
    const ref = document.referrer;
    if (ref && !ref.includes(window.location.hostname)) attribution.landing_referrer = ref;
    attribution.landing_page = window.location.pathname;

    attribution.channel = classifyChannel({
      utmSource: attribution.utm_source,
      utmMedium: attribution.utm_medium,
      gclid,
      fbclid,
      srsltid,
      referrer: attribution.landing_referrer,
    });
    attribution.landed_at = new Date().toISOString();

    // Nothing learned this visit — keep the earlier record rather than
    // rewriting its timestamp on every direct return visit.
    if (existing && attribution.channel === 'direct') return existing;

    localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(attribution));
    return attribution;
  } catch (error) {
    console.warn('[Analytics] captureAttribution:', error);
    return null;
  }
}

function getAttribution() {
  try {
    const stored = localStorage.getItem(ATTRIBUTION_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

/**
 * Read Meta's `_fbp` / `_fbc` cookies (and synthesize `_fbc` from a `fbclid` in the
 * URL / stored attribution if the cookie is absent). Pass these to the server at
 * checkout so the Conversions API can include them — the single biggest
 * match-quality (EMQ) lever for server-side events.
 */
export function getFbCookies() {
  if (typeof document === 'undefined') return {};
  try {
    const read = (name) => {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    };
    const fbp = read('_fbp');
    let fbc = read('_fbc');
    if (!fbc) {
      const fbclid = new URLSearchParams(window.location.search).get('fbclid') || getAttribution().fbclid;
      if (fbclid) fbc = `fb.1.${Date.now()}.${fbclid}`;
    }
    const out = {};
    if (fbp) out.fbp = fbp;
    if (fbc) out.fbc = fbc;
    return out;
  } catch {
    return {};
  }
}

/** SKU of a product's variant by name (for GA4 `item_id`); '' when unknown. */
export function variantSku(product, variantName) {
  const vs = product?.variantDetails || [];
  const v = vs.find((x) => x.variantName === variantName) || (vs.length === 1 ? vs[0] : null);
  return (v?.sku || '').trim();
}

/**
 * Read the GA4 client id (`_ga` cookie) and current session id (`_ga_<stream>`
 * cookie) so the server can send the webhook fallback purchase as the SAME GA4
 * user and session — that is what lets GA4 dedupe it against the browser hit and
 * keeps the Google Ads click attribution on the session.
 */
const GA4_STREAM_SUFFIX = 'B7NGCFCRFG'; // G-B7NGCFCRFG → cookie `_ga_B7NGCFCRFG`
export function getGaIds() {
  if (typeof document === 'undefined') return {};
  try {
    const read = (name) => {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    };
    const out = {};
    // `GA1.1.<random>.<timestamp>` → client_id is the last two segments
    const ga = read('_ga')?.split('.');
    if (ga?.length >= 4) out.gaClientId = `${ga[ga.length - 2]}.${ga[ga.length - 1]}`;
    // Old format `GS1.1.<session_id>.…`, new format `GS2.1.s<session_id>$o…`
    const gs = read(`_ga_${GA4_STREAM_SUFFIX}`);
    const sessionId = gs?.match(/^GS2\.\d+\.s(\d+)/)?.[1] || gs?.match(/^GS1\.\d+\.(\d+)\./)?.[1];
    if (sessionId) out.gaSessionId = sessionId;
    return out;
  } catch {
    return {};
  }
}

/* ---------------------------------------------------------------------------
 * Page / navigation  (React Router does NOT auto-fire pageviews in an SPA)
 * ------------------------------------------------------------------------ */

// landing=true: the first page of a visit. The on-page Google tag and the Meta
// pixel base code already count it, so it goes to our own DB only (with
// `landing: true`), never to GA4 / Meta again.
export function trackPageView({ pagePath, pageTitle, landing = false } = {}) {
  try {
    captureAttribution(); // lock first-touch before any navigation wipes the query string
    const params = {
      page_location: typeof window !== 'undefined' ? window.location.href : '',
      page_title: pageTitle || (typeof document !== 'undefined' ? document.title : ''),
      page_path: pagePath || (typeof window !== 'undefined' ? window.location.pathname : ''),
      ...getAttribution(),
    };
    if (landing) {
      recordEvent('page_view', { ...params, landing: true }); // our own DB only
      return;
    }
    pushEvent({ event: 'page_view', ...params }); // for future GTM
    sendGtag('page_view', params);                 // direct to GA4 now
    pushPixelEvent('PageView');                     // Meta PageView on SPA navigation
    recordEvent('page_view', params);               // our own DB
  } catch (error) {
    console.warn('[Analytics] trackPageView:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Product discovery & consideration
 * ------------------------------------------------------------------------ */

// placement (optional): where on the page the list sat, e.g. the blog's
// "strip" / "sidebar" / "endcard" / "shop" blocks.
export function trackViewItemList({ items = [], listId, listName, placement }) {
  try {
    pushEcommerce('view_item_list', {
      item_list_id: listId,
      item_list_name: listName,
      ...(placement ? { placement } : {}),
      items: items.map((it, index) => toItem({ ...it, index })),
    });
  } catch (error) {
    console.warn('[Analytics] trackViewItemList:', error);
  }
}

export function trackSelectItem({ itemId, sku, itemName, itemVariant, price, listId, listName, index, placement }) {
  try {
    pushEcommerce('select_item', {
      item_list_id: listId,
      item_list_name: listName,
      ...(placement ? { placement } : {}),
      items: [toItem({ itemId, sku, itemName, itemVariant, price, index })],
    });
  } catch (error) {
    console.warn('[Analytics] trackSelectItem:', error);
  }
}

export function trackViewItem({ itemId, sku, itemName, itemVariant, price, quantity = 1 }) {
  try {
    pushEcommerce('view_item', {
      currency: CURRENCY,
      value: price,
      items: [toItem({ itemId, sku, itemName, itemVariant, price, quantity })],
    });
    const vcEventId = uuid();
    pushPixelEvent('ViewContent', { content_ids: [itemId], content_name: itemName, content_type: 'product', value: price, currency: CURRENCY }, { eventID: vcEventId });
    relayCapi('ViewContent', vcEventId, { content_ids: [itemId], content_name: itemName, content_type: 'product', value: price, currency: CURRENCY });
  } catch (error) {
    console.warn('[Analytics] trackViewItem:', error);
  }
}

export function trackAddToWishlist({ itemId, sku, itemName, itemVariant, price }) {
  try {
    pushEcommerce('add_to_wishlist', {
      currency: CURRENCY,
      value: price,
      items: [toItem({ itemId, sku, itemName, itemVariant, price })],
    });
    pushPixelEvent('AddToWishlist', { content_ids: [itemId], content_name: itemName, value: price, currency: CURRENCY });
  } catch (error) {
    console.warn('[Analytics] trackAddToWishlist:', error);
  }
}

export function trackRemoveFromWishlist({ itemId, itemName, price }) {
  try {
    track('remove_from_wishlist', { item_id: itemId, item_name: itemName, price });
  } catch (error) {
    console.warn('[Analytics] trackRemoveFromWishlist:', error);
  }
}

/** Back-in-stock signup on an out-of-stock PDP. Email goes to the backend, NOT to GA4. */
export function trackNotifyMe({ itemId, itemVariant }) {
  try {
    track('notify_me', { item_id: itemId, item_variant: itemVariant, has_email: true });
  } catch (error) {
    console.warn('[Analytics] trackNotifyMe:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Cart
 * ------------------------------------------------------------------------ */

export function trackAddToCart({ itemId, sku, itemName, itemVariant, price, quantity = 1, placement, offerId, offerType, offerName, offerSource }) {
  try {
    pushEcommerce('add_to_cart', {
      currency: CURRENCY,
      value: price * quantity,
      ...(placement ? { placement } : {}),
      // Offer attribution — set only when this add was driven by an offer
      // (combo/free-shipping nudge, quantity-discount rule). Lets the admin
      // funnel answer "which offer actually produced this add_to_cart".
      ...offerParams({ offerId, offerType, offerName, offerSource }),
      items: [toItem({ itemId, sku, itemName, itemVariant, price, quantity })],
    });
    const atcEventId = uuid();
    pushPixelEvent('AddToCart', { content_ids: [itemId], contents: [{ id: itemId, quantity }], content_name: itemName, content_type: 'product', value: price * quantity, currency: CURRENCY }, { eventID: atcEventId });
    relayCapi('AddToCart', atcEventId, { content_ids: [itemId], contents: [{ id: itemId, quantity }], value: price * quantity, currency: CURRENCY });
  } catch (error) {
    console.warn('[Analytics] trackAddToCart:', error);
  }
}

export function trackRemoveFromCart({ itemId, sku, itemName, itemVariant, price, quantity = 1 }) {
  try {
    pushEcommerce('remove_from_cart', {
      currency: CURRENCY,
      value: price * quantity,
      items: [toItem({ itemId, sku, itemName, itemVariant, price, quantity })],
    });
  } catch (error) {
    console.warn('[Analytics] trackRemoveFromCart:', error);
  }
}

export function trackViewCart({ items = [], value }) {
  try {
    pushEcommerce('view_cart', {
      currency: CURRENCY,
      value,
      items: items.map((it) => toItem(it)),
    });
  } catch (error) {
    console.warn('[Analytics] trackViewCart:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Checkout
 * ------------------------------------------------------------------------ */

export function trackBeginCheckout({ items = [], value, coupon, isGuest }) {
  try {
    pushEcommerce('begin_checkout', {
      currency: CURRENCY,
      value,
      ...(coupon ? { coupon } : {}),
      ...(isGuest != null ? { is_guest: isGuest } : {}),
      items: items.map((it) => toItem(it)),
    });
    const icEventId = uuid();
    pushPixelEvent('InitiateCheckout', { content_ids: items.map((i) => i.itemId), contents: items.map((i) => ({ id: i.itemId, quantity: i.quantity || 1 })), value, currency: CURRENCY, num_items: items.reduce((n, i) => n + (i.quantity || 1), 0) }, { eventID: icEventId });
    relayCapi('InitiateCheckout', icEventId, { content_ids: items.map((i) => i.itemId), contents: items.map((i) => ({ id: i.itemId, quantity: i.quantity || 1 })), value, currency: CURRENCY, num_items: items.reduce((n, i) => n + (i.quantity || 1), 0) });
  } catch (error) {
    console.warn('[Analytics] trackBeginCheckout:', error);
  }
}

export function trackAddShippingInfo({ items = [], value, shipping, pincode, step, isGuest }) {
  try {
    pushEcommerce('add_shipping_info', {
      currency: CURRENCY,
      value,
      ...(shipping != null ? { shipping } : {}),
      ...(pincode ? { pincode } : {}),
      ...(step ? { step } : {}),
      ...(isGuest != null ? { is_guest: isGuest } : {}),
      items: items.map((it) => toItem(it)),
    });
  } catch (error) {
    console.warn('[Analytics] trackAddShippingInfo:', error);
  }
}

export function trackAddPaymentInfo({ items = [], value, paymentMethod, eventId, isGuest }) {
  try {
    pushEcommerce('add_payment_info', {
      currency: CURRENCY,
      value,
      ...(paymentMethod ? { payment_type: paymentMethod } : {}),
      ...(eventId ? { event_id: eventId } : {}),
      ...(isGuest != null ? { is_guest: isGuest } : {}),
      items: items.map((it) => toItem(it)),
    });
    pushPixelEvent('AddPaymentInfo', { content_ids: items.map((i) => i.itemId), value, currency: CURRENCY });
  } catch (error) {
    console.warn('[Analytics] trackAddPaymentInfo:', error);
  }
}

export function trackCheckoutStep({ step, stepLabel, isGuest }) {
  try {
    track('checkout_step_completed', { step, step_label: stepLabel, ...(isGuest != null ? { is_guest: isGuest } : {}) });
  } catch (error) {
    console.warn('[Analytics] trackCheckoutStep:', error);
  }
}

export function trackSelectPaymentMethod({ paymentMethod }) {
  try {
    track('select_payment_method', { payment_method: paymentMethod });
  } catch (error) {
    console.warn('[Analytics] trackSelectPaymentMethod:', error);
  }
}

export function trackApplyCoupon({ coupon, discount, status = 'success', errorType, isGuest }) {
  try {
    track('apply_coupon', {
      coupon,
      discount,
      status,
      currency: CURRENCY,
      ...(errorType ? { error_type: errorType } : {}),
      ...(isGuest != null ? { is_guest: !!isGuest } : {}),
      ...offerParams({ offerId: coupon, offerType: 'coupon', offerName: coupon, offerSource: 'coupon' }),
    });
  } catch (error) {
    console.warn('[Analytics] trackApplyCoupon:', error);
  }
}

export function trackRemoveCoupon({ coupon, isGuest }) {
  try {
    track('remove_coupon', {
      coupon,
      ...(isGuest != null ? { is_guest: !!isGuest } : {}),
      ...offerParams({ offerId: coupon, offerType: 'coupon', offerName: coupon, offerSource: 'coupon' }),
    });
  } catch (error) {
    console.warn('[Analytics] trackRemoveCoupon:', error);
  }
}

export function trackPaymentModalDismissed({ orderId, value }) {
  try {
    track('payment_modal_dismissed', { order_id: orderId, value });
  } catch (error) {
    console.warn('[Analytics] trackPaymentModalDismissed:', error);
  }
}

export function trackPaymentFailed({ errorCode, errorDescription, paymentMethod, value, orderId }) {
  try {
    track('payment_failed', {
      error_code: errorCode,
      error_description: (errorDescription || '').slice(0, 100),
      payment_method: paymentMethod,
      value,
      order_id: orderId,
    });
  } catch (error) {
    console.warn('[Analytics] trackPaymentFailed:', error);
  }
}

export function trackOrderCreated({ orderId, userType, paymentMethod }) {
  try {
    track('order_created', { order_id: orderId, user_type: userType, payment_method: paymentMethod });
  } catch (error) {
    console.warn('[Analytics] trackOrderCreated:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Purchase
 * The browser gtag hit below is the primary GA4 purchase (and, via the GA4 import,
 * the Google Ads conversion). The Razorpay webhook sends the same transaction_id to
 * GA4 through the Measurement Protocol as a fallback for hits the browser loses
 * (ad-blockers, closed tabs, late FAILED→PAID recovery) — GA4 dedupes on
 * transaction_id. See server/src/services/ga4.mp.service.js.
 * ------------------------------------------------------------------------ */

/**
 * Google Ads Enhanced Conversions: hand the buyer's email/phone/name to the Google
 * tag. gtag normalises and SHA-256 hashes them before they leave the browser, and
 * Google uses them to match the sale to an ad click when cookies are missing.
 * Requires "Include user-provided data from your website" to be ON in the Google
 * tag settings, otherwise gtag ignores it.
 */
function setGoogleUserData({ email, phone, name }) {
  if (!enabled() || typeof window.gtag !== 'function') return;
  const userData = {};
  const cleanEmail = email?.trim().toLowerCase();
  if (cleanEmail) userData.email = cleanEmail;
  let digits = phone ? String(phone).replace(/\D/g, '') : '';
  if (digits.length === 10) digits = `91${digits}`; // bare Indian mobile → add country code
  if (digits.length >= 11) userData.phone_number = `+${digits}`; // E.164
  const parts = name?.trim().split(/\s+/) || [];
  if (parts[0]) {
    userData.address = { first_name: parts[0] };
    if (parts.length > 1) userData.address.last_name = parts.slice(1).join(' ');
  }
  if (Object.keys(userData).length) window.gtag('set', 'user_data', userData);
}

/**
 * Fire a native Google Ads conversion through the on-page gtag (AW-18461503961 is
 * configured in index.html). `transaction_id` lets Google Ads drop repeats of the
 * same order, e.g. a refreshed confirmation page.
 */
export const trackGoogleAdsConversion = (label, value, transactionId, currency = CURRENCY) => {
  if (!enabled()) return;
  if (typeof window.gtag === 'function' && import.meta.env.VITE_GOOGLE_ADS_ID && label) {
    window.gtag('event', 'conversion', {
      send_to: `${import.meta.env.VITE_GOOGLE_ADS_ID}/${label}`,
      value: Number(value) || 0,
      currency,
      transaction_id: String(transactionId || ''),
    });
  }
};

export function trackPurchase({ transactionId, value, shipping = 0, tax = 0, coupon, items = [], paymentMethod, eventId, email, phone, name, externalId }) {
  try {
    // Must be set BEFORE the purchase hit so gtag attaches it to that event.
    setGoogleUserData({ email, phone, name });
    // Feed Advanced Matching so the BROWSER Purchase pixel carries hashed email/phone/name/external_id.
    // Critical for GUESTS (most traffic): they enter contact at checkout but never logged in, so
    // setMetaAdvancedMatching was never called for them — without this the browser Purchase event
    // has no PII and the web Event Match Quality stays low (~28% phone / external_id). The server
    // CAPI already has this data; this closes the browser side.
    if (email || phone || name || externalId) {
      setMetaAdvancedMatching({
        email,
        phone,
        firstName: name ? name.split(' ')[0] : undefined,
        lastName: name ? name.split(' ').slice(1).join(' ') : undefined,
        userId: externalId, // sets the pixel's external_id (use real userId, else anonymousId)
      });
    }
    pushEcommerce('purchase', {
      transaction_id: transactionId,
      value,
      currency: CURRENCY,
      shipping,
      tax,
      ...(coupon ? { coupon } : {}),
      ...(paymentMethod ? { payment_method: paymentMethod } : {}),
      ...(eventId ? { event_id: eventId } : {}),
      items: items.map((it) => toItem(it)),
    },
    // Same key the Razorpay webhook writes (`purchase:<orderId>`), so whichever
    // arrives first creates the row and the other is a no-op. Only set when we
    // actually have the orderId — a blank key would collide across all orders.
    eventId ? `purchase:${eventId}` : undefined);
    // Google Ads purchase conversion. Keyed on our orderId so refreshes don't double count.
    trackGoogleAdsConversion(import.meta.env.VITE_GADS_LABEL_PURCHASE, value, eventId || transactionId);
    pushPixelEvent(
      'Purchase',
      {
        content_ids: items.map((i) => i.itemId),
        contents: items.map((i) => ({ id: i.itemId, quantity: i.quantity || 1 })),
        content_type: 'product',
        value,
        currency: CURRENCY,
        num_items: items.reduce((n, i) => n + (i.quantity || 1), 0),
      },
      eventId ? { eventID: eventId } : undefined, // dedup key = orderId (4th arg)
    );
  } catch (error) {
    console.warn('[Analytics] trackPurchase:', error);
  }
}

export function trackRefund({ transactionId, value, items = [] }) {
  try {
    pushEcommerce('refund', {
      transaction_id: transactionId,
      value,
      currency: CURRENCY,
      ...(items.length ? { items: items.map((it) => toItem(it)) } : {}),
    });
  } catch (error) {
    console.warn('[Analytics] trackRefund:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Auth & identity events
 * ------------------------------------------------------------------------ */

export function trackLogin({ method, userId, isNewUser, email, phone, name }) {
  try {
    setUserId(userId);
    setMetaAdvancedMatching({ email, phone, firstName: name ? name.split(' ')[0] : undefined, lastName: name ? name.split(' ').slice(1).join(' ') : undefined, userId });
    track('login', { method, ...(userId ? { user_id: String(userId) } : {}), ...(isNewUser != null ? { is_new_user: isNewUser } : {}) });
  } catch (error) {
    console.warn('[Analytics] trackLogin:', error);
  }
}

export function trackSignUp({ method, userId, mobileProvided, email, phone, name }) {
  try {
    setUserId(userId);
    setMetaAdvancedMatching({ email, phone, firstName: name ? name.split(' ')[0] : undefined, lastName: name ? name.split(' ').slice(1).join(' ') : undefined, userId });
    track('sign_up', { method, ...(userId ? { user_id: String(userId) } : {}), ...(mobileProvided != null ? { mobile_provided: mobileProvided } : {}) });
    pushPixelEvent('CompleteRegistration', { method });
  } catch (error) {
    console.warn('[Analytics] trackSignUp:', error);
  }
}

export function trackLoginFailed({ method, errorCode }) {
  try {
    track('login_failed', { method, error_code: errorCode });
  } catch (error) {
    console.warn('[Analytics] trackLoginFailed:', error);
  }
}

export function trackLogout({ userId }) {
  try {
    track('logout', { ...(userId ? { user_id: String(userId) } : {}) });
  } catch (error) {
    console.warn('[Analytics] trackLogout:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Engagement, leads, search, promotions, errors
 * ------------------------------------------------------------------------ */

export function trackSearch({ searchTerm }) {
  try {
    track('search', { search_term: searchTerm });
    pushPixelEvent('Search', { search_string: searchTerm });
  } catch (error) {
    console.warn('[Analytics] trackSearch:', error);
  }
}

export function trackViewSearchResults({ searchTerm, resultsCount, sortBy }) {
  try {
    track('view_search_results', { search_term: searchTerm, results_count: resultsCount, ...(sortBy ? { sort_by: sortBy } : {}) });
  } catch (error) {
    console.warn('[Analytics] trackViewSearchResults:', error);
  }
}

export function trackGenerateLead({ leadType, formName, contactMethod, source }) {
  try {
    track('generate_lead', { lead_type: leadType, form_name: formName, contact_method: contactMethod, source });
    pushPixelEvent('Lead', { content_name: formName, content_category: leadType });
  } catch (error) {
    console.warn('[Analytics] trackGenerateLead:', error);
  }
}

export function trackViewPromotion({ promotionId, promotionName, creativeSlot, offerId, offerType, offerName, offerSource, itemId, itemName, price }) {
  try {
    pushEcommerce('view_promotion', {
      promotion_id: promotionId,
      promotion_name: promotionName,
      creative_slot: creativeSlot,
      ...offerParams({ offerId, offerType, offerName, offerSource }),
      // The promoted product, so offer impression → add_to_cart can be joined per SKU.
      ...(itemId ? { items: [toItem({ itemId, itemName, price })] } : {}),
    });
  } catch (error) {
    console.warn('[Analytics] trackViewPromotion:', error);
  }
}

export function trackSelectPromotion({ promotionId, promotionName, creativeSlot, ctaText, offerId, offerType, offerName, offerSource, itemId, itemName, price }) {
  try {
    pushEcommerce('select_promotion', {
      promotion_id: promotionId,
      promotion_name: promotionName,
      creative_slot: creativeSlot,
      ...(ctaText ? { cta_text: ctaText } : {}),
      ...offerParams({ offerId, offerType, offerName, offerSource }),
      ...(itemId ? { items: [toItem({ itemId, itemName, price })] } : {}),
    });
  } catch (error) {
    console.warn('[Analytics] trackSelectPromotion:', error);
  }
}

/**
 * Free-shipping threshold crossed (or lost again) as the cart value changes.
 * Fired by the cart surfaces, not by the banner, since it's a cart-level state.
 */
export function trackFreeShippingUnlocked({ unlocked, cartValue, threshold, offerId, offerType, offerName, offerSource }) {
  try {
    track(unlocked ? 'free_shipping_unlocked' : 'free_shipping_lost', {
      cart_value: cartValue,
      threshold,
      currency: CURRENCY,
      ...offerParams({ offerId, offerType, offerName, offerSource }),
    });
  } catch (error) {
    console.warn('[Analytics] trackFreeShippingUnlocked:', error);
  }
}

export function trackShare({ contentType, itemId, method }) {
  try {
    track('share', { content_type: contentType, item_id: itemId, method });
  } catch (error) {
    console.warn('[Analytics] trackShare:', error);
  }
}

/**
 * User selects a product variant (color, size, finish, etc.)
 * → Meta: CustomizeProduct (standard event — helps catalog dynamic ads)
 * → GA4: customize_product (custom ecommerce event)
 * → DB: variant_selected
 */
export function trackVariantSelect({ itemId, itemName, variantName, price }) {
  try {
    const eventId = uuid();
    pushEcommerce('variant_selected', {
      item_id: itemId,
      item_name: itemName,
      item_variant: variantName,
      price,
    });
    pushPixelEvent('CustomizeProduct', {
      content_ids: [itemId],
      content_name: itemName,
      content_type: 'product',
      variant: variantName,
    }, { eventID: eventId });
    relayCapi('CustomizeProduct', eventId, { content_ids: [itemId], content_name: itemName, content_type: 'product' });
  } catch (error) {
    console.warn('[Analytics] trackVariantSelect:', error);
  }
}

/**
 * User enters a pincode to check delivery availability.
 * → DB only (no standard Meta/GA4 event for this — stored for drop-off analysis)
 * serviceable: true = delivery available, false = not available / error
 */
export function trackDeliveryCheck({ pincode, serviceable, shippingAmount, errorReason, source, etaDays }) {
  try {
    track('delivery_check', {
      pincode: String(pincode),
      serviceable,
      shipping_amount: shippingAmount || null,
      error_reason: errorReason || null,
      // Where the pincode was entered: 'pdp' | 'cart' | 'checkout'. Older events have no source.
      source: source || null,
      // Courier's own estimate in days (Shipmozo `estimated_delivery`), before our display buffer.
      eta_days: Number.isFinite(etaDays) ? etaDays : null,
    });
  } catch (error) {
    console.warn('[Analytics] trackDeliveryCheck:', error);
  }
}

/* ---------------------------------------------------------------------------
 * Checkout funnel diagnostics (added Dec 2026).
 * All DB-only: no standard GA4/Meta event exists for these. They answer WHERE
 * checkout leaks: validation errors, address/pincode problems, order creation
 * failures, payment modal opened-but-never-paid, and the post-payment wait.
 * Free text is truncated to 100 chars and never carries name/email/phone.
 * ------------------------------------------------------------------------ */

const clip = (v, n = 100) => (v == null ? null : String(v).slice(0, n));

/** City/state resolved from a pincode in the address form (India Post lookup). Gives non-buyers a real region. */
export function trackPincodeLookup({ pincode, city, state, status = 'success', source = 'address_form' }) {
  try {
    track('pincode_lookup', { pincode: String(pincode), city: clip(city), state: clip(state), status, source });
  } catch (error) {
    console.warn('[Analytics] trackPincodeLookup:', error);
  }
}

/** Address saved (or passed back for a guest) from the address modal. */
export function trackAddressSaved({ pincode, city, state, addressType, isGuest }) {
  try {
    track('address_saved', { pincode: String(pincode), city: clip(city), state: clip(state), address_type: addressType || null, is_guest: !!isGuest });
  } catch (error) {
    console.warn('[Analytics] trackAddressSaved:', error);
  }
}

export function trackAddressSaveFailed({ pincode, errorType, isGuest }) {
  try {
    track('address_save_failed', { pincode: pincode ? String(pincode) : null, error_type: clip(errorType), is_guest: !!isGuest });
  } catch (error) {
    console.warn('[Analytics] trackAddressSaveFailed:', error);
  }
}

/** A checkout step could not advance (validation). fieldName shows which field kills the step. */
export function trackCheckoutStepError({ step, stepLabel, errorType, fieldName, isGuest }) {
  try {
    track('checkout_step_error', { step, step_label: stepLabel, error_type: clip(errorType), field_name: fieldName || null, is_guest: !!isGuest });
  } catch (error) {
    console.warn('[Analytics] trackCheckoutStepError:', error);
  }
}

/** The Razorpay window actually opened. Denominator for "opened but never paid" (PAYMENT_TIMEOUT orders). */
export function trackPaymentModalOpened({ orderId, value, paymentMethod }) {
  try {
    track('payment_modal_opened', { order_id: orderId || null, value, payment_method: paymentMethod || null });
  } catch (error) {
    console.warn('[Analytics] trackPaymentModalOpened:', error);
  }
}

/** Order creation / payment initialisation was rejected before the Razorpay window could open. */
export function trackOrderCreationFailed({ errorType, paymentMethod, value, isGuest }) {
  try {
    track('order_creation_failed', { error_type: clip(errorType), payment_method: paymentMethod || null, value, is_guest: !!isGuest });
  } catch (error) {
    console.warn('[Analytics] trackOrderCreationFailed:', error);
  }
}

/** Order-confirmed survey answered. Carries the age GROUP only, never the birthday. */
export function trackPostPurchaseSurvey({ orderId, source, hasBirthday, ageGroup }) {
  try {
    track('post_purchase_survey', { order_id: orderId || null, source: source || null, has_birthday: !!hasBirthday, age_group: ageGroup || null });
  } catch (error) {
    console.warn('[Analytics] trackPostPurchaseSurvey:', error);
  }
}

export function trackPostPurchaseSurveySkipped({ orderId }) {
  try {
    track('post_purchase_survey_skipped', { order_id: orderId || null });
  } catch (error) {
    console.warn('[Analytics] trackPostPurchaseSurveySkipped:', error);
  }
}

/** Log-only: the amount the server asked Razorpay to charge differs by more than Rs 1 from what checkout showed. Nothing is shown to the shopper. */
export function trackChargeMismatch({ orderId, path, shown, charged, diff }) {
  try {
    track('charge_mismatch', { order_id: orderId || null, path, shown, charged, diff });
  } catch (error) {
    console.warn('[Analytics] trackChargeMismatch:', error);
  }
}

/** Customer pressed pay again after a failure. */
export function trackPaymentRetry({ previousError, paymentMethod }) {
  try {
    track('payment_retry', { previous_error: clip(previousError), payment_method: paymentMethod || null });
  } catch (error) {
    console.warn('[Analytics] trackPaymentRetry:', error);
  }
}

/** Post-payment status polling on /payment-processing. status: started | verified | failed | cancelled | timeout. */
export function trackPaymentVerification({ orderId, status, attempts }) {
  try {
    track('payment_verification', { order_id: orderId || null, status, verification_attempts: attempts ?? null });
  } catch (error) {
    console.warn('[Analytics] trackPaymentVerification:', error);
  }
}

/** The shipping-rate call failed in checkout (courier API down or pincode not serviceable). */
export function trackShippingCalcFailed({ pincode, errorReason }) {
  try {
    track('shipping_calc_failed', { pincode: pincode ? String(pincode) : null, error_reason: clip(errorReason) });
  } catch (error) {
    console.warn('[Analytics] trackShippingCalcFailed:', error);
  }
}

/** Crash / chunk-load / fatal fetch error. Scrubbed + truncated; never include PII. */
export function trackException({ description, errorType, fatal = false }) {
  try {
    track('exception', { description: (description || '').slice(0, 100), error_type: errorType, fatal });
  } catch (error) {
    console.warn('[Analytics] trackException:', error);
  }
}
