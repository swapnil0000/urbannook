import { Router } from "express";
import { submitPaymentFeedbackController, paymentFeedbackSchema } from "../../modules/payment/index.js";
import { validateRequest } from "../../shared/middleware/validation.middleware.js";
import { paymentFeedbackLimiter } from "../../shared/middleware/rateLimiter.middleware.js";
import { deprecated } from "../../shared/middleware/deprecation.middleware.js";

const paymentFeedbackRouter = Router();

// Deprecated (Phase 4c): successor POST /api/v2/payment-feedback
// (modules/payment/payment.routes.js), same limiter instance, validation and controller.
// The limiter now lives in middleware/rateLimiter.middleware.js (config unchanged).
paymentFeedbackRouter.post(
  "/payment-feedback",
  deprecated("/api/v2/payment-feedback"),
  paymentFeedbackLimiter,
  validateRequest(paymentFeedbackSchema),
  submitPaymentFeedbackController,
);

// The admin "Failed orders" tab reads this collection from the admin server
// (urbannook-admin), which shares the DB — no admin route here.

export default paymentFeedbackRouter;
