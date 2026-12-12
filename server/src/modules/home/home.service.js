// Home page data: composes shared services. Used by /api/v2/home* and the
// deprecated v1 hero-banner route. Caching per part is unchanged (System Guide
// section 7): hero, testimonials, free shipping, offers and stats are not
// server-cached; products use apiCache 10 min.
import HeroBanner from "../content/heroBanner.model.js";
import Product from "../catalog/product.model.js";
import { listProducts } from "../catalog/catalog.service.js";
import { getApprovedTestimonialsService } from "../catalog/testimonial.service.js";
import { getPublicStats } from "../catalog/stats.service.js";
import { getPublicFreeShippingConfig } from "../promotion/freeShippingOffer.util.js";
// The home combo builder still lives in the promotion controller (it shares
// ~20 helpers there); it is exported as a plain data function.
import { buildHomeComboDisplay } from "../promotion/promotion.controller.js";

const MAX_SLIDES = 6;

/** Live homepage hero slides + autoplay + admin picture choices; { slides: [] } when none. */
export const getActiveHeroBanner = async () => {
  const now = new Date();
  const doc = await HeroBanner.findOne({ key: "home" }).lean();
  const slides = (doc?.slides || [])
    .filter((s) => s.enabled !== false && s.desktopImage && s.alt)
    .filter((s) => (!s.startsAt || s.startsAt <= now) && (!s.endsAt || s.endsAt > now))
    .slice(0, MAX_SLIDES)
    .map((s) => {
      // width / height of each picture: the banner box takes exactly this shape (no crop, no layout shift).
      // Slides saved before sizes were stored keep the 2.4:1 / 4:5 boxes.
      const dr = s.desktopW && s.desktopH ? s.desktopW / s.desktopH : 12 / 5;
      const mr = s.mobileImage ? (s.mobileW && s.mobileH ? s.mobileW / s.mobileH : 4 / 5) : dr;
      return {
        id: String(s._id),
        desktop: s.desktopImage,
        mobile: s.mobileImage || s.desktopImage,
        alt: s.alt,
        note: s.note || "",
        link: s.link || "",
        dr: Math.round(dr * 1000) / 1000,
        mr: Math.round(mr * 1000) / 1000,
        bg: /^#[0-9a-f]{6}$/i.test(s.bgTop || "") && /^#[0-9a-f]{6}$/i.test(s.bgBottom || "") ? [s.bgTop, s.bgBottom] : null,
        mbg: s.mobileImage && /^#[0-9a-f]{6}$/i.test(s.mobileBgTop || "") && /^#[0-9a-f]{6}$/i.test(s.mobileBgBottom || "") ? [s.mobileBgTop, s.mobileBgBottom] : null,
      };
    });
  const seconds = Math.min(10, Math.max(3, Number(doc?.autoplay?.seconds) || 5));
  const display = doc?.display || {};
  const productPlacements = ["collections", "bestsellers", "collectionProducts", "festiveDeals"];
  const hasProductChoices = productPlacements.some((key) => display[key]?.length);
  let safeDisplay = display;
  if (hasProductChoices) {
    const products = await Product.find({ isPublished: { $ne: false }, isAddon: { $ne: true } })
      .select("productId productCategory tags productImg secondaryImages variantDetails.variantImage variantDetails.variantMrp variantDetails.variantPrice variantDetails.isActive variantDetails.variantOutOfStock").lean();
    const byId = new Map(products.map((product) => [product.productId, product]));
    const imagesOf = (product) => [product.productImg, ...(product.secondaryImages || []), ...(product.variantDetails || []).flatMap((variant) => variant.variantImage || [])];
    safeDisplay = { ...display };
    for (const key of productPlacements) {
      if (!Array.isArray(display[key])) continue;
      safeDisplay[key] = display[key].filter((item) => key === "collections"
        ? products.some((product) => product.productCategory === item.id && imagesOf(product).includes(item.image))
        : Boolean(byId.get(item.id) && imagesOf(byId.get(item.id)).includes(item.image)));
    }
  }
  return {
    slides,
    autoplay: { enabled: doc?.autoplay?.enabled !== false, seconds },
    display: safeDisplay,
  };
};

// Whole homepage in one call (GET /api/v2/content/home). Products are the
// critical part (a failure there fails the request); every other part is
// non-critical: on error it becomes null, is logged, and the rest is returned.

export const HOME_PRODUCTS_PER_PAGE = 24;

const optional = async (name, fn) => {
  try {
    return await fn();
  } catch (err) {
    console.error(`[ContentHome] part "${name}" failed, returning null:`, err?.message);
    return null;
  }
};

export const getHomeContent = async () => {
  const [productsPage, featuredPage, hero, comboOffers, testimonials, freeShipping, stats] = await Promise.all([
    listProducts({ page: 1, perPage: HOME_PRODUCTS_PER_PAGE }),
    optional("featured", () => listProducts({ page: 1, perPage: 1, featured: true })),
    optional("hero", getActiveHeroBanner),
    optional("comboOffers", buildHomeComboDisplay),
    optional("testimonials", async () => (await getApprovedTestimonialsService()).data),
    optional("freeShipping", getPublicFreeShippingConfig),
    optional("stats", getPublicStats),
  ]);
  return { productsPage, featuredPage, hero, comboOffers, testimonials, freeShipping, stats };
};
