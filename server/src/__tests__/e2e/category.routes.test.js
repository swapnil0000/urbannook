import express from "express";
import request from "supertest";
import Product from "../../modules/catalog/product.model.js";
import Category from "../../modules/catalog/category.model.js";
import categoryRouter from "../../deprecated/routes/category.route.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { apiCache } from "../../shared/cache/cache.manager.module.js";

const app = express();
app.use("/api/v1", categoryRouter);
app.use(errorHandler);

const variant = (sku, extra = {}) => ({ variantName: sku, sku, variantPrice: 999, variantImage: ["x.webp"], ...extra });

beforeEach(async () => {
  apiCache.clear();
  await Product.collection.insertMany([
    { uiProductId: "ui-lamp", productId: "lamp", productName: "Brake Caliper Lamp", productDes: "d", productCategory: "Lamp", isPublished: true,
      variantDetails: [variant("BMW"), variant("FER"), variant("LAM"), variant("POR")] },
    { uiProductId: "ui-kat", productId: "kat", productName: "Wooden Katana", productDes: "d", productCategory: "Anime", categoryId: "CAT-001", isPublished: true,
      variantDetails: [variant("ZORO"), variant("OLD", { isActive: false })] },
    { uiProductId: "ui-draft", productId: "draft", productName: "Draft", productDes: "d", productCategory: "Anime", isPublished: false, variantDetails: [variant("D")] },
    { uiProductId: "ui-wrap", productId: "wrap", productName: "Gift Wrap", productDes: "d", productCategory: "Addon", isPublished: true, isAddon: true, variantDetails: [variant("W")] },
  ]);
  await Category.collection.insertOne({
    name: "Anime", slug: "anime", categoryId: "CAT-001", displayOrder: 1, isActive: true, image: "anime.webp",
  });
});

afterEach(async () => {
  await Product.deleteMany({});
  await Category.deleteMany({});
});

describe("GET /api/v1/categories", () => {
  it("lists categories of published, non-addon products with the admin Category joined", async () => {
    const res = await request(app).get("/api/v1/categories").expect(200);
    const bySlug = Object.fromEntries(res.body.data.filter((c) => c.kind === "category").map((c) => [c.slug, c]));
    expect(Object.keys(bySlug).sort()).toEqual(["anime", "lamp"]);
    expect(bySlug.lamp).toMatchObject({ name: "Lamp", itemCount: 4, indexable: true });
    expect(bySlug.anime).toMatchObject({ itemCount: 1, indexable: false });
    expect(bySlug.anime.image).toBe("anime.webp");
    expect(bySlug.anime.productIds).toBeUndefined();
  });
});

describe("collection pages (series / anime katana)", () => {
  beforeEach(async () => {
    await Product.collection.insertMany([
      { uiProductId: "ui-wood", productId: "wood", productName: "Anime Wooden Katana", productDes: "d", productCategory: "Anime", productSubCategory: "katana", isPublished: true,
        variantDetails: [variant("TAN", { variantName: "Tanjiro Wooden Katana", series: "Demon Slayer" }), variant("ZEN", { variantName: "Zenitsu Wooden Katana", series: "Demon Slayer" }),
          variant("ENM", { variantName: "Zoro Enma Wooden Katana", series: "One Piece" }), variant("VER", { variantName: "Vergil Yamato Wooden Katana", series: "Video Game Swords" })] },
      { uiProductId: "ui-led", productId: "led", productName: "Anime LED Katana", productDes: "d", productCategory: "Anime", productSubCategory: "LedKatana", isPublished: true,
        variantDetails: [variant("LTAN", { variantName: "Tanjiro LED Katana", series: "Demon Slayer" }), variant("LGIY", { variantName: "Giyu Tomioka LED Katana", series: "Demon Slayer", isActive: false })] },
      { uiProductId: "ui-stand", productId: "stand", productName: "Katana Display Stand", productDes: "d", productCategory: "Anime", productSubCategory: "katana", isPublished: true,
        variantDetails: [variant("STD", { variantName: "Single Katana Sword Display Stand" })] },
    ]);
  });

  it("lists franchise and katana collections next to the categories", async () => {
    const res = await request(app).get("/api/v1/categories").expect(200);
    const bySlug = Object.fromEntries(res.body.data.map((c) => [c.slug, c]));
    expect(bySlug["anime-katana"]).toMatchObject({ kind: "collection", itemCount: 5, indexable: true });
    expect(bySlug["demon-slayer"]).toMatchObject({ kind: "series", itemCount: 3, indexable: true });
    expect(bySlug["video-game-swords"]).toMatchObject({ kind: "game", itemCount: 1, indexable: false });
    expect(bySlug["demon-slayer"].variantSkus).toBeUndefined();
  });

  it("returns only the matching variants of each product", async () => {
    const res = await request(app).get("/api/v1/category/demon-slayer").expect(200);
    const skus = res.body.data.products.flatMap((p) => p.variantDetails.map((v) => v.sku)).sort();
    expect(skus).toEqual(["LTAN", "TAN", "ZEN"]); // no Zoro, no hidden Giyu, no stand
    const katanas = await request(app).get("/api/v1/category/anime-katana").expect(200);
    expect(katanas.body.data.products.map((p) => p.productId).sort()).toEqual(["led", "wood"]); // stand left out
  });
});

