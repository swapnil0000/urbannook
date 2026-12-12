/**
 * Events must stay small (Atlas free tier counts data + index size): ad click ids / utm_* are not repeated in
 * every event's url, events carry no updatedAt / __v, and only the compound indexes exist (no single-field
 * eventName / userId / anonymousId / sessionId). Everything else about an event is unchanged.
 */
import Event from "../../modules/analytics/event.model.js";
import { storeEvents, storeAuthoritativeEvent } from "../../modules/analytics/event.service.js";
import { stripTrackingParams, isBotUserAgent, slimListProperties } from "../../deprecated/controllers/event.controller.js";

describe("stripTrackingParams", () => {
  test("drops click ids and utm_*, keeps path, other params and hash", () => {
    expect(stripTrackingParams("https://urbannook.in/products/katana?utm_source=ig&utm_medium=paid&fbclid=IwZXh0bgNhZW0&variant=zoro#reviews"))
      .toBe("https://urbannook.in/products/katana?variant=zoro#reviews");
    expect(stripTrackingParams("https://urbannook.in/?gclid=abc&gbraid=x&srsltid=y")).toBe("https://urbannook.in/");
    expect(stripTrackingParams("https://urbannook.in/search?q=lamp")).toBe("https://urbannook.in/search?q=lamp");
  });
  test("leaves urls without tracking params, empty values and bad urls exactly as they were", () => {
    expect(stripTrackingParams("https://urbannook.in/a?b=c%20d")).toBe("https://urbannook.in/a?b=c%20d");
    expect(stripTrackingParams(null)).toBe(null);
    expect(stripTrackingParams("not a url?fbclid=1")).toBe("not a url?fbclid=1");
  });
});

describe("stored event shape", () => {
  beforeAll(async () => { await Event.syncIndexes(); });

  test("browser events keep createdAt, have no updatedAt / __v", async () => {
    await storeEvents([{ eventName: "page_view", anonymousId: "anon_1", properties: { page_path: "/" }, attribution: { channel: "direct" } }]);
    const row = await Event.findOne({ anonymousId: "anon_1" }).lean();
    expect(row.createdAt).toBeInstanceOf(Date);
    expect(row).not.toHaveProperty("updatedAt");
    expect(row).not.toHaveProperty("__v");
  });

  test("server purchase upsert still sets createdAt once", async () => {
    await storeAuthoritativeEvent({ dedupeKey: "purchase:o1", eventName: "purchase", anonymousId: "anon_2", properties: { value: 1 } });
    const first = await Event.findOne({ dedupeKey: "purchase:o1" }).lean();
    expect(first.createdAt).toBeInstanceOf(Date);
    await storeAuthoritativeEvent({ dedupeKey: "purchase:o1", eventName: "purchase", anonymousId: "anon_2", properties: { value: 2 } });
    const again = await Event.findOne({ dedupeKey: "purchase:o1" }).lean();
    expect(again.createdAt).toEqual(first.createdAt);
    expect(again.properties.value).toBe(2);
    expect(await Event.countDocuments({ dedupeKey: "purchase:o1" })).toBe(1);
  });

  test("only the compound indexes exist (each still leads with the old single field)", async () => {
    const names = (await Event.collection.indexes()).map((i) => i.name).sort();
    expect(names).toEqual([
      "_id_",
      "anonymousId_1_createdAt_-1",
      "attribution.channel_1_createdAt_-1",
      "dedupeKey_1",
      "eventName_1_createdAt_-1",
      "sessionId_1_createdAt_1",
      "userId_1_createdAt_-1",
    ]);
  });
});

describe("crawlers and list events", () => {
  test("crawler user agents are recognised, shoppers (incl. Instagram in-app) are not", () => {
    const bots = [
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/157.0 Safari/537.36",
      "meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21G93 Instagram 350.0.0.0.0 (iPhone14,5; iOS 17_6_1) (compatible; meta-externalads/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))",
      "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/146.0 Safari/537.36",
      "AdsBot-Google (+http://www.google.com/adsbot.html)",
      "", null,
    ];
    const people = [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21G93 Instagram 350.0.0.0.0 (iPhone14,5; iOS 17_6_1; en_US; en; scale=3.00; 1170x2532)",
      "Mozilla/5.0 (Linux; Android 14; SM-A146B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (Linux; Android 13; RMX3630 Build/TP1A.220905.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.48.82;]",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    ];
    for (const ua of bots) expect([ua, isBotUserAgent(ua)]).toEqual([ua, true]);
    for (const ua of people) expect([ua, isBotUserAgent(ua)]).toEqual([ua, false]);
  });

  test("view_item_list keeps only the list and item ids", () => {
    const items = Array.from({ length: 80 }, (_, i) => ({ item_id: `SKU${i}`, item_name: "Anime LED Katana Collection", item_variant: "Zoro", price: 3199, index: i, item_list_id: "x" }));
    const out = slimListProperties({ item_list_id: "category_anime", item_list_name: "Category: Anime", items, extra: "dropped" });
    expect(out).toEqual({ item_list_id: "category_anime", item_list_name: "Category: Anime", item_count: 80, items: items.slice(0, 60).map((it) => ({ item_id: it.item_id })) });
    expect(slimListProperties({ foo: 1 })).toEqual({ foo: 1 });
    // Blog product blocks say where they sat on the page.
    expect(slimListProperties({ item_list_id: "blog_x", placement: "endcard", items: [{ item_id: "A", price: 1 }] }))
      .toEqual({ item_list_id: "blog_x", placement: "endcard", item_count: 1, items: [{ item_id: "A" }] });
  });
});
