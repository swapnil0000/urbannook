import Joi from "joi";
import { SURVEY_SOURCES } from "../utils/orderSurvey.util.js";

// Name / email / mobile are deliberately absent: the controller copies them from the Order.
// The birthday comes as YYYY-MM-DD and is range-checked in the controller (parseDob).
const orderSurveySchema = Joi.object({
  source: Joi.string().valid(...SURVEY_SOURCES).optional().allow(null, ""),
  sourceOther: Joi.string().trim().max(60).optional().allow("", null),
  dob: Joi.string().trim().pattern(/^\d{4}-\d{2}-\d{2}$/).optional().allow("", null)
    .messages({ "string.pattern.base": "Enter your birthday as a date" }),
  // A birthday is only kept with the shopper's own yes.
  marketingConsent: Joi.boolean().optional().default(false),
})
  .custom((v, helpers) => {
    if (!v.source && !v.dob) return helpers.message("Pick an option or add your birthday");
    if (v.dob && !v.marketingConsent) return helpers.message("Please tick the box to share your birthday");
    return v;
  });

export { orderSurveySchema };
