// API v2 signed-in customer resources (Phase 4b): /api/v2/me/... (profile,
// addresses, cart, coupons, wishlist) and the no-sign-in checkout helpers
// (/guest-cart, /coupons, /shipping/rates).
// Checks: every /me route needs a token (401), every write that needs CSRF
// rejects a missing token (403), v2 envelope, same data as the deprecated v1
// twin (whose shape is kept), Deprecation + Link headers on v1.
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import request from "supertest";
import User from "../../modules/user/user.model.js";
import Product from "../../modules/catalog/product.model.js";
import v2Router from "../../routes/v2.js";
import userRouter from "../../deprecated/routes/user.route.js";
import userCartRouter from "../../deprecated/routes/user.cart.route.js";
import userWishListRouter from "../../deprecated/routes/user.wishlist.route.js";
import userAddressRouter from "../../deprecated/routes/user.address.route.js";
import couponCodeRouter from "../../deprecated/routes/coupon.code.route.js";
import guestCartRouter from "../../deprecated/routes/guestCart.route.js";
import dynamicShippingRouter from "../../deprecated/routes/dynamic.shipping.route.js";
import { errorHandler } from "../../shared/middleware/errorHandler.middleware.js";

process.env.USER_ACCESS_TOKEN_SECRET = process.env.USER_ACCESS_TOKEN_SECRET || "test-user-secret";

const app = express();
app.use(express.json());
app.use(cookieParser());
// Same mount order as app.js: userRouter before the wishlist set B router.
app.use("/api/v1", userRouter, userWishListRouter, userAddressRouter, userCartRouter, couponCodeRouter, dynamicShippingRouter, guestCartRouter);
app.use("/api/v2", v2Router);
app.use(errorHandler);

const USER_ID = "0192f0aa-2222-7aaa-8bbb-bbbbbbbbbbbb";
const token = () => jwt.sign({ userId: USER_ID, email: "a@example.com" }, process.env.USER_ACCESS_TOKEN_SECRET);
const auth = (r) => r.set("Authorization", `Bearer ${token()}`);
const csrf = async () => (await auth(request(app).get("/api/v1/csrf-token"))).body.csrfToken;

const expectDeprecated = (res, successor) => {
  expect(res.headers.deprecation).toBe("true");
  expect(res.headers.link).toBe(`<${successor}>; rel="successor-version"`);
};

beforeEach(async () => {
  await User.collection.insertOne({ userId: USER_ID, name: "Aarav", email: "a@example.com", role: "USER" });
  await Product.collection.insertOne({ productId: "p1", uiProductId: "UN-P1", productName: "Katana", isPublished: true, variantDetails: [] });
});

const ME_ROUTES = [
  ["get", "/me/profile"], ["patch", "/me/profile"],
  ["get", "/me/addresses"], ["post", "/me/addresses"], ["post", "/me/addresses/search"],
  ["post", "/me/addresses/suggestions"], ["patch", "/me/addresses/a1"], ["delete", "/me/addresses/a1"],
  ["get", "/me/cart"], ["delete", "/me/cart"], ["post", "/me/cart/items"], ["patch", "/me/cart/items/p1"],
  ["delete", "/me/cart/items/p1"], ["post", "/me/cart/merge"], ["put", "/me/cart/gift-wrap"],
  ["post", "/me/cart/coupon"], ["post", "/me/coupons/reveal"],
  ["get", "/me/wishlist"], ["post", "/me/wishlist/items"], ["delete", "/me/wishlist/items/p1"],
];

const CSRF_ROUTES = [
  ["patch", "/me/profile"], ["delete", "/me/cart"], ["post", "/me/cart/items"], ["patch", "/me/cart/items/p1"],
  ["delete", "/me/cart/items/p1"], ["post", "/me/cart/merge"], ["put", "/me/cart/gift-wrap"],
  ["post", "/me/wishlist/items"], ["delete", "/me/wishlist/items/p1"],
];

