import Order from "../model/order.model.js";
import OrderSurvey from "../model/orderSurvey.model.js";
import { ApiRes } from "../utils/index.js";
import { ValidationError } from "../utils/errors.js";
import { asyncHandler } from "../middleware/errorHandler.middleware.js";
import { parseDob, ageGroupOf } from "../utils/orderSurvey.util.js";

const TAG = "[OrderSurvey]";
const PAID_STATUSES = ["PAID", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

/**
 * POST /order-survey/:orderId - public (the guest order-confirmed page has no login).
 *
 * The order id is the only link; name / email / mobile are copied from that Order so a crafted payload
 * can't attach an answer or a birthday to someone else's contact details. Only paid orders can answer,
 * and the birthday is stored only with the shopper's consent.
 */
const submitOrderSurveyController = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { source, sourceOther, dob, marketingConsent } = req.body;

  const order = await Order.findOne(
    { orderId },
    "orderId userId userName userEmail userMobile guestInfo status isGuestOrder",
  ).lean();
  if (!order) throw new ValidationError("We couldn't find that order.");
  if (!PAID_STATUSES.includes(order.status)) throw new ValidationError("This order is not paid yet.");

  let parsed = null;
  if (dob) {
    parsed = parseDob(dob);
    if (!parsed) throw new ValidationError("Please enter a valid birthday.");
  }

  const set = {
    userId: order.userId || null,
    name: order.guestInfo?.name || order.userName || null,
    email: order.guestInfo?.email || order.userEmail || null,
    mobile: order.guestInfo?.mobile || order.userMobile || null,
    isGuestOrder: !!order.isGuestOrder,
    source: source || null,
    sourceOther: source === "other" ? (sourceOther || "").trim().slice(0, 60) : "",
    dob: parsed ? parsed.date : null,
    ageAtOrder: parsed ? parsed.age : null,
    ageGroup: parsed ? ageGroupOf(parsed.age) : null,
    marketingConsent: !!(parsed && marketingConsent),
    consentAt: parsed && marketingConsent ? new Date() : null,
  };

  await OrderSurvey.findOneAndUpdate({ orderId }, { $set: set }, { upsert: true, new: true, runValidators: true });

  // Never log the birthday itself.
  console.log(`${TAG} order=${orderId} source=${set.source} ageGroup=${set.ageGroup} consent=${set.marketingConsent}`);
  return res.status(200).json(new ApiRes(200, "Thanks!", { ageGroup: set.ageGroup }, true));
});

export { submitOrderSurveyController };
