// API v2 public content reads (Phase 4a): blog posts, testimonials, Google
// reviews, stats, SEO pages, free shipping, offers, site campaigns.
// Each v2 route is checked for the v2 envelope, for matching the data of its
// deprecated v1 predecessor (whose shape is kept exactly), and v1 for the
// Deprecation + Link headers.
import express from "express";
import request from "supertest";
import BlogPost from "../../modules/content/blogPost.model.js";
import Product from "../../modules/catalog/product.model.js";
import Testimonial from "../../modules/catalog/testimonial.model.js";
import SeoPage from "../../modules/content/seoPage.model.js";
import SiteCampaign from "../../modules/content/siteCampaign.model.js";
import Order from "../../modules/order/order.model.js";
import v2Router from "../../routes/v2.js";
import blogRouter from "../../deprecated/routes/blog.route.js";
import seoRouter from "../../deprecated/routes/seo.route.js";
import statsRouter from "../../deprecated/routes/stats.route.js";
import freeShippingOfferRouter from "../../deprecated/routes/freeShippingOffer.route.js";
import offerRouter from "../../deprecated/routes/offer.route.js";
import siteCampaignRouter from "../../deprecated/routes/siteCampaign.route.js";
import testimonialRouter from "../../deprecated/routes/testimonial.route.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { apiCache } from "../../shared/cache/cache.manager.module.js";

const app = express();
app.use(express.json());
app.use("/api/v1", blogRouter, seoRouter, statsRouter, freeShippingOfferRouter, offerRouter, siteCampaignRouter, testimonialRouter);
app.use("/api/v2", v2Router);
app.use(errorHandler);

const DAY = 24 * 60 * 60 * 1000;
let campaignId;

beforeEach(async () => {
  apiCache.clear();
  await BlogPost.collection.insertMany([
    { slug: "zoro-swords", title: "Zoro's swords", status: "published", publishedAt: new Date("2026-10-01"), productIds: ["p1"],
      contentHtml: "<p>Wado<script>alert(1)</script></p>", updatedBy: "admin@x" },
    { slug: "older", title: "Older", status: "published", publishedAt: new Date("2026-09-01"), productIds: [], contentHtml: "<p>x</p>" },
    { slug: "draft-post", title: "Draft", status: "draft", contentHtml: "<p>secret</p>" },
  ]);
  await Product.collection.insertOne({ productId: "p1", uiProductId: "UN-P1", productName: "Katana", isPublished: true, variantDetails: [] });
  await Testimonial.collection.insertMany([
    { userName: "A", content: "Great", rating: 5, isApproved: true, createdAt: new Date() },
    { userName: "B", content: "Hidden", rating: 1, isApproved: false, createdAt: new Date() },
  ]);
  await SeoPage.collection.insertOne({ urlPath: "/category/anime", metaTitle: "Anime lamps", isActive: true });
  await Order.collection.insertMany([
    { orderId: "o1", status: "PAID", userEmail: "real@customer.in" },
    { orderId: "o2", status: "FAILED", userEmail: "real@customer.in" },
  ]);
  const now = Date.now();
  const c = await SiteCampaign.collection.insertOne({
    name: "Diwali", themeKey: "diwali", isActive: true, previewKey: "secret-key",
    startsAt: new Date(now - DAY), endsAt: new Date(now + DAY), messages: [{ text: "Lights on" }], sections: [],
  });
  campaignId = String(c.insertedId);
});

const v1v2 = async (v1Path, v2Path) => {
  const v1 = await request(app).get(v1Path);
  const v2 = await request(app).get(v2Path);
  return { v1, v2 };
};

const expectDeprecated = (res, successor) => {
  expect(res.headers.deprecation).toBe("true");
  expect(res.headers.link).toBe(`<${successor}>; rel="successor-version"`);
};

describe("GET /api/v2/blog-posts", () => {
  it("lists published posts in the v2 envelope as ApiRes; v1 keeps its shape and is deprecated", async () => {
    const { v1, v2 } = await v1v2("/api/v1/blog", "/api/v2/blog-posts");
    expect(v2.status).toBe(200);
    expect(v2.body.success).toBe(true);
    expect(v2.body.data.map((p) => p.slug)).toEqual(["zoro-swords", "older"]);
    expect(v2.body.data[0].contentHtml).toBeUndefined();
    expect(v1.status).toBe(200);
    expect(v1.body).toMatchObject({ statusCode: 200, message: "Blog posts", success: true });
    expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/blog-posts");
  });

  it("an unknown series gives an empty array", async () => {
    const res = await request(app).get("/api/v2/blog-posts?series=no-such").expect(200);
    expect(res.body.data).toEqual([]);
  });
});

