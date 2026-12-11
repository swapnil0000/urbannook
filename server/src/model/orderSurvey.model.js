import mongoose from "mongoose";
import { SURVEY_SOURCES } from "../utils/orderSurvey.util.js";

/**
 * Answer to the optional card on the order-confirmed page: where the shopper heard about us and,
 * optionally, their birthday (for birthday wishes / offers).
 *
 * Its own collection (`ordersurveys`) on purpose: nothing is added to `orders` or `users`, which the admin
 * API shares. One row per order (re-submitting overwrites). Name / email / mobile are copied from the Order
 * on the server, never taken from the client. `dob` is only ever set together with `marketingConsent: true`.
 */
const orderSurveySchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, default: null },
    name: { type: String, default: null },
    email: { type: String, default: null },
    mobile: { type: String, default: null },
    isGuestOrder: { type: Boolean, default: false },

    source: { type: String, enum: [...SURVEY_SOURCES, null], default: null },
    sourceOther: { type: String, trim: true, maxlength: 60, default: "" },

    // Birthday as a UTC-midnight date. null = not given.
    dob: { type: Date, default: null },
    ageAtOrder: { type: Number, default: null },
    ageGroup: { type: String, default: null },
    // The shopper ticked "send me birthday wishes and offers". Required for any birthday message.
    marketingConsent: { type: Boolean, default: false },
    consentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

orderSurveySchema.index({ userId: 1 });
orderSurveySchema.index({ createdAt: -1 });

export default mongoose.model("OrderSurvey", orderSurveySchema);
