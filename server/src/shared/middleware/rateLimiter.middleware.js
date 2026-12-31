import rateLimit, { ipKeyGenerator } from "express-rate-limit";
/**
 * Rate limiter for testimonial submissions
 * Limits to 3 submissions per IP address per 60 minutes
 */
export const testimonialRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 60 minutes
  max: 3, // 3 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const resetTime = req.rateLimit?.resetTime
      ? new Date(req.rateLimit.resetTime).getTime()
      : Date.now() + 60 * 60 * 1000;
    const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);

    res.status(429).json({
      statusCode: 429,
      message:
        "Rate limit exceeded. Too many testimonials submitted. Please try again later.",
      data: {
        retryAfter: retryAfter,
      },
      success: false,
    });
  },
});

// ---------------------------------------------------------------------------
// Shared by a v1 route and its v2 successor. One instance each, so v1 and v2
// count against the same per-IP budget (two instances would double it).
// ---------------------------------------------------------------------------

// Guest cart sync (v1 POST /guest-cart/sync, v2 PUT /guest-cart). Generous on
// purpose, matching offerLead.route.js's reasoning: this fires debounced while
// a guest types on the Contact step, and Indian mobile carrier NAT means many
// genuine visitors can share one IP.
export const guestCartSyncLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 60,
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

// Coupon reveal (v1 POST /coupon/reveal, v2 POST /me/coupons/reveal). Per
// signed-in user and the number is already proven, so this only stops
// scripted harvesting of every code.
export const couponRevealLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: "Too many reveal attempts, please try again later",
});

// Typed-code lookups are the only way to probe for a code, so they are rate
// limited per IP (the plain list is not). v1 POST /coupon/list, v2 POST /coupons/lookup.
const couponCodeLookupLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  message: "Too many coupon attempts, please try again later",
});
export const couponLookupLimiter = (req, res, next) =>
  req.body?.code ? couponCodeLookupLimit(req, res, next) : next();

/* Guest checkout order creation (moved from deprecated/routes/user.route.js in Phase 4c,
   config unchanged). Shared by v1 POST /guest/create-order and
   v2 POST /guest/orders, so both paths use one per-IP budget. */
export const guestOrderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many guest orders from this IP, please try again later",
});

/* Payment-cancel feedback (moved from deprecated/routes/paymentFeedback.route.js in
   Phase 4c, config unchanged). Generous for the same carrier-NAT reason as
   /offer/claim: this only has to stop scripted stuffing. Shared by v1 and v2
   POST /payment-feedback. */
export const paymentFeedbackLimiter = rateLimit({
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

/* Search "Looking for something else?" form (POST /api/v2/product-requests): it
   stores a message and emails the team, so keep scripted stuffing out. Generous
   for shoppers behind one carrier IP. */
export const searchTermLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { statusCode: 429, message: "Too many requests", data: null, success: false },
});

export const productRequestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { statusCode: 429, message: "Too many requests. Please try again in a little while.", data: null, success: false },
});

/* Payment link pages (urbannook.in/pay/<code>): stops code guessing and checkout spam. */
export const payLinkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200, // every cart change on the page is a call
  // The API is behind Cloudflare, so req.ip can be Cloudflare's own address, shared by many customers.
  keyGenerator: (req) => ipKeyGenerator(req.get("cf-connecting-ip") || req.ip),
  message: { statusCode: 429, message: "Too many requests. Please try again in a little while.", data: null, success: false },
});
