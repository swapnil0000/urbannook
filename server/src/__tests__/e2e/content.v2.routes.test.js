import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";
import Product from "../../modules/catalog/product.model.js";
import HeroBanner from "../../modules/content/heroBanner.model.js";
import Testimonial from "../../modules/catalog/testimonial.model.js";
import v2Router from "../../routes/v2.js";
import heroBannerRouter from "../../deprecated/routes/heroBanner.route.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { apiCache } from "../../shared/cache/cache.manager.module.js";

const app = express();
app.use("/api/v1", heroBannerRouter);
app.use("/api/v2", v2Router);
app.use(errorHandler);

const variant = (sku) => ({
  variantName: sku, sku, variantPrice: 999, variantImage: [`${sku}-1.webp`, `${sku}-2.webp`], variantDes: "long", specifications: [],
});

beforeEach(async () => {
  apiCache.clear();
  await Product.collection.insertMany([
    { productId: "lamp", uiProductId: "u1", productName: "Lamp", productDes: "long description", productCategory: "Lamp",
      isPublished: true, tags: ["featured"], variantDetails: [variant("A"), variant("B")] },
    { productId: "kat", uiProductId: "u2", productName: "Katana", productDes: "long description", productCategory: "Anime",
      isPublished: true, variantDetails: [variant("K")] },
  ]);
  await HeroBanner.collection.insertOne({
    key: "home", autoplay: { enabled: true, seconds: 4 },
    slides: [{ desktopImage: "d.webp", alt: "Sale", enabled: true }, { desktopImage: "x.webp", alt: "Off", enabled: false }],
  });
  await Testimonial.collection.insertMany([
    { userName: "A", content: "Great", rating: 5, isApproved: true, createdAt: new Date() },
    { userName: "B", content: "Hidden", rating: 1, isApproved: false, createdAt: new Date() },
  ]);
});

afterEach(() => jest.restoreAllMocks());

describe("GET /api/v2/home", () => {
  it("returns every homepage part as ApiRes, products as cards", async () => {
    const res = await request(app).get("/api/v2/home").expect(200);
    expect(res.body.success).toBe(true);
    const d = res.body.data;
    expect(Object.keys(d).sort()).toEqual(["comboOffers", "featured", "freeShipping", "hero", "products", "stats", "testimonials"]);
    expect(d.featured.map((p) => p.productId)).toEqual(["lamp"]);
    expect(d.products.items).toHaveLength(2);
    expect(d.products.items[0].productDes).toBeUndefined();
    expect(d.products.pagination).toEqual({ page: 1, limit: 24, count: 2, total: 2, totalPages: 1 });
    expect(d.hero.slides.map((s) => s.alt)).toEqual(["Sale"]);
    expect(d.hero.autoplay).toEqual({ enabled: true, seconds: 4 });
    expect(d.testimonials.map((t) => t.userName)).toEqual(["A"]);
    expect(d.comboOffers).toEqual([]);
    expect(d.freeShipping).toEqual({ isActive: false, thresholdAmount: 0, codFee: 49, standardDelivery: { below: 99, atOrAbove: 149, threshold: 1000 } });
  });

  it("hero part matches the v1 /hero-banner/active data", async () => {
    const v1 = await request(app).get("/api/v1/hero-banner/active").expect(200);
    const v2 = await request(app).get("/api/v2/home").expect(200);
    expect(v2.body.data.hero).toEqual(v1.body.data);
  });

  it("hero is not server-cached: a change shows on the next request", async () => {
    await request(app).get("/api/v2/home").expect(200);
    await HeroBanner.collection.updateOne({ key: "home" }, { $set: { "slides.0.alt": "New" } });
    const res = await request(app).get("/api/v2/home").expect(200);
    expect(res.body.data.hero.slides[0].alt).toBe("New");
  });

  it("a failing non-critical part becomes null and the request still succeeds", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(HeroBanner, "findOne").mockImplementation(() => { throw new Error("boom"); });
    const res = await request(app).get("/api/v2/home").expect(200);
    expect(res.body.data.hero).toBeNull();
    expect(res.body.data.products.items).toHaveLength(2);
  });
});
