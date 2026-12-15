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

// How "popular" is decided. Deliberately strict, because these words are shown
// to every shopper who opens the search box:
//   - only the last 30 days, so the list follows what people want now;
//   - only searches that FOUND something, so we never advertise a dead end;
//   - at least MIN_SEARCHES searches, so one person typing something odd twice
//     cannot put their word in front of every shopper. Keep it low enough that
//     three words actually qualify at this store's volume - a row showing one
//     lonely chip reads as broken - and raise it as traffic grows.
//   - at most 3, the most searched first.
const WINDOW_DAYS = 30;
const MIN_SEARCHES = 3;
const TOP_N = 3;

const daysAgoIst = (n) => new Date(Date.now() + 5.5 * 36e5 - n * 864e5).toISOString().slice(0, 10);

// GET /api/v2/search-terms/top -> [{ term }]
// Public and the same for everyone, so it is browser-cached (publicCache).
// Only the words go out. How many times each was searched is business data and
// stays in the admin panel (Analytics -> Searches).
export const topSearchTermsV2 = asyncHandler(async (_req, res) => {
  const rows = await SearchTerm.aggregate([
    { $match: { day: { $gte: daysAgoIst(WINDOW_DAYS) }, results: { $gt: 0 } } },
    { $group: { _id: "$term", count: { $sum: "$count" } } },
    { $match: { count: { $gte: MIN_SEARCHES } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: TOP_N },
  ]);
  return sendV2(res, rows.map((r) => ({ term: r._id })));
});

// POST /api/v2/search-terms { term, results }
export const recordSearchTermV2 = asyncHandler(async (req, res) => {
  const term = req.body.term.toLowerCase().replace(/\s+/g, " ");
  if (!personal(term)) {
    await SearchTerm.updateOne({ day: istDay(), term }, { $inc: { count: 1 }, $set: { results: req.body.results } }, { upsert: true });
  }
  return sendV2(res, { received: true }, { status: 201 });
});
