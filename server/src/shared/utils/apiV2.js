// API v2 responses. Mandatory for every v2 endpoint (AGENTS.md): the body is
// always the ApiRes class { statusCode, message, data, success }, for success
// and for errors. Lists with pagination go in data: { items, pagination }.
import ApiRes from "./ApiRes.js";

export const sendV2 = (res, data, { status = 200, message = "OK", meta } = {}) =>
  res.status(status).json(new ApiRes(status, message, meta ? { items: data, ...meta } : data, true));

// Error handler for the /api/v2 router only. 5xx are passed on to the global
// errorHandler (it sends the alert); it answers in the same shape.
export const v2ErrorHandler = (err, req, res, next) => {
  const status = err.statusCode || 500;
  if (status >= 500) return next(err);
  res.set("Cache-Control", "no-store");
  return res.status(status).json(new ApiRes(status, err.message || "Request failed", null, false));
};

// Sends a service result ({ statusCode, message, data, success }) as ApiRes.
// A failed result is thrown, so v2ErrorHandler / the global handler answers.
export const sendServiceResultV2 = (res, result, { status } = {}) => {
  const code = Number(result?.statusCode || 200);
  if (result?.success === false || code >= 400) {
    const err = new Error(result?.message || "Request failed");
    err.statusCode = code >= 400 ? code : 400;
    throw err;
  }
  return sendV2(res, result?.data ?? null, { status: status || code, message: result?.message });
};
