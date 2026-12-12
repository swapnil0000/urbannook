// Public hosts and addresses of the storefront, in one place.
// Why: moving to a new domain or API host should need only env changes, not
// code edits. Every key is OPTIONAL; the default is today's value, so nothing
// has to be added to Infisical for the current setup to keep working.
import env from "./envConfigSetup.js";

const trimSlash = (v) => String(v).replace(/\/+$/, "");

const siteConfig = Object.freeze({
  // Canonical website origin (product links in catalog feeds).
  siteUrl: trimSlash(env.SITE_URL || "https://www.urbannook.in"),
  // Prod and staging API origins allowed in the CSP connect-src list.
  apiUrl: trimSlash(env.API_URL || "https://api.urbannook.in"),
  stagingApiUrl: trimSlash(env.STAGING_API_URL || "https://api-staging.urbannook.online"),
  // Placeholder product image when an order item has none.
  fallbackProductImage: env.FALLBACK_PRODUCT_IMAGE || "https://urbannook.in/assets/logo.webp",
  // From-address of the community welcome email.
  mailFrom: env.MAIL_FROM || "UrbanNook <urbanadmin@urbannook.in>",
});

export default siteConfig;
