/**
 * order.attribution comes from the browser at checkout, so it is user input:
 * only known keys and short strings may reach the order document.
 */
import { sanitizeOrderAttribution } from "../../modules/order/orderAttribution.util.js";

describe("sanitizeOrderAttribution", () => {
  it("keeps the Meta ad ids and placement, drops unknown keys", () => {
    const out = sanitizeOrderAttribution({ firstTouch: { channel: "meta_ads", utm_content: "ad-name", campaign_id: "1", adset_id: "2", ad_id: "3", placement: "Instagram_Reels", evil: "x" }, touches: [] });
    expect(out.firstTouch).toEqual({ channel: "meta_ads", utm_content: "ad-name", campaign_id: "1", adset_id: "2", ad_id: "3", placement: "Instagram_Reels" });
  });

  test("keeps first touch, last touch and the visit list", () => {
    const out = sanitizeOrderAttribution({
      firstTouch: { channel: "meta_ads", utm_campaign: "katana_dec", fbclid: "IwAR1", landing_page: "/product/p1", landed_at: "2026-12-01T10:00:00Z" },
      lastTouch: { channel: "google_organic", referrer: "google.com", landing_page: "/", at: "2026-12-03T09:00:00Z" },
      touches: [
        { channel: "meta_ads", at: "2026-12-01T10:00:00Z", landing_page: "/product/p1" },
        { channel: "google_organic", at: "2026-12-03T09:00:00Z", referrer: "google.com" },
      ],
    });
    expect(out.firstTouch).toEqual({ channel: "meta_ads", utm_campaign: "katana_dec", fbclid: "IwAR1", landing_page: "/product/p1", landed_at: "2026-12-01T10:00:00Z" });
    expect(out.lastTouch.channel).toBe("google_organic");
    expect(out.touches.map((t) => t.channel)).toEqual(["meta_ads", "google_organic"]);
    expect(out.capturedAt).toBeInstanceOf(Date);
  });

  test("drops unknown keys, nested objects and operators; trims long strings", () => {
    const out = sanitizeOrderAttribution({
      firstTouch: { channel: "direct", $where: "1", evil: { $gt: "" }, landing_page: "x".repeat(5000), utm_source: { nested: true } },
      touches: [],
    });
    expect(Object.keys(out.firstTouch).sort()).toEqual(["channel", "landing_page"]);
    expect(out.firstTouch.landing_page).toHaveLength(200);
  });

  test("keeps at most 15 visits and skips entries without a channel", () => {
    const touches = Array.from({ length: 40 }, (_, i) => ({ channel: i % 5 ? "direct" : "", at: String(i) }));
    const out = sanitizeOrderAttribution({ touches });
    expect(out.touches.length).toBeLessThanOrEqual(15);
    expect(out.touches.every((t) => t.channel === "direct")).toBe(true);
  });

  test("nothing usable → undefined (the field stays absent on the order)", () => {
    expect(sanitizeOrderAttribution(undefined)).toBeUndefined();
    expect(sanitizeOrderAttribution("meta")).toBeUndefined();
    expect(sanitizeOrderAttribution([])).toBeUndefined();
    expect(sanitizeOrderAttribution({ firstTouch: {}, touches: [{}] })).toBeUndefined();
  });
});
