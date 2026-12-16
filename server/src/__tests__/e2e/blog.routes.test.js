import express from "express";
import request from "supertest";
import BlogPost from "../../modules/content/blogPost.model.js";
import Product from "../../modules/catalog/product.model.js";
import blogRouter from "../../deprecated/routes/blog.route.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { apiCache } from "../../shared/cache/cache.manager.module.js";

const app = express();
app.use("/api/v1", blogRouter);
app.use(errorHandler);

beforeEach(async () => {
  apiCache.clear();
  await BlogPost.collection.insertMany([
    { slug: "zoro-swords", title: "Zoro's swords", status: "published", publishedAt: new Date("2026-10-01"), productIds: ["p1", "p2"],
      contentHtml: '<h2>Wado</h2><p onclick="x">Kuina<script>alert(1)</script></p><img src="http://x/a.webp">', updatedBy: "admin@x" },
    { slug: "older", title: "Older", status: "published", publishedAt: new Date("2026-09-01"), productIds: ["p2"], contentHtml: "<p>x</p>" },
    { slug: "draft-post", title: "Draft", status: "draft", productIds: ["p1"], contentHtml: "<p>secret</p>" },
  ]);
  await Product.collection.insertMany([
    { productId: "p1", uiProductId: "UN-P1", productName: "Wooden Katana", isPublished: true, variantDetails: [] },
    { productId: "p2", uiProductId: "UN-P2", productName: "LED Katana", isPublished: true, variantDetails: [] },
  ]);
});
afterEach(async () => { await BlogPost.deleteMany({}); await Product.deleteMany({}); });

describe("GET /api/v1/blog", () => {
  it("lists only published posts, newest first, without bodies", async () => {
    const res = await request(app).get("/api/v1/blog").expect(200);
    expect(res.body.data.map((p) => p.slug)).toEqual(["zoro-swords", "older"]);
    expect(res.body.data[0].contentHtml).toBeUndefined();
  });

  it("tags each post with its franchise and filters by series", async () => {
    await BlogPost.collection.insertMany([
      { slug: "tanjiro", title: "Tanjiro's sword", status: "published", publishedAt: new Date("2026-08-01"), contentHtml: "<p>x</p>" },
      { slug: "gifts", title: "Best gifts for anime fans", tags: ["gift guide", "demon slayer", "one piece"], status: "published", publishedAt: new Date("2026-07-01"), contentHtml: "<p>x</p>" },
      { slug: "giyu", title: "The Water Hashira", tags: ["demon slayer", "katana"], status: "published", publishedAt: new Date("2026-06-01"), contentHtml: "<p>x</p>" },
    ]);
    const all = await request(app).get("/api/v1/blog").expect(200);
    const bySlug = Object.fromEntries(all.body.data.map((p) => [p.slug, p.series]));
    expect(bySlug["zoro-swords"]).toEqual({ slug: "one-piece", name: "One Piece", kind: "anime" });
    expect(bySlug.older).toBeNull();
    expect(bySlug.gifts).toBeNull(); // tags name two franchises: a general post
    expect(bySlug.giyu.slug).toBe("demon-slayer"); // no name in the title, one franchise in the tags
    const ds = await request(app).get("/api/v1/blog?series=demon-slayer").expect(200);
    expect(ds.body.data.map((p) => p.slug)).toEqual(["tanjiro", "giyu"]);
    const decor = await request(app).get("/api/v1/blog?series=decor").expect(200);
    expect(decor.body.data).toEqual([]); // a page that is no franchise gets no posts
  });

  it("filters by linked product", async () => {
    const res = await request(app).get("/api/v1/blog").query({ product: "p1" }).expect(200);
    expect(res.body.data.map((p) => p.slug)).toEqual(["zoro-swords"]);
  });

  it("picks the post for a variant SKU, else the product's general posts", async () => {
    await BlogPost.collection.insertMany([
      { slug: "tanjiro", title: "Tanjiro", status: "published", publishedAt: new Date("2026-10-05"), productIds: ["p1"], skus: ["TANS"], contentHtml: "<p>x</p>" },
      { slug: "rengoku", title: "Rengoku", status: "published", publishedAt: new Date("2026-10-06"), productIds: ["p1"], skus: ["RENS"], contentHtml: "<p>x</p>" },
    ]);
    const slugs = async (q) => (await request(app).get("/api/v1/blog").query(q).expect(200)).body.data.map((p) => p.slug);
    expect(await slugs({ product: "p1", sku: "tans", limit: 1 })).toEqual(["tanjiro"]);
    expect(await slugs({ product: "p1", sku: "ZENS", limit: 1 })).toEqual(["zoro-swords"]); // no post for Zenitsu → general
    expect(await slugs({ product: "p1" })).toEqual(["zoro-swords"]); // character posts never on the base page
  });
});

describe("GET /api/v1/blog/:slug", () => {
  it("returns a sanitised post with its products in the post's order", async () => {
    const res = await request(app).get("/api/v1/blog/zoro-swords").expect(200);
    const html = res.body.data.contentHtml;
    expect(html).toContain("<h2>Wado</h2>");
    expect(html).not.toMatch(/script|onclick|http:\/\//);
    expect(res.body.data.products.map((p) => p.productId)).toEqual(["p1", "p2"]);
    expect(res.body.data.updatedBy).toBeUndefined();
  });

  it("404s for drafts and unknown slugs", async () => {
    await request(app).get("/api/v1/blog/draft-post").expect(404);
    await request(app).get("/api/v1/blog/nope").expect(404);
  });

  it("hides scheduled posts (publishedAt in the future) until their time", async () => {
    await BlogPost.collection.insertOne({ slug: "scheduled", title: "Comic Con dates", status: "published",
      publishedAt: new Date(Date.now() + 3 * 864e5), contentHtml: "<p>soon</p>" });
    apiCache.clear();
    const list = await request(app).get("/api/v1/blog").expect(200);
    expect(list.body.data.map((p) => p.slug)).not.toContain("scheduled");
    await request(app).get("/api/v1/blog/scheduled").expect(404);
    await BlogPost.collection.updateOne({ slug: "scheduled" }, { $set: { publishedAt: new Date(Date.now() - 60_000) } });
    apiCache.clear();
    const after = await request(app).get("/api/v1/blog").expect(200);
    expect(after.body.data.map((p) => p.slug)).toContain("scheduled");
    await request(app).get("/api/v1/blog/scheduled").expect(200);
  });
});
