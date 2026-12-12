import { storeEvents } from "../../modules/analytics/event.service.js";

/**
 * First-party event ingestion.
 *
 * Design rules:
 * - PUBLIC + fire-and-forget: respond 204 immediately, persist in the background.
 *   Analytics must NEVER block or break the user experience.
 * - Defensive: cap batch size, validate event names, clamp string lengths so a
 *   bad/abusive client can't bloat the collection.
 * - Identity (userId/anonymousId/sessionId) comes from the client payload (same
 *   trust model as Segment/Amplitude). IP + User-Agent are enriched server-side.
 */

const MAX_BATCH = 50;
const EVENT_NAME_RE = /^[a-zA-Z0-9_.\-]{1,64}$/;

const clamp = (val, len) =>
  val == null ? null : String(val).slice(0, len);

function getClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (xff) return String(xff).split(",")[0].trim();
  return req.ip || req.socket?.remoteAddress || null;
}

// Ad click ids and utm_* params. They are already captured once in `attribution` (first touch), so keeping them in
// every event's url only repeated ~200–400 characters per row on ad traffic. Nothing reads them from `url`; the
// browser still sends the full page to GA / Meta itself, so third-party tracking is untouched.
const TRACKING_PARAM_RE = /^(utm_[a-z_]+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|ttclid|twclid|igshid|srsltid|li_fat_id|_gl|_ga|_fbp|_fbc|mc_cid|mc_eid)$/i;

/** Remove tracking params from a url, keep everything else (path, other query params, hash). Bad urls pass through. */
export function stripTrackingParams(url) {
  if (!url || typeof url !== "string" || !url.includes("?")) return url;
  try {
    const u = new URL(url);
    let changed = false;
    for (const key of [...u.searchParams.keys()]) {
      if (TRACKING_PARAM_RE.test(key)) { u.searchParams.delete(key); changed = true; }
    }
    return changed ? u.toString() : url;
  } catch {
    return url;
  }
}

// Crawlers and test tools that run our JavaScript (Googlebot, Meta's ad checker "meta-externalads",
// Lighthouse, headless browsers, …). Their events are not shoppers: they inflated views and filled the
// database, so they are not stored at all. Measured 4 Dec 2026: ~3% of events. Real in-app browsers
// (Instagram, Facebook) are kept — Meta's checker is matched by its own "crawler" / "meta-external" tag.
const BOT_UA_RE = /\+https?:\/\/|bot\/|bot;|googlebot|bingbot|adsbot|storebot|applebot|yandex|baiduspider|duckduck|petalbot|ahrefs|semrush|gptbot|claudebot|perplexity|amazonbot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|meta-external|meta-webindexer|facebookexternalhit|bytespider|python|curl\/|wget|httpclient|node-fetch|axios\/|go-http|java\/|phantomjs|selenium|puppeteer|playwright|prerender|scrapy/i;

/** True for crawler / tool user agents (and an empty one: every real browser sends one). */
export function isBotUserAgent(ua) {
  if (!ua || typeof ua !== "string" || !ua.trim()) return true;
  return BOT_UA_RE.test(ua);
}

// view_item_list fires on every list a shopper scrolls past and carried the full GA4 item of every card
// (~3 KB per event, 56% of the events collection). Nothing in our DB reads more than which products were
// shown (admin funnels read items only from view_item / add_to_cart / purchase), so only item_id (the
// variant's sku, else the productId — client toItem) is kept, plus the list's placement (blog product blocks: strip / sidebar / endcard / shop).
// GA4 / Meta still get the full list.
const MAX_LIST_ITEMS = 60;
export function slimListProperties(props) {
  if (!props || !Array.isArray(props.items)) return props;
  const items = props.items.slice(0, MAX_LIST_ITEMS)
    .filter((it) => it && typeof it === "object" && it.item_id != null)
    .map((it) => ({ item_id: clamp(it.item_id, 64) }));
  return {
    ...(props.item_list_id != null ? { item_list_id: clamp(props.item_list_id, 100) } : {}),
    ...(props.item_list_name != null ? { item_list_name: clamp(props.item_list_name, 150) } : {}),
    ...(props.placement != null ? { placement: clamp(props.placement, 40) } : {}),
    item_count: props.items.length,
    items,
  };
}

function normalizeEvent(e, ctx) {
  if (!e || typeof e.eventName !== "string" || !EVENT_NAME_RE.test(e.eventName)) {
    return null;
  }
  const props = e.properties && typeof e.properties === "object" ? e.properties : {};
  return {
    eventName: e.eventName,
    userId: e.userId ? clamp(e.userId, 64) : null,
    anonymousId: e.anonymousId ? clamp(e.anonymousId, 64) : "unknown",
    sessionId: e.sessionId ? clamp(e.sessionId, 64) : null,
    properties: e.eventName === "view_item_list" ? slimListProperties(props) : props,
    url: clamp(stripTrackingParams(e.url), 500),
    path: clamp(e.path, 300),
    referrer: clamp(e.referrer, 500),
    attribution:
      e.attribution && typeof e.attribution === "object" ? e.attribution : {},
    ip: ctx.ip,
    userAgent: ctx.userAgent,
    eventTime: e.timestamp ? new Date(e.timestamp) : new Date(),
    // Only honoured for events the server also writes (purchase) — see
    // services/event.service.js. Clamped like every other client-supplied string.
    ...(e.dedupeKey ? { dedupeKey: clamp(e.dedupeKey, 128) } : {}),
  };
}

async function track(req, res) {
  try {
    const body = req.body || {};
    const raw = Array.isArray(body.events)
      ? body.events
      : body.eventName
      ? [body]
      : [];

    const ctx = {
      ip: getClientIp(req),
      userAgent: clamp(req.headers["user-agent"], 500),
    };

    // Crawlers: acknowledge, store nothing.
    if (isBotUserAgent(ctx.userAgent)) return res.status(204).end();

    const docs = raw
      .slice(0, MAX_BATCH)
      .map((e) => normalizeEvent(e, ctx))
      .filter(Boolean);

    // Acknowledge first — never make the client wait on a DB write.
    res.status(204).end();

    if (docs.length) {
      storeEvents(docs).catch((err) =>
        console.warn("[Events] store failed:", err.message)
      );
    }
  } catch (err) {
    if (!res.headersSent) res.status(204).end();
    console.warn("[Events] track error:", err.message);
  }
}

export default { track };
