import express from "express";
import request from "supertest";
import Product from "../../modules/catalog/product.model.js";
import catalogRouter from "../../deprecated/routes/catalog.route.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";

const app = express();
app.use("/api/v1", catalogRouter);
app.use(errorHandler);

afterEach(async () => { await Product.deleteMany({}); });

describe("GET /api/v1/catalog/google-feed.tsv", () => {
  it("adds color, material and size columns", async () => {
    await Product.collection.insertMany([
      { productId: "pen", uiProductId: "UN-PEN", productName: "Puffer Jacket Pen Stand", isPublished: true, productStatus: "in_stock",
        specifications: [{ key: "Base Material", value: "PLA/PLA+" }],
        variantDetails: [
          { sku: "PENLAV", variantName: "Lavender Suit Pen Stand", variantPrice: 299, variantImage: ["https://x/a.webp"], variantQuantity: 5, dimensions: { length: 12, breadth: 7.5, height: 11 } },
          { sku: "PENRBW", variantName: "Rainbow Suit Pen Stand", variantPrice: 299, variantImage: ["https://x/b.webp"], variantQuantity: 5 },
        ] },
      { productId: "kat", uiProductId: "UN-KAT", productName: "Anime Wooden Katana", isPublished: true, productStatus: "in_stock",
        specifications: [{ key: "Material", value: "Wood-Core Construction" }],
        variantDetails: [{ sku: "KATTAN", variantName: "Tanjiro Wooden Katana", variantSubTag: "104cm", variantPrice: 1499, variantImage: ["https://x/c.webp"], variantQuantity: 2 }] },
    ]);
    const res = await request(app).get("/api/v1/catalog/google-feed.tsv").expect(200);
    const [head, ...lines] = res.text.split("\n").map((l) => l.split("\t").map((c) => c.replace(/^"|"$/g, "")));
    const row = (id) => Object.fromEntries(head.map((h, i) => [h, lines.find((l) => l[0] === id)[i]]));
    expect(head.slice(-3)).toEqual(["color", "material", "size"]);
    expect(row("PENLAV")).toMatchObject({ color: "Lavender", material: "PLA/PLA+", size: "12 × 7.5 × 11 cm" });
    expect(row("PENRBW")).toMatchObject({ color: "Multicolor", size: "" });
    expect(row("KATTAN")).toMatchObject({ color: "", material: "Wood-Core Construction", size: "104 cm" });
  });

  it("leaves throwing weapons (kunai) out of the Google feed", async () => {
    await Product.collection.insertMany([
      { productId: "kun", uiProductId: "UN-KUN", productName: "Naruto Kunai Collection", isPublished: true, productStatus: "in_stock",
        variantDetails: [{ sku: "KUNNAR", variantName: "Naruto Kunai", variantPrice: 499, variantImage: ["https://x/k.webp"], variantQuantity: 2 }] },
    ]);
    const res = await request(app).get("/api/v1/catalog/google-feed.tsv").expect(200);
    expect(res.text).not.toMatch(/KUNNAR/);
  });

  it("removes car brand names (trademarks) from titles and descriptions", async () => {
    await Product.collection.insertMany([
      { productId: "cal", uiProductId: "UN-CAL", productName: "Brake Caliper Lamp", isPublished: true, productStatus: "in_stock",
        productDes: "A lamp for fans of BMW, Porsche & Ferrari. Made to order.",
        variantDetails: [
          { sku: "CALBMW", variantName: "BMW", variantPrice: 1999, variantImage: ["https://x/d.webp"], variantQuantity: 3 },
          { sku: "CALPOR", variantName: "Porsche Red Caliper Lamp", variantPrice: 1999, variantImage: ["https://x/e.webp"], variantQuantity: 3 },
        ] },
    ]);
    const res = await request(app).get("/api/v1/catalog/google-feed.tsv").expect(200);
    const [head, ...lines] = res.text.split("\n").map((l) => l.split("\t"));
    const row = (id) => Object.fromEntries(head.map((h, i) => [h, lines.find((l) => l[0] === id)[i]]));
    expect(row("CALBMW").title).toBe("Car Enthusiast Brake Caliper Lamp");
    expect(row("CALPOR").title).toBe("Car Enthusiast Red Caliper Lamp");
    expect(row("CALBMW").description).toBe("A lamp for fans of iconic cars. Made to order.");
    for (const id of ["CALBMW", "CALPOR"]) expect(row(id).title + row(id).description).not.toMatch(/BMW|Porsche|Ferrari/);
  });
});
