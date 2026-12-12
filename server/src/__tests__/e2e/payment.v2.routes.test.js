// API v2 payment and order routes (Phase 4c): /api/v2/me/orders..., /guest/orders,
// /orders/:orderId/status, /payment/razorpay-key, /payment-feedback.
// Checks: same middleware chain as the v1 twin (401 without token, 403 without
// CSRF where v1 needs it, shared rate-limit instance), same controller output
// as v1, Deprecation + Link headers on v1 with unchanged v1 bodies, and the
// provider-registered URLs (Razorpay webhook, Magic Checkout) are NOT deprecated.
// Razorpay is mocked: no network, no real keys.
import { describe, it, expect, jest, beforeAll, beforeEach } from "@jest/globals";

const razorpayCreateOrderService = jest.fn(async () => ({ data: { id: "order_TEST" } }));
jest.unstable_mockModule("../../modules/payment/rp.payement.service.js", () => ({
  razorpayCreateOrderService,
  razorpayFetchOrderService: async () => ({}),
  razorpayFetchOrderPaymentsService: async () => [],
}));

let app, request, auth, Order;
const USER_ID = "0192f0aa-3333-7aaa-8bbb-cccccccccccc";
const ORDER_ID = "0192f0aa-4444-7aaa-8bbb-dddddddddddd";

const expectDeprecated = (res, successor) => {
  expect(res.headers.deprecation).toBe("true");
  expect(res.headers.link).toBe(`<${successor}>; rel="successor-version"`);
};

beforeAll(async () => {
  process.env.USER_ACCESS_TOKEN_SECRET = process.env.USER_ACCESS_TOKEN_SECRET || "test-user-secret";
  const express = (await import("express")).default;
  const cookieParser = (await import("cookie-parser")).default;
  const jwt = (await import("jsonwebtoken")).default;
  request = (await import("supertest")).default;
  Order = (await import("../../modules/order/order.model.js")).default;
  const v2Router = (await import("../../routes/v2.js")).default;
  const userRouter = (await import("../../deprecated/routes/user.route.js")).default;
  const userCartRouter = (await import("../../deprecated/routes/user.cart.route.js")).default;
  const paymentFeedbackRouter = (await import("../../deprecated/routes/paymentFeedback.route.js")).default;
  const { errorHandler } = await import("../../shared/middleware/errorHandler.middleware.js");

  app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/v1", userRouter, userCartRouter, paymentFeedbackRouter);
  app.use("/api/v2", v2Router);
  app.use(errorHandler);

  const token = jwt.sign({ userId: USER_ID, email: "p@example.com" }, process.env.USER_ACCESS_TOKEN_SECRET);
  auth = (r) => r.set("Authorization", `Bearer ${token}`);
});

beforeEach(async () => {
  razorpayCreateOrderService.mockClear();
  await Order.collection.insertOne({
    orderId: ORDER_ID, userId: USER_ID, userEmail: "p@example.com", status: "PAID", paymentMethod: "PREPAID", amount: 1448,
    items: [{ productId: "p1", productSnapshot: { productName: "Katana", productImg: "k.jpg", quantity: 1, priceAtPurchase: 1299, shipping: "149" } }],
    payment: { razorpayOrderId: "order_X" },
    statusHistory: [{ status: "PAID", timestamp: new Date() }],
    deliveryAddress: { fullName: "Aarav", pinCode: 560038, addressLine: "12 MG Road", city: "Bengaluru" },
    createdAt: new Date(), updatedAt: new Date(),
  });
});

const ME_ROUTES = [
  ["post", "/me/orders"], ["get", "/me/orders"], ["get", "/me/orders/summaries"],
  ["post", "/me/orders/invoice"], ["get", `/me/orders/${ORDER_ID}`], ["get", `/me/orders/${ORDER_ID}/recommendations`],
];

describe("auth and CSRF match the v1 twins", () => {
  it.each(ME_ROUTES)("%s /api/v2%s needs a token (401)", async (method, path) => {
    const res = await request(app)[method](`/api/v2${path}`).send({});
    expect(res.status).toBe(401);
  });

  it("POST /me/orders needs CSRF (403) like v1 /user/create-order, and never reaches Razorpay", async () => {
    const v2 = await auth(request(app).post("/api/v2/me/orders")).send({});
    const v1 = await auth(request(app).post("/api/v1/user/create-order")).send({});
    expect(v2.status).toBe(403);
    expect(v2.body.message).toBe("CSRF token missing");
    expect(v1.status).toBe(403);
    expectDeprecated(v1, "/api/v2/me/orders");
    expect(razorpayCreateOrderService).not.toHaveBeenCalled();
  });

  it("public routes need no token", async () => {
    expect((await request(app).get("/api/v2/payment/razorpay-key")).status).not.toBe(401);
    expect((await request(app).get("/api/v2/orders/order_X/status")).status).not.toBe(401);
  });
});

