// Browser caching for public v2 reads that are the same for every visitor.
// Fresh for 60 s; for the next 10 min the browser shows its copy at once and
// refreshes it in the background. Never put this on anything that depends on
// who is signed in, or on offers / coupons / campaigns that must change at once.
// Errors are not cached.
export const PUBLIC_CACHE = "public, max-age=60, stale-while-revalidate=600";

export const publicCache = (req, res, next) => {
  res.set("Cache-Control", PUBLIC_CACHE);
  next();
};
