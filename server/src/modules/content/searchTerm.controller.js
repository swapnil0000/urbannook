import Joi from "joi";
import { asyncHandler } from "../../shared/middleware/errorHandler.middleware.js";
import { sendV2 } from "../../shared/utils/apiV2.js";
import SearchTerm from "./searchTerm.model.js";

export const searchTermSchema = Joi.object({
  term: Joi.string().trim().min(2).max(60).required(),
  results: Joi.number().integer().min(0).max(1000).default(0),
});

const istDay = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
// a phone number or an email typed by mistake is not a keyword: don't keep it
const personal = (t) => /@|(\d[\s-]?){6,}/.test(t);

// POST /api/v2/search-terms { term, results }
export const recordSearchTermV2 = asyncHandler(async (req, res) => {
  const term = req.body.term.toLowerCase().replace(/\s+/g, " ");
  if (!personal(term)) {
    await SearchTerm.updateOne({ day: istDay(), term }, { $inc: { count: 1 }, $set: { results: req.body.results } }, { upsert: true });
  }
  return sendV2(res, { received: true }, { status: 201 });
});
