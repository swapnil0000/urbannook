// API v2 payment and order routes (Phase 4c), mounted at /api/v2 (routes/v2.js).
//
// ZERO business-logic change: every route below mounts the SAME controller
// function as its v1 twin (rp.payment.controller.js, user.cart.controller.js,
// paymentFeedback.controller.js) with exactly the same auth / CSRF /
// rate-limit / validation middleware in the same order. The limiters are the
// same instances as v1 (middleware/rateLimiter.middleware.js), so v1 and v2
// share one per-IP budget.
//
// The controllers answer in ApiRes, the shape every v2 endpoint uses.
//
// NOT here, on purpose (stay on /api/v1 forever, URLs registered with the
// provider): POST /rp/webhook (Razorpay), /magic/* (Razorpay Magic Checkout
// 1CC callbacks), /webhooks/gupshup-inbound* (Gupshup).
import { Router } from "express";
import { authGuardService } from "../user/index.js";
import { csrfProtection } from "../../shared/middleware/csrf.middleware.js";
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { noStore } from "../../shared/middleware/noStore.middleware.js";
import { guestOrderLimiter, paymentFeedbackLimiter, payLinkLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { getPayPage, startPayment, quote } from "./paymentRequest.service.js";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2 } from "../../shared/utils/apiV2.js";
import {
  paymentFeedbackSchema,
  razorpayCreateOrderController,
  razorpayKeyGetController,
  guestCreateOrderController,
  submitPaymentFeedbackController,
} from "./index.js";
import {
  userOrderPreviousHistory,
  generateOrderInvoice,
  getOrderStatus,
  getOrderView,
  getOrderSummaries,
  getOrderRecommendations,
} from "../cart/index.js";

const user = authGuardService("USER");
const paymentV2Router = Router();

// v1 GET /rp/get-key (public; the key id is a public credential)
paymentV2Router.get("/payment/razorpay-key", razorpayKeyGetController);

// v1 POST /user/create-order: auth, CSRF
paymentV2Router.post("/me/orders", user, csrfProtection, razorpayCreateOrderController);
// v1 POST /guest/create-order: guest limiter (shared instance), no auth
paymentV2Router.post("/guest/orders", guestOrderLimiter, guestCreateOrderController);

// v1 POST /user/order/history (a read, so GET in v2; the controller reads no body).
// noStore: as a GET it could be cached, a POST never was; personal order data.
paymentV2Router.get("/me/orders", noStore, user, userOrderPreviousHistory);
// v1 GET /user/orders/summaries (declared before /:orderId)
paymentV2Router.get("/me/orders/summaries", user, getOrderSummaries);
// v1 POST /user/order/generate-invoice: auth only, body { razorpayOrderId } unchanged
paymentV2Router.post("/me/orders/invoice", user, generateOrderInvoice);
// v1 GET /user/order/view/:orderId
paymentV2Router.get("/me/orders/:orderId", user, getOrderView);
// v1 GET /user/order/recommendations/:orderId
paymentV2Router.get("/me/orders/:orderId/recommendations", user, getOrderRecommendations);

// v1 GET /user/order/status/:orderId: public, the razorpay order id is the implicit secret
paymentV2Router.get("/orders/:orderId/status", getOrderStatus);

// v1 POST /payment-feedback: limiter (shared instance), validation
paymentV2Router.post("/payment-feedback", paymentFeedbackLimiter, validateRequest(paymentFeedbackSchema), submitPaymentFeedbackController);

// Payment links the team sends (paymentRequest.service.js). Public: the random code is the secret.
paymentV2Router.get("/pay/:code", payLinkLimiter, noStore, asyncHandler(async (req, res) => sendV2(res, await getPayPage(req.params.code))));
paymentV2Router.post("/pay/:code/quote", payLinkLimiter, noStore, asyncHandler(async (req, res) => sendV2(res, await quote(req.params.code, req.body))));
paymentV2Router.post("/pay/:code/checkout", payLinkLimiter, noStore, asyncHandler(async (req, res) => sendV2(res, await startPayment(req.params.code, req.body, { clientIp: req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip, clientUserAgent: req.get("user-agent") }))));

export default paymentV2Router;