describe("GET /api/v1/category/:slug", () => {
  it("returns the category with its products", async () => {
    const res = await request(app).get("/api/v1/category/lamp").expect(200);
    expect(res.body.data.name).toBe("Lamp");
    expect(res.body.data.products.map((p) => p.productId)).toEqual(["lamp"]);
  });

  it("returns 404 for an unknown category", async () => {
    await request(app).get("/api/v1/category/nope").expect(404);
  });
});

describe("sub-category pages (admin Category.subcategories)", () => {
  beforeEach(async () => {
    await Product.collection.updateOne({ productId: "lamp" }, { $set: { productSubCategory: "Desk Lamps", categoryId: "CAT-008" } });
    await Category.collection.insertOne({
      name: "Lamp", slug: "lamp", categoryId: "CAT-008", displayOrder: 1, isActive: true, showSubcategories: true,
      subcategories: [
        { name: "Floor Lamps", slug: "floor_lamps", displayOrder: 2 },
        { name: "Desk Lamps", slug: "brake_caliper_lamp", displayOrder: 1, previousUrlSlugs: ["brake-caliper-lamp"] },
      ],
    });
  });

  it("lists only subs with products, URL slug from the name, old slugs kept for redirects", async () => {
    const res = await request(app).get("/api/v1/categories").expect(200);
    const lamp = res.body.data.find((c) => c.slug === "lamp");
    expect(lamp.subcategories).toEqual([
      expect.objectContaining({ slug: "desk-lamps", name: "Desk Lamps", itemCount: 4, indexable: true, previousSlugs: ["brake-caliper-lamp"] }),
    ]);
    expect(lamp.subcategories[0].productIds).toBeUndefined();
    const anime = res.body.data.find((c) => c.slug === "anime");
    expect(anime).toMatchObject({ subcategories: [] });
  });

  it("category details carry each sub's productIds", async () => {
    const res = await request(app).get("/api/v1/category/lamp").expect(200);
    expect(res.body.data.subcategories[0].productIds).toEqual(["lamp"]);
  });

  it("mid-rename (product still has the old text) it stays in the sub via the sub's stable admin slug", async () => {
    await Product.collection.updateOne({ productId: "lamp" }, { $set: { productSubCategory: "Brake Caliper Lamp" } });
    apiCache.clear();
    const res = await request(app).get("/api/v1/categories").expect(200);
    expect(res.body.data.find((c) => c.slug === "lamp").subcategories[0]).toMatchObject({ slug: "desk-lamps", itemCount: 4 });
  });

  it("stays off (no subs) until the admin turns on showSubcategories", async () => {
    await Category.collection.updateOne({ slug: "lamp" }, { $set: { showSubcategories: false } });
    const res = await request(app).get("/api/v1/categories").expect(200);
    expect(res.body.data.find((c) => c.slug === "lamp").subcategories).toEqual([]);
  });

  it("a product whose sub-category text matches no sub stays only on the parent page", async () => {
    await Product.collection.updateOne({ productId: "lamp" }, { $set: { productSubCategory: "Pendant" } });
    apiCache.clear();
    const res = await request(app).get("/api/v1/categories").expect(200);
    expect(res.body.data.find((c) => c.slug === "lamp")).toMatchObject({ itemCount: 4, subcategories: [] });
  });
});
