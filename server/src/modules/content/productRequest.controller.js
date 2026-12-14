// "Looking for something else?" (header search): a shopper names a product we don't
// show and leaves their name and number. Stored as a contact message, so it reaches
// the team in Admin → Customer requests.
import Joi from "joi";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2 } from "../../shared/utils/apiV2.js";
import contactService from "./contact.service.js";

export const productRequestSchema = Joi.object({
  what: Joi.string().trim().min(2).max(300).required(),
  name: Joi.string().trim().min(2).max(50).required(),
  mobile: Joi.string().trim().pattern(/^[6-9]\d{9}$/).required()
    .messages({ "string.pattern.base": "Please provide a valid 10-digit mobile number" }),
});

// POST /api/v2/product-requests { what, name, mobile }
export const createProductRequestV2 = asyncHandler(async (req, res) => {
  const { what, name, mobile } = req.body;
  await contactService.createSubmission({
    name, mobile, subject: "Product Inquiry", message: `Looking for: ${what}`,
    // the contact record needs an email; admin treats this one as "no email"
    email: `${mobile}@wa.urbannook.in`,
  });
  return sendV2(res, { received: true }, { status: 201, message: "Request received" });
});