describe("GET /api/v2/blog-posts/:slug", () => {
  it("returns one post, sanitised, same data as v1", async () => {
    const { v1, v2 } = await v1v2("/api/v1/blog/zoro-swords", "/api/v2/blog-posts/zoro-swords");
    expect(v2.status).toBe(200);
    expect(v2.body.data.slug).toBe("zoro-swords");
    expect(v2.body.data.contentHtml).not.toMatch(/script/);
    expect(v2.body.data.updatedBy).toBeUndefined();
    expect(v2.body.data.products.map((p) => p.productId)).toEqual(["p1"]);
    expect(v1.body).toMatchObject({ message: "Blog post", success: true });
    expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/blog-posts/{slug}");
  });

  it("404 in the v2 error envelope for a draft or missing post", async () => {
    const res = await request(app).get("/api/v2/blog-posts/draft-post").expect(404);
    expect(res.body).toEqual({ success: false, data: null, statusCode: 404, message: "Post doesn't exist" });
    await request(app).get("/api/v1/blog/draft-post").expect(404);
  });
});

describe("GET /api/v2/home/testimonials and /google-reviews", () => {
  it("testimonials: approved only, as an array; v1 keeps { testimonials }", async () => {
    const { v1, v2 } = await v1v2("/api/v1/testimonials", "/api/v2/home/testimonials");
    expect(v2.body).toMatchObject({ success: true });
    expect(v2.body.data.map((t) => t.userName)).toEqual(["A"]);
    expect(v1.body.data.testimonials).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/home/testimonials");
  });

  it("POST /api/v1/testimonials is not marked deprecated", async () => {
    const res = await request(app).post("/api/v1/testimonials").send({});
    expect(res.headers.deprecation).toBeUndefined();
  });

  it("google reviews: same data as v1", async () => {
    const { v1, v2 } = await v1v2("/api/v1/google-reviews", "/api/v2/home/google-reviews");
    expect(v2.status).toBe(200);
    expect(v2.body.success).toBe(true);
    expect(v2.body.data).toEqual(v1.body.data);
    expect(Array.isArray(v2.body.data.reviews)).toBe(true);
    expectDeprecated(v1, "/api/v2/home/google-reviews");
  });
});

describe("GET /api/v2/home/stats", () => {
  it("counts paid orders and approved reviews; v1 keeps { success, data }", async () => {
    const { v1, v2 } = await v1v2("/api/v1/stats/public", "/api/v2/home/stats");
    expect(v2.status).toBe(200);
    expect(v2.body.data).toMatchObject({ totalOrders: 1, totalReviews: 1, avgRating: 5 });
    expect(v1.body).toEqual({ success: true, data: v2.body.data });
    expectDeprecated(v1, "/api/v2/home/stats");
  });
});

describe("GET /api/v2/content/seo-pages", () => {
  it("returns the active entry for a path, or null", async () => {
    const { v1, v2 } = await v1v2("/api/v1/seo?path=/category/anime/", "/api/v2/content/seo-pages?path=/category/anime/");
    expect(v2.body.data).toMatchObject({ urlPath: "/category/anime", metaTitle: "Anime lamps" });
    expect(v1.body).toMatchObject({ message: "SEO Data", success: true });
    expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/content/seo-pages");
    const none = await request(app).get("/api/v2/content/seo-pages?path=/nothing").expect(200);
    expect(none.body).toMatchObject({ success: true, data: null });
  });
});

describe("GET /api/v2/free-shipping", () => {
  it("returns the config, same as v1", async () => {
    const { v1, v2 } = await v1v2("/api/v1/free-shipping-offer", "/api/v2/free-shipping");
    expect(v2.body).toMatchObject({ success: true, data: { isActive: false, thresholdAmount: 0 } });
    expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/free-shipping");
  });
});

describe("GET /api/v2/content/offers/:type", () => {
  it("returns gift_wrap defaults, same as v1; unknown type is 404", async () => {
    const { v1, v2 } = await v1v2("/api/v1/offers/gift_wrap", "/api/v2/content/offers/gift_wrap");
    expect(v2.body.success).toBe(true);
    expect(v2.body.data).toMatchObject({ isActive: false, price: 0 });
    expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/content/offers/{type}");
    const bad = await request(app).get("/api/v2/content/offers/nope").expect(404);
    expect(bad.body.statusCode).toBe(404);
    await request(app).get("/api/v1/offers/nope").expect(404);
  });
});

