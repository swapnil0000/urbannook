import express from "express";
import request from "supertest";
import v2Router from "../../routes/v2.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { PUBLIC_CACHE } from "../../shared/middleware/publicCache.middleware.js";

const app = express();
app.use("/api/v2", v2Router);
app.use(errorHandler);

describe("v2 browser caching", () => {
  it("public catalog reads are cacheable", async () => {
    const res = await request(app).get("/api/v2/products").expect(200);
    expect(res.headers["cache-control"]).toBe(PUBLIC_CACHE);
  });

  it("errors are never cached", async () => {
    const res = await request(app).get("/api/v2/products/no-such-product").expect(404);
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("offers and signed-in data are not publicly cached", async () => {
    for (const path of ["/api/v2/home/offers", "/api/v2/coupons/offers", "/api/v2/me/cart"]) {
      const res = await request(app).get(path);
      expect(res.headers["cache-control"] || "").not.toContain("public");
    }
  });
});
