// Cache-Control: no-store for personalised responses (a customer's profile,
// cart, wishlist, addresses, coupons). Defence in depth: Cloudflare does not
// cache the API today, but no browser, proxy or future cache rule may store these.
export const noStore = (_req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  res.set("Pragma", "no-cache");
  next();
};