describe("GET /api/v2/content/site-campaigns", () => {
  it("active: the live campaign, no-store, same data as v1 (serverTime aside)", async () => {
    const { v1, v2 } = await v1v2("/api/v1/site-campaign/active", "/api/v2/content/site-campaigns/active");
    expect(v2.status).toBe(200);
    expect(v2.headers["cache-control"]).toBe("no-store");
    expect(v2.body.data.campaign).toMatchObject({ id: campaignId, themeKey: "diwali", preview: false });
    expect(v2.body.data.campaign.messages.map((m) => m.text)).toEqual(["Lights on"]);
    expect(typeof v2.body.data.serverTime).toBe("string");
    expect(v1.body.data.campaign).toEqual(v2.body.data.campaign);
    expect(v1.headers["cache-control"]).toBe("no-store");
    expectDeprecated(v1, "/api/v2/content/site-campaigns/active");
  });

  // A theme must only ever be sent its own decorations: a Diwali campaign can
  // never switch on a Christmas one (or the other way round), whatever the
  // document holds. The wording the admin typed rides along with it.
  it("each theme gets only its own switches, plus the admin's wording", async () => {
    const DIWALI = ["headerAccent", "countdown", "sectionAccents", "lights", "diyas", "torans", "rangoli", "sparkles", "fireworks"];
    const CHRISTMAS = ["headerAccent", "countdown", "sectionAccents", "snow", "baubles", "holly", "gifts"];
    const active = () => request(app).get("/api/v2/content/site-campaigns/active").expect(200);

    const diwali = (await active()).body.data.campaign;
    expect(Object.keys(diwali.elements).sort()).toEqual([...DIWALI].sort());
    expect(diwali.texts).toEqual({});

    await SiteCampaign.collection.updateMany({}, {
      $set: { themeKey: "christmas", texts: { saleTitle: "Winter Sale" }, elements: { snow: false, lights: true } },
    });
    const xmas = (await active()).body.data.campaign;
    expect(xmas.themeKey).toBe("christmas");
    expect(Object.keys(xmas.elements).sort()).toEqual([...CHRISTMAS].sort());
    expect(xmas.elements.snow).toBe(false);        // the admin switched this one off
    expect(xmas.elements.holly).toBe(true);        // not on the document yet = on
    expect(xmas.elements.lights).toBeUndefined();  // a Diwali part, never sent here
    expect(xmas.texts).toEqual({ saleTitle: "Winter Sale" });

    // A theme this build does not know gets no decorations at all.
    await SiteCampaign.collection.updateMany({}, { $set: { themeKey: "easter" } });
    expect(Object.keys((await active()).body.data.campaign.elements).sort())
      .toEqual(["countdown", "headerAccent", "sectionAccents"]);

    await SiteCampaign.collection.updateMany({}, { $set: { themeKey: "diwali" }, $unset: { texts: "", elements: "" } });
  });

  it("active: campaign null once it has ended", async () => {
    await SiteCampaign.collection.updateMany({}, { $set: { endsAt: new Date(Date.now() - 1000) } });
    const res = await request(app).get("/api/v2/content/site-campaigns/active").expect(200);
    expect(res.body.data.campaign).toBeNull();
  });

  it("preview: needs the right key; 404 otherwise", async () => {
    const ok = await request(app).get(`/api/v2/content/site-campaigns/${campaignId}/preview?key=secret-key`).expect(200);
    expect(ok.body.data.campaign.preview).toBe(true);
    expect(ok.headers["cache-control"]).toBe("no-store");
    const bad = await request(app).get(`/api/v2/content/site-campaigns/${campaignId}/preview?key=wrong-key0`).expect(404);
    expect(bad.body).toEqual({ success: false, data: null, statusCode: 404, message: "Not found" });
    await request(app).get(`/api/v2/content/site-campaigns/not-an-id/preview?key=x`).expect(404);
    const v1 = await request(app).get(`/api/v1/site-campaign/preview/${campaignId}?key=secret-key`).expect(200);
    expect(v1.body.data.campaign).toEqual(ok.body.data.campaign);
    expectDeprecated(v1, "/api/v2/content/site-campaigns/{id}/preview");
    await request(app).get(`/api/v1/site-campaign/preview/${campaignId}?key=nope`).expect(404);
  });
});
