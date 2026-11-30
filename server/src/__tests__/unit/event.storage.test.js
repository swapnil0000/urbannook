/**
 * Events must stay small (Atlas free tier counts data + index size): ad click ids / utm_* are not repeated in
 * every event's url, events carry no updatedAt / __v, and only the compound indexes exist (no single-field
 * eventName / userId / anonymousId / sessionId). Everything else about an event is unchanged.
 */
import Event from "../../model/event.model.js";
import { storeEvents, storeAuthoritativeEvent } from "../../services/event.service.js";
import { stripTrackingParams } from "../../controller/event.controller.js";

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
