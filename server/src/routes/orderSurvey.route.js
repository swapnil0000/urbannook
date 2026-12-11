import { Router } from "express";
import rateLimit from "express-rate-limit";
import { submitOrderSurveyController } from "../controller/orderSurvey.controller.js";
import { orderSurveySchema } from "../validation/orderSurvey.validation.js";
import { validateRequest } from "../middleware/validation.middleware.js";

const orderSurveyRouter = Router();

// Same reasoning as /payment-feedback: generous for carrier NAT, only stops scripted stuffing.
const surveyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      statusCode: 429,
      message: "Too many attempts. Please try again in a little while.",
      data: null,
      success: false,
    });
  },
});

orderSurveyRouter.post(
  "/order-survey/:orderId",
  surveyLimiter,
  validateRequest(orderSurveySchema),
  submitOrderSurveyController,
);

// Admin reads the `ordersurveys` collection through the shared DB - no admin route here.

export default orderSurveyRouter;