describe("same controller output as v1; v1 deprecated with body unchanged", () => {
  it("order history: GET v2 = POST v1", async () => {
    const v2 = await auth(request(app).get("/api/v2/me/orders")).expect(200);
    const v1 = await auth(request(app).post("/api/v1/user/order/history")).expect(200);
    expect(v2.body).toEqual(v1.body);
    expect(v2.headers["cache-control"]).toMatch(/no-store/);
    expect(v1.body.success).toBe(true);
    expectDeprecated(v1, "/api/v2/me/orders");
  });

  it("summaries, view, recommendations", async () => {
    const pairs = [
      ["/api/v2/me/orders/summaries", "/api/v1/user/orders/summaries", "/api/v2/me/orders/summaries"],
      [`/api/v2/me/orders/${ORDER_ID}`, `/api/v1/user/order/view/${ORDER_ID}`, "/api/v2/me/orders/{orderId}"],
      [`/api/v2/me/orders/${ORDER_ID}/recommendations`, `/api/v1/user/order/recommendations/${ORDER_ID}`, "/api/v2/me/orders/{orderId}/recommendations"],
    ];
    for (const [v2Path, v1Path, successor] of pairs) {
      const v2 = await auth(request(app).get(v2Path));
      const v1 = await auth(request(app).get(v1Path));
      expect(v2.status).toBe(v1.status);
      expect(v2.body).toEqual(v1.body);
      expectDeprecated(v1, successor);
    }
  });

  it("order status (public): same body", async () => {
    const v2 = await request(app).get("/api/v2/orders/order_X/status");
    const v1 = await request(app).get("/api/v1/user/order/status/order_X");
    expect(v2.status).toBe(v1.status);
    expect(v2.body).toEqual(v1.body);
    expectDeprecated(v1, "/api/v2/orders/{orderId}/status");
  });

  it("razorpay key: same body", async () => {
    const v2 = await request(app).get("/api/v2/payment/razorpay-key");
    const v1 = await request(app).get("/api/v1/rp/get-key");
    expect(v2.status).toBe(v1.status);
    if (v1.status === 200) {
      expect(v2.body).toEqual(v1.body);
    } else {
      // No key in tests: the controller throws; v2 renders thrown errors in the
      // v2 error envelope (v2ErrorHandler), v1 keeps its own error shape.
      expect(v2.body.message).toBe(v1.body.message);
      expect(v1.body).toMatchObject({ statusCode: v1.status, success: false });
    }
    expectDeprecated(v1, "/api/v2/payment/razorpay-key");
  });

  it("invoice: missing razorpayOrderId is a 400 on both", async () => {
    const v2 = await auth(request(app).post("/api/v2/me/orders/invoice")).send({});
    const v1 = await auth(request(app).post("/api/v1/user/order/generate-invoice")).send({});
    expect(v2.status).toBe(400);
    expect(v1.status).toBe(400);
    expectDeprecated(v1, "/api/v2/me/orders/invoice");
  });

  it("payment-feedback: same validation (400) on both", async () => {
    const v2 = await request(app).post("/api/v2/payment-feedback").send({});
    const v1 = await request(app).post("/api/v1/payment-feedback").send({});
    expect(v2.status).toBe(400);
    expect(v1.status).toBe(400);
    expect(v2.body.message).toBe(v1.body.message);
    expectDeprecated(v1, "/api/v2/payment-feedback");
  });
});

describe("provider-registered URLs stay on v1, not deprecated", () => {
  it.each([["post", "/api/v1/rp/webhook"], ["post", "/api/v1/magic/shipping-info"], ["get", "/api/v1/magic/promotions"]])(
    "%s %s has no Deprecation header",
    async (method, path) => {
      const res = await request(app)[method](path).set("Content-Type", "application/json").send("{}");
      expect(res.headers.deprecation).toBeUndefined();
    },
  );
});

describe("guest orders share one limiter instance between v1 and v2", () => {
  it("10 requests across v1 + v2, then the 11th is 429 on either path", async () => {
    for (let i = 0; i < 5; i++) {
      const v1 = await request(app).post("/api/v1/guest/create-order").send({});
      expect(v1.status).not.toBe(429);
      expectDeprecated(v1, "/api/v2/guest/orders");
      expect((await request(app).post("/api/v2/guest/orders").send({})).status).not.toBe(429);
    }
    expect((await request(app).post("/api/v2/guest/orders").send({})).status).toBe(429);
    expect((await request(app).post("/api/v1/guest/create-order").send({})).status).toBe(429);
  });
});