describe("/api/v2/me auth and CSRF", () => {
  it.each(ME_ROUTES)("%s %s needs a token (401)", async (method, path) => {
    const res = await request(app)[method](`/api/v2${path}`).send({});
    expect(res.status).toBe(401);
  });

  it.each(CSRF_ROUTES)("%s %s needs a CSRF token (403)", async (method, path) => {
    const res = await auth(request(app)[method](`/api/v2${path}`)).send({ name: "Valid Name" });
    expect(res.status).toBe(403);
    expect(res.body.message).toBe("CSRF token missing");
  });

  it.each(["/me/profile", "/me/addresses", "/me/cart", "/me/wishlist"])("GET %s sends Cache-Control: no-store", async (path) => {
    const res = await auth(request(app).get(`/api/v2${path}`));
    expect(res.headers["cache-control"]).toMatch(/no-store/);
  });

  it("a wrong CSRF token is rejected too", async () => {
    await csrf();
    const res = await auth(request(app).post("/api/v2/me/wishlist/items")).set("x-csrf-token", "nope").send({ productId: "p1" });
    expect(res.status).toBe(403);
  });
});

describe("profile", () => {
  it("GET: v2 envelope, same data as v1 /user/profile (deprecated)", async () => {
    const v2 = await auth(request(app).get("/api/v2/me/profile")).expect(200);
    const v1 = await auth(request(app).get("/api/v1/user/profile")).expect(200);
    expect(v2.body.success).toBe(true);
    expect(v2.body.data.email).toBe("a@example.com");
    expect(v1.body).toMatchObject({ statusCode: 200, message: "User Details", success: true });
    // v1 nests the whole service result in data (kept as is); v2 unwraps it.
    expect(v1.body.data.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/me/profile");
  });

  it("PATCH: updates with CSRF; v1 keeps its message and shape", async () => {
    const t = await csrf();
    const v2 = await auth(request(app).patch("/api/v2/me/profile")).set("x-csrf-token", t).send({ name: "Aarav Shah" }).expect(200);
    expect(v2.body).toMatchObject({ success: true, data: expect.objectContaining({ name: "Aarav Shah", email: "a@example.com" }) });
    const v1 = await auth(request(app).patch("/api/v1/user/profile/update")).set("x-csrf-token", t).send({ name: "Aarav Shah" }).expect(200);
    expect(v1.body).toMatchObject({ message: "No changes done. Same values already saved.", data: null, success: true });
    expectDeprecated(v1, "/api/v2/me/profile");
    const v1b = await auth(request(app).patch("/api/v1/user/profile/update")).set("x-csrf-token", t).send({ name: "Aarav K" }).expect(200);
    expect(v1b.body).toMatchObject({ statusCode: 200, message: "Profile updated successfully", success: true });
    expect(v1b.body.data.name).toBe("Aarav K");
  });

  it("PATCH: no fields fails validation (400) like v1; shared middleware answers in the v1 error shape", async () => {
    const t = await csrf();
    const res = await auth(request(app).patch("/api/v2/me/profile")).set("x-csrf-token", t).send({}).expect(400);
    expect(res.body).toMatchObject({ statusCode: 400, message: "Validation failed", success: false });
  });
});

describe("wishlist", () => {
  it("add / list / remove in v2 with CSRF", async () => {
    const t = await csrf();
    const add = await auth(request(app).post("/api/v2/me/wishlist/items")).set("x-csrf-token", t).send({ productId: "p1" }).expect(200);
    expect(add.body).toMatchObject({ success: true, data: "Katana" });
    const list = await auth(request(app).get("/api/v2/me/wishlist")).expect(200);
    expect(list.body.data.map((p) => p.productId)).toEqual(["p1"]);
    const v1 = await auth(request(app).get("/api/v1/user/wishlist/get")).expect(200);
    expect(v1.body).toMatchObject({ statusCode: 200, message: "Wishlist fetched", success: true });
    expect(v1.body.data).toEqual(list.body.data);
    expectDeprecated(v1, "/api/v2/me/wishlist");
    await auth(request(app).delete("/api/v2/me/wishlist/items/p1")).set("x-csrf-token", t).expect(200);
    const after = await auth(request(app).get("/api/v2/me/wishlist")).expect(200);
    expect(after.body.data).toEqual([]);
  });

  it("unknown product: 404 in the v2 error envelope", async () => {
    const t = await csrf();
    const res = await auth(request(app).post("/api/v2/me/wishlist/items")).set("x-csrf-token", t).send({ productId: "nope" }).expect(404);
    expect(res.body.statusCode).toBe(404);
  });

  it("v1 set B add still works without CSRF (live website) and is deprecated", async () => {
    const res = await auth(request(app).post("/api/v1/user/wishlist/add")).send({ productId: "p1" }).expect(200);
    expect(res.body).toMatchObject({ statusCode: 200, message: "Added to wishlist: Katana", data: "Katana", success: true });
    expectDeprecated(res, "/api/v2/me/wishlist/items");
  });

  it("v1 set A is deprecated; the shared DELETE is served by set A (CSRF)", async () => {
    const get = await auth(request(app).get("/api/v1/user/wishlist")).expect(200);
    expectDeprecated(get, "/api/v2/me/wishlist");
    const del = await auth(request(app).delete("/api/v1/user/wishlist/p1"));
    expect(del.status).toBe(403);
    expectDeprecated(del, "/api/v2/me/wishlist/items/{productId}");
  });
});

describe("addresses", () => {
  it("GET: v2 array, same data as deprecated v1 /user/address/saved", async () => {
    const v2 = await auth(request(app).get("/api/v2/me/addresses")).expect(200);
    const v1 = await auth(request(app).get("/api/v1/user/address/saved"));
    expect(v2.body.success).toBe(true);
    expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/me/addresses");
  });
});

describe("cart", () => {
  it("GET: v2 envelope, same data as deprecated v1 /user/cart/get", async () => {
    const v2 = await auth(request(app).get("/api/v2/me/cart"));
    const v1 = await auth(request(app).get("/api/v1/user/cart/get"));
    expect(v2.status).toBe(v1.status);
    if (v1.status === 200) {
      expect(v2.body.success).toBe(true);
      expect(v1.body.data).toEqual(v2.body.data);
    }
    expectDeprecated(v1, "/api/v2/me/cart");
  });

  it("PATCH item: action must be add or sub", async () => {
    const t = await csrf();
    const res = await auth(request(app).patch("/api/v2/me/cart/items/p1")).set("x-csrf-token", t).send({ action: "remove" }).expect(400);
    expect(res.body.statusCode).toBe(400);
  });

  it("v1 cart writes are deprecated (order routes since Phase 4c, see payment.v2.routes.test.js)", async () => {
    const res = await auth(request(app).post("/api/v1/user/cart/add")).send({ productId: "p1" });
    expect(res.status).toBe(403); // CSRF still required on v1
    expectDeprecated(res, "/api/v2/me/cart/items");
  });
});

describe("checkout helpers without sign-in", () => {
  it("PUT /guest-cart validates like v1 /guest-cart/sync (deprecated)", async () => {
    const v2 = await request(app).put("/api/v2/guest-cart").send({});
    const v1 = await request(app).post("/api/v1/guest-cart/sync").send({});
    expect(v2.status).toBe(400);
    expect(v1.status).toBe(400);
    expectDeprecated(v1, "/api/v2/guest-cart");
  });

  it("POST /shipping/rates: missing pincode is a 400 in the v2 envelope; v1 keeps its body", async () => {
    const v2 = await request(app).post("/api/v2/shipping/rates").send({ cartItems: [{ productId: "p1" }] }).expect(400);
    expect(v2.body).toEqual({ success: false, data: null, statusCode: 400, message: "Pincode is required" });
    const v1 = await request(app).post("/api/v1/sp-rate/cal").send({ cartItems: [{ productId: "p1" }] }).expect(400);
    expect(v1.body).toMatchObject({ statusCode: 400, message: "Pincode is required", success: false });
    expectDeprecated(v1, "/api/v2/shipping/rates");
  });

  it("GET /coupons/offers: no-store, same data as v1 POST /coupon/offers", async () => {
    const v2 = await request(app).get("/api/v2/coupons/offers");
    const v1 = await request(app).post("/api/v1/coupon/offers");
    expect(v2.status).toBe(v1.status);
    expect(v2.headers["cache-control"]).toMatch(/no-store/);
    if (v1.status === 200) expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/coupons/offers");
  });

  it("POST /coupons/lookup answers like v1 POST /coupon/list", async () => {
    const v2 = await request(app).post("/api/v2/coupons/lookup").send({});
    const v1 = await request(app).post("/api/v1/coupon/list").send({});
    expect(v2.status).toBe(v1.status);
    if (v1.status === 200) expect(v1.body.data).toEqual(v2.body.data);
    expectDeprecated(v1, "/api/v2/coupons/lookup");
  });
});
