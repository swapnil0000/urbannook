# SEO / Analytics — issues found during the Jenkins migration (for the SEO owner)

**Date:** 2026-09-28. **Found while:** moving prod deploys from GitHub Actions to Jenkins.
**Nothing below was changed by the deploy work.** SEO and analytics code is yours. Each item
says whether you need to act or whether it's just for your information.

Code at: `main` @ `1eaee8f` (SEO phase 0 merged).

---

## A. Things that change for you because of the migration (FYI, please read)

1. **Prod deploy now runs on Jenkins, not GitHub Actions.**
   - Job: `UrbanNook-Prod-Deploy`.
   - File: `jenkins/prod.Jenkinsfile`.
   - `prod-deploy.yml` was moved **unchanged** to `.github/disabled/` (GitHub only
     runs files in `.github/workflows/`). Their prerender/robots/sitemap/llms S3 upload steps
     were copied into Jenkins **1:1**. See section D.
2. **The nightly SEO refresh is now at 21:30 IST, not 03:00.**
   - Jenkins runs on the staging EC2, which shuts down at 22:00, so a 03:00 run would never
     happen.
   - The prices and stock in the prerendered pages will be at most about 24 hours old, as
     before, but they are now refreshed in the evening.
   - If you need a refresh at another time, run the job manually.
3. **Build values now come from Infisical** (`prod` → `/user/client`), not GitHub Secrets.
   - The build now **fails** if a required `VITE_*` key is missing.
   - The build **warns** if `VITE_GOOGLE_ADS_ID`, `VITE_GADS_LABEL_PURCHASE` or
     `VITE_MAGIC_CHECKOUT_ENABLED` are missing. If those warnings appear, **Google Ads purchase
     conversions are OFF** in that build.
   - 👉 **Action:** confirm both Google Ads keys have their correct values in Infisical.
4. **The CloudFront invalidation in `prod-deploy.yml` never did anything useful.**
   - The site is served by the Cloudflare Worker `urbannook-s3-proxy-prod`, not CloudFront.
   - Jenkins purges the **Cloudflare** cache instead.
   - The comments in `client/scripts/prerender.mjs` and `prod-deploy.yml` that say "CloudFront
     serves /product/<id>" are out of date.
5. **Until the new worker deploys, the live worker overrides your cache headers.**
   - It forces `max-age=31536000, immutable` (1 year) on everything except `index.html` and
     `sw.js`.
   - That includes `product/*` prerender pages, `sitemap.xml`, `robots.txt` and `llms.txt`.
   - So the `no-cache` and `max-age=3600` values uploaded by the deploy are ignored today, and
     browsers and Cloudflare can hold old product pages for a long time.
   - **Fixed by the new worker** (`infra/cloudflare/urbannook-s3-proxy-prod.js`), which passes
     your S3 `Cache-Control` through. It goes live with the first Jenkins deploy.
   - 👉 **Action after that deploy:** check that `curl -sI https://www.urbannook.in/sitemap.xml`
     shows `max-age=3600`.

## B. Bugs / risks in SEO code (not fixed — yours to decide)

| # | Where | Problem | Impact |
|---|---|---|---|
| 1 | `prerender.mjs`: `Math.min(...prices)` in `renderProductHtml` and `llmsTxt` | If no variant has a price, `prices` is empty and `Math.min()` returns `Infinity`. `parseFloat('0') \|\| null` also drops a price of 0. | Title, description and llms.txt show **"from ₹Infinity"**. |
| 2 | `prerender.mjs` `productJsonLd` → `offer.price` | `price` can be `null` (same cause as #1). | That product fails Google's Product/Offer rich-result validation. |
| 3 | `prerender.mjs` `sitemap()` | Every URL's `<lastmod>` is set to *today* on every nightly build. | Google learns that lastmod is unreliable and ignores it. Better: use the product's real `updatedAt`. |
| 4 | `prerender.mjs` feed failure | If the feed fetch fails (API down or slow over 20s at build time), 0 pages are produced and the deploy's `sync --delete` **removes every prerendered product page** from S3 until the next good build. | Crawlers get the empty SPA shell again for up to a day. Consider keeping the previous pages when the feed fails. |
| 5 | `prerender.mjs` `parseTsv` | Splits naively on `\t` and `\n`, with no quoting support. | A product description containing a tab or newline shifts the columns or breaks the row. Check that the server's feed strips them. |
| 6 | Prerender body is visually hidden (`clip:rect(0 0 0 0)`) | Content that is readable by bots but hidden from users. | Low risk because the same content renders in React, but worth watching in Search Console for "hidden text" flags. |

## C. Meta / GA4 / Google Ads events

The event code (`client/src/utils/analytics.js`) was only skimmed, not reviewed. Nothing
wrong was spotted in a quick read: Meta `eventID` is passed as the 4th argument, and
dedup keys exist for ViewContent, AddToCart, InitiateCheckout and Purchase. The only
deploy-related risk is **A3** (missing Google Ads keys means conversions are off).

## D. Deploy pipeline: `prod-deploy.yml` → `jenkins/prod.Jenkinsfile`

Everything `prod-deploy.yml` did now happens in Jenkins. The SEO steps (the `build:prod`
prerender, the upload order, and the cache headers for `product/*`, robots, sitemap and llms)
are **copied as-is**. Only the deploy mechanics around them changed:

| # | Old (GitHub Actions) | Now (Jenkins) | Why |
|---|---|---|---|
| 1 | Push to main → deploy | Merge to main → GitHub webhook → deploy (main only) | Same behaviour |
| 2 | Nightly 03:00 IST, client only | Nightly **21:30 IST**, client only | Jenkins' machine is off 22:00–morning |
| 3 | Build values from GitHub Secrets | From Infisical `prod /user/client`. A missing required key fails the build; missing Google Ads or Magic Checkout keys give a warning. | One source of secrets |
| 4 | `npm install` | `npm ci` (exact lockfile) | Reproducible builds |
| 5 | CloudFront invalidation (site isn't on CloudFront) | **Cloudflare** cache purge | The old step cleared nothing |
| 6 | Live worker forced a 1-year cache on everything | Worker deployed from `infra/cloudflare/`; it respects the `Cache-Control` the deploy sets | Your `no-cache` / 1-hour headers now actually apply |
| 7 | Server: rsync over the live folder + `npm install` on prod | Server built on Jenkins into a `.tar.gz`, stored in S3, extracted to `releases/<N>` on prod, `current` symlink switched | Prod does no building; every release can be rolled back |
| 8 | No health check | `/health` check; on failure, prod switches back to the previous release automatically | Bad deploys don't stay live |
| 9 | `StrictHostKeyChecking=no`, SSH open to the internet | Host key checked; prod SSH only from the Jenkins machine's private IP | Security |
| 10 | Two deploys could overlap (concurrency group) | `disableConcurrentBuilds()` | Same protection |

**Suggested improvements for the SEO steps (not done, your call):**
- Section B #4: when the feed fails, skip the two `product/` sync steps instead of syncing an empty
  folder with `--delete`. This keeps yesterday's pages.
- Run the nightly refresh only if the feed actually changed, to save a full rebuild every night.

## E. Requests from the storefront team (2026-10-02, PR "seo: quick wins")

1. **Remove `/cancellation-refund` from `STATIC_PAGES`** (`client/scripts/prerender.mjs:33`) and from
   `llms.txt` (around line 208). The route was removed on purpose in commit `95a7c20` ("remove
   cancellation policy"), so the sitemap lists a URL that renders the noindex 404 page.
2. **FYI, runtime head changes in this PR:**
   - The App-level `<SEOHead>` is gone. It gave every page without its own SEOHead a
     canonical pointing at the homepage.
   - `SEOHead` now leaves out the canonical and `og:url` when no `url` is passed.
   - Organization schema lives only in `index.html` (`contactPoint` was moved there).
   - The product page now outputs `og:type=product`, a BreadcrumbList, and an
     AggregateRating built only from real reviews. The placeholder "4.8" rating is removed.
   - WebSite SearchAction is removed from the home page, because `/products` doesn't
     support `?q=`.
   - Prerendered pages should still match: please check that the Product/Breadcrumb JSON-LD
     from `prerender.mjs` stays consistent with these.

## F. Category pages (2026-10-02, PR "seo: category pages")

New routes: `/category/:slug` (e.g. `/category/anime`, `/category/lamp`, `/category/pen-stand`).
Data comes from the new public API `GET /api/v1/categories` and `GET /api/v1/category/:slug`.
Categories with fewer than 3 sellable variants get `noindex`; today that is only `/category/decor`.

Requests for `prerender.mjs` / `upload-client.sh`:
1. **Sitemap:** add every category with `indexable: true` from `GET /api/v1/categories`
   (URL `/category/<slug>`, priority ~0.8), and leave out the ones that are not indexable.
2. **Prerender** `/category/<slug>`: H1 = name, intro text, FAQ, links to each variant page,
   plus CollectionPage/ItemList, BreadcrumbList and FAQPage JSON-LD (the same schema the
   runtime page outputs in `client/src/pages/shop/CategoryPage.jsx`). These pages are
   JavaScript-only until this is done.
3. **Product breadcrumb** JSON-LD: the second level is now the category
   (`/category/<slug>`), not `/products`. Please match it in the prerendered Breadcrumb.
4. `/products?category=X` still works with no redirect; its canonical now points to `/category/x`.

## G. Admin → SEO Pages (2026-10-02)

Admins can set SEO for **any URL** in Admin → SEO Pages: title, description, canonical, index/noindex,
OG title/description/image, intro text, FAQs, custom JSON-LD. The data is in the `seo_pages` collection.
The storefront reads it with `GET /api/v1/seo?path=<path>` (cached 10 min like products).
- The runtime `<SEOHead>` merges it over each page's own values (`client/src/utils/seoMerge.js`):
  a filled admin field wins, an empty one keeps the page value. No entry means no change.
- An admin `metaTitle` is used **verbatim** (no " | UrbanNook" suffix added).
- `<SeoPageContent>` (in `App.jsx`, above the footer) shows the intro + FAQs and outputs FAQPage JSON-LD.
- `index.html` no longer has a static `<meta name="robots" content="index, follow">`. `SEOHead` now
  outputs the only robots tag, so noindex pages don't carry two conflicting tags.

Request for prerender: when prerendering a URL, apply the same entry (title, description, canonical,
robots, OG, intro/FAQ) so crawlers without JS see it too. Until then (and until the Cloudflare
Worker phase), the overrides are only visible to Google after it runs JavaScript.

## H. Build-time rendering replaces `prerender.mjs` (2026-10-15, branch `seo/ssg-foundation`) — needs SEO owner sign-off

Under rule 9 these files are yours; this change is done in the open and needs your review on the PR.

**What changed**
- `client/scripts/prerender.mjs` is **removed**. `build:prod` now runs `vite build`, `vite build --ssr`
  and `client/scripts/ssg.mjs`, which renders **every public page with the real React app** (not
  hand-built HTML) from the live API: home, `/products`, `/category/<slug>`, `/product/<id>`,
  `/product/<id>/<sku>`, static pages, and a not-found page. Output: `dist-prerender/ssg/<path>/index.html`.
- `jenkins/scripts/upload-client.sh`: new step 4 syncs `ssg/` (`--delete`, `text/html`, `no-cache`);
  step 1 excludes `ssg/*`. The old `product/*` steps stay (now step 5) so a rollback to an older client
  release still works; on an SSG build they remove the old product pages.
- Worker: serves `ssg/<path>/index.html`, then old `product/*`, then the SPA shell for known app routes,
  otherwise the not-found page with **HTTP 404**. `/products/<id>` is served (200) as the variant chooser, canonical to `/product/<id>`, with the product's
  first photo as `og:image`/`twitter:image` (it used to fall back to the site logo, which Google showed as the
  result thumbnail). The header menu's photos (`NavDropdown`) are not in the server HTML; they mount on first
  hover/focus, because as the first `<img>`s on every page Google used one of them (the Brake Caliper Lamp) as the
  GTA 6 stand's thumbnail. Old policy URLs (`/terms`, `/cancellation-refund[-policy]`,
  `/shipping-policy`) → **301** to the current pages; trailing
  slash → 301. `workers_dev = false`.
- Sitemap and `llms.txt` are written by `ssg.mjs`. The sitemap lists only pages that rendered, leaves out
  non-indexable categories, and has **no `<lastmod>`** (instead of a fake "today").

**Your open items from B / E / F / G**
| Item | Status |
|---|---|
| B1/B2 "₹Infinity", null Offer price | Gone: pages use the same JSON-LD as the runtime page (`ProductDetailPage.jsx`). |
| B3 fake `lastmod` | Removed (no lastmod). |
| B4 feed failure wipes pages | Same behaviour by design: a failed build has no pages, the old ones (pointing at deleted JS) are removed, the SPA serves. |
| B5 TSV parsing | Gone: JSON API, no feed parsing. |
| B6 hidden-text risk | Gone: the HTML is the visible page itself. |
| E: `/cancellation-refund` in sitemap / llms.txt | Removed; that URL now returns a real 404. |
| F1–F3 category pages in sitemap + prerendered, category breadcrumb | Done by rendering the real `CategoryPage` / `ProductDetailPage`. |
| G Admin → SEO Pages in prerendered HTML | Done: the render prefetches `GET /seo?path=` like the browser. |

**Please check**: the rendered HTML of a product, a variant, a category and `/` in Google's Rich Results
test after the first deploy, and that analytics (`analytics.js`) still fires once per page view after
hydration.

## I. Journal / blog (2026-10-16, branch `feat/blog`)

Posts are written in Admin → Blog (TipTap editor) and stored in `blog_posts` (admin owns it; the
storefront reads published posts read-only). The HTML is sanitised on save in the admin and again by the
API (`server/src/utils/blogHtml.js`): headings, lists, quotes, links and https images only.

- API: `GET /api/v1/blog?product=&limit=` (published, newest first, no bodies) and `GET /api/v1/blog/:slug`
  (body + linked products). 10-min API cache like products.
- Pages: `/blog` (Blog + BreadcrumbList JSON-LD) and `/blog/:slug` (BlogPosting + BreadcrumbList, cover image,
  "Shop the pieces in this story" product cards). Rendered at build time by `ssg.mjs`, listed in the sitemap
  and `llms.txt` (Journal section). Footer links to `/blog` ("Journal").
- Product pages: Description shows only the product's own text (variant description first). The Admin → SEO
  Pages intro (kept to 2–3 lines) shows in a "Why fans love it" section, with "Know the story →" to the newest
  blog post linked to that product (hidden while there is none).
- Variant pages (`/product/<id>/<sku>`) get a fourth breadcrumb level (visible and in BreadcrumbList), and
  product cards link straight to `/product/<id>` instead of `/products/<id>` (which only 301s there).
- A new post goes live for crawlers with the next client build (deploy or nightly 21:30 IST).

Please check after deploy: the BlogPosting result in the Rich Results test, and that `page_view` fires on
`/blog` pages like other pages.


### Google Merchant feed attributes (2026-10-18)
`GET /api/v1/catalog/google-feed.tsv` also sends `color` (from the variant name; Rainbow → Multicolor), `material`
(the product's *Material* / *Base Material* spec) and `size` (a `104cm`-style variant tag, else the variant's
L × B × H). Empty when unknown. Merchant Center reads the feed daily.


### Blog schema (2026-10-19)
`BlogPosting.about` lists linked products as `Thing` (name + URL), not `Product`: Google flags a `Product` without
`offers`/`review`/`aggregateRating` as an invalid product snippet. Full `Product`/`Offer` schema stays on the product pages.

## I. Google Merchant feed made Ads-policy safe (2026-10-20, branch `feat/google-ads-feed-compliance`)

`GET /api/v1/catalog/google-feed.tsv` (`server/src/controller/catalog.controller.js`) now:
- **Removes car brand names** (BMW, Porsche, Ferrari, … — list `CAR_BRANDS`) from `title` and
  `description`, because they are trademarks and get Shopping ads disapproved. Titles get a
  "Car Enthusiast" prefix (e.g. "Car Enthusiast Brake Caliper Lamp"); in descriptions a list of
  names becomes "iconic cars". `id`/SKU and `link` are unchanged, so Merchant Center history is kept.
- **Leaves out throwing weapons and blades** (kunai, shuriken, dagger, knife — `WEAPON_RE`), which fall
  under Google's weapons policy. Promote them through Meta, Instagram and SEO instead.
  *2026-10-24:* wooden / LED katanas and katana display stands are back in the Google feed (they were
  already approved in Merchant Center). Watch Google Ads → Policy Manager; if katana ads get disapproved,
  exclude them in the campaign rather than the feed.
- The website and the Meta feed (`meta-feed.csv`) are unchanged.

## J. Home page product cards are crawlable links (2026-10-24, branch `seo/crawlable-product-links`)

`HomeProductCard` was a `<div onClick>`, so the server-rendered home page had **no** links to any product
page (checked as Googlebot: 0 `/product*` hrefs), while blogs and categories did. It is now a router `<Link>`
(same destination `/products/<id>`, same look, same `select_item` tracking), like `UnProductCard`.
Local SSR check: home goes from 0 to 9 product links.

Also checked on 2026-10-24: the live sitemap lists only 3 categories and `/category/anime-katana` is an empty
SPA shell, but a local `ssg.mjs` run against the live API renders all 143 pages incl. every collection/series
(sitemap 115 URLs). The live build predates the collections; the next client build fixes it.

## UI revamp: what changes for SEO (2026-11-01, branch feat/ui-revamp-clean → main)

Everything below is already in the branch. Items marked **ACTION** need the SEO owner.

**New pages / URLs**
- **ACTION:** new page **`/offers`** (all live combos + coupons). `SEOHead` title "Offers & Combos", canonical `/offers`,
  one H1. It is not in `client/scripts/ssg.mjs` static routes (~line 46), so it is not pre-rendered and not in the sitemap.
  Suggest adding `['/offers', 0.7]`, or keep it out of the index on purpose (it is a time-limited sale page).
- No URLs were removed or renamed. Category, collection, series and variant URLs (`/category/*`, `/products/:id`,
  `/product/:id/:sku`) are unchanged.

**Internal links (crawlable `<Link>`s, added)**
- Header: desktop dropdowns and mobile accordion link to category/collection/series pages and, for single-product
  categories (Lamps), to each variant URL.
- Shop pills come from `GET /categories` (indexable pages only) and link to `/category/<slug>`. The Shop All page now has
  a "Home / Shop" breadcrumb (visible text and links only; the existing structured data was not changed).
- PDP "Lamp / Katana / Colour" picker: each option is a real `<Link>` to `/product/:id/:sku`. A click swaps in place
  (`replace` + keepScroll), so no extra history entries.
- Shop grids list one card per variant, each linking to its variant URL.
- The home page's 4 small "shop by category" tiles were added and then removed again; the net change is nothing.

**Not indexable on purpose**
- Filters (Availability, Category, Type, Price) and Sort are client state plus `sessionStorage` (they persist on back),
  **never URL params**, so no duplicate/thin filtered URLs. The existing `?category=` / `?tag=` on `/products` is unchanged.

**On-page text that changed (prerendered HTML will differ)**
- Shop All subtitle: "Katanas, lamps & décor. Made in India." (was "3D-printed desk lamps, pen stands & décor.").
- Shop/category pages show a "Diwali Sale is live" banner (no heading tag) while the campaign is on.
- Product cards: badges moved under the photo ("Most bought", "N sold/7d", "N sold/30d"), plus "Offer available" /
  "Comes with N offers". The product name stays as `<h3>`. The sale tag was removed from every card.
- PDP: the variant label is product-based ("Katana: Zoro Enma", "Lamp: BMW", "Colour: …") instead of a fixed word.
  There is one offers block under the countdown, and the H1 is unchanged.
- Offer names are standardised ("Buy 2 Katanas, get a Display Stand FREE") in shop cards, `/offers`, sale bar and cart.
  These are generated in the client from the offer data (`utils/offerName.js`); admin titles are unchanged.

**Headings:** each page still has one H1 (category/PDP have a second one only on their error / not-found branch).

**Structured data:** `SEOHead`, Product / ItemList / Breadcrumb JSON-LD and canonicals were not changed. Category ItemList
order now follows the grouped variant order (same URLs).

**Performance / CWV (for ranking)**
- Cards no longer hide and re-show on scroll on touch screens. Festive canvas effects start after load/idle, the checkout
  chunk is preloaded on `/offers`, and the PDP warms the variant images.
- CLS: the badge and offer rows on cards always reserve space, so titles line up (measured 0px difference between cards).
  Design picks keep the scroll position (CLS 0).
- Performance (measured 2026-11-01, prod build, phone at 4x CPU): on `/products` the analytics tags
  (GA `gtag`, Meta `fbevents.js`, Clarity) are the biggest third-party main-thread cost (~400 ms of self time
  during load). Suggest loading them after `load`/idle (e.g. `requestIdleCallback`) in `client/index.html` /
  `utils/analytics.js`, keeping the first `page_view`. Owner's call; not changed here.

## Follow-up changes (2026-11-01 evening, branch resolve/ui-revamp-staging)

**Visible text: long dashes replaced by plain hyphens.** In user-facing strings, "—" and "–" are now "-", for example
"UrbanNook - Desk Lamps…". Prerendered HTML and `<title>` text on these pages will differ slightly:
- `component/SEOHead.jsx`: the **default meta description** ("UrbanNook - Premium 3D printed…") and the **fallback
  title** used when a page passes no title ("UrbanNook - Modern Lifestyle Store", which is what the home page uses) now
  use " - " instead of " — ". Page titles in the "X | UrbanNook" form are unchanged. Please confirm, or ask us to
  restore " — " in SEOHead only.
- Footer, About, Contact, Customize, FAQs, Blog list and Blog post: copy only, wording unchanged.
- No URLs, canonicals, structured data, H1s or links changed.

**Cart / offers popup / checkout:** UI only (offer cards, free-gift claim, scrollbars). These are not crawled pages,
so there is no SEO impact.

## K. Page speed: requests for the analytics scripts (2026-11-13) — yours to decide

Lighthouse (mobile, 4G throttled) on the live site: home 45, /products 45, category 56, product 45-54
(desktop 75-84). Mobile loses most of its time to main-thread work; the analytics tags are a large
share of it. Not changed by the storefront team (rule 9) — please consider:

1. **gtag.js is loaded twice** (one library per id): `gtag/js?id=G-B7NGCFCRFG` (~195 KB) and, pulled in by
   `gtag('config','AW-18461503961')`, `gtag/js?id=AW-…` (~147 KB). ~700 ms of CPU on mobile, the biggest
   third-party cost. Options: load gtag after `window.load` like Clarity / the Meta Pixel already are (the
   `dataLayer` queue keeps early events), and/or route Ads through GA4 (linked conversions) so only one
   library loads.
2. **Meta Pixel** `signals/config/…` + `fbevents.js` ≈ 247 KB, ~300 ms CPU. Already deferred 1.5 s after
   load; a longer delay (or `requestIdleCallback`) would move it out of the measured window.
3. **Clarity** ≈ 25 KB but a 200 ms long task on /products. Already deferred 3 s; consider sampling
   (e.g. load for 30 % of sessions).
# Product-level PDP display settings

The product editor now supports optional section visibility, lower-section order, and visible heading overrides through `pdpDisplay` on each product. Product URLs, canonicals, metadata, ProductGroup schema, and analytics utilities are unchanged. When the FAQ is hidden, its FAQPage JSON-LD is also omitted. Review aggregate schema still comes from underlying verified review data even when the on-page review panel is hidden. The Admin-only draft preview uses a URL fragment (not sent to the server) and suppresses its product view event. `SEOHead.forceNoIndex` prevents an SEO Pages override from indexing the client preview state; normal pages do not set it. The global page-view tag may still count a preview frame load. SEO owner should review the rendering change before release, especially products whose description, FAQ, or review panels are intentionally hidden.

Comparison-table copy is now product-owned Admin data. The old Caliper-name fallback has been removed. Comparison is opt-in on every product. Without saved comparison rows, an enabled table derives up to six factual points from the product's existing specifications and marks alternatives as "Varies"; a product with no specifications uses its product name as a fallback row. Review custom copy before enabling the table because each "Others" mark is a product claim.

Page Display curation can change which homepage image and product link appears in the collection/bestseller/photo sections and which PDP review photos appear. It uses existing product, hero and review requests, and does not edit SEO metadata, canonical generation, ProductGroup schema, analytics utilities or prerender scripts. The SEO owner should review configured content and link order before release, especially any intentionally empty custom placement.

## 2026-11-29 - Offers popup and Free-shipping popup removed (storefront)

GA4 (property 528042776, last 30 days): the site-wide Offers popup had ~106k
offer views, ~1.8% tapped, and accounted for most of the 26,267
`promo_popup_dismissed` events; the Free-shipping popup was shown twice. Both
are no longer mounted (`client/src/App.jsx`). From the next deploy:
- `promo_popup_dismissed` stops (both popups sent it).
- `view_promotion` / `select_promotion` with creative slot `offers_popup` or
  `site_wide_popup` stop. The add-to-cart offer sheet (`cart_unlock_sheet`,
  ~26% tapped) stays and keeps its events.
- Product page: the design slider was removed earlier the same day, so
  `variant_select` no longer fires from the product page.
Expect these drops in reports; nothing else in tracking changed.

## 2026-12-03 - Shop All on phones: category rows (branch `feat/shop-mobile-category-rows`)

What changed (storefront client only, no API change):
- **`/products` on phones (< 768px):** the category pills and the long product grid are
  hidden with CSS; instead each category is a sideways row (Lamps, LED Katanas, Wooden
  Katanas, Anime Accessories, Action Figures, Decor, Gaming, Superheroes, Kunai) with a
  "View more" link. Desktop is unchanged. Both versions are in the same HTML (the grid is
  `hidden md:grid`, the rows `md:hidden`), so the products Shop All loads (the first 24
  from `getProducts`, prefetched for the HTML; that limit is unchanged) are linked from
  both. Product cards in the rows are plain `<a href>` links.
- **Category pages on phones:** the pills row is hidden with CSS (still in the HTML,
  links still crawlable). Desktop unchanged.
- **New `?sub=` filter on category pages:** "View more" opens e.g.
  `/category/anime-katana?sub=ledkatana` (or `katana`, `accessories`, `figures`, `kunai`;
  Anime Accessories = katana stands plus any Anime product that fits no other row).
  It shows only that kind and swaps the H1 and breadcrumb (e.g. "LED Katanas").
  **Canonical stays the plain category URL** (`/category/anime-katana`, no `?sub`), the
  JSON-LD URLs too, but the JSON-LD ItemList lists only the narrowed products. Because the
  content differs from the canonical page, `?sub` views are **`noindex, nofollow`**
  (SEOHead's existing `noIndex`; the product links are on the plain pages anyway). `?sub` is ignored when it is unknown or matches nothing on that category. If
  you want these indexed as their own pages later, they need their own canonical, title
  and description - yours to decide.
- **Analytics:** no new events. Row cards send `select_item` with list `all_products`
  as before; `view_item_list` still fires once for the whole Shop All list.
- **Data:** the two katana stand products' `priority` was changed in prod (normal stand
  3 -> 39, wall mount 39 -> 38) so the normal stand lists first everywhere.

## 2026-12-04 - Sub-category pages from Admin (Lamps → Desk Lamps, Floor Lamps) (branch `feat/lamps-subcategories`)

- **Data-driven, off by default.** A category's admin subcategories reach the website only after Admin → Categories →
  *Show subcategories on the website* (`Category.showSubcategories`). Then, no code change: `/category/<cat>/<sub>` pages
  (slug from the sub's name: Desk Lamps → `desk-lamps`), chips *All Lamps · Desk Lamps · …* on the category page, Shop All
  (phones) shows the category name with one row per sub, sitemap + prerender on the next deploy. Subs with no published
  products are hidden; products matching no sub go to a last *More <category>* row.
- **SEO:** sub pages are indexable with a self-canonical once they have 3+ items (else noindex, not in the sitemap);
  breadcrumb Home › Shop › Lamps › Desk Lamps on the page and in JSON-LD. Title/description/intro/FAQs: Admin → SEO Pages,
  path `/category/<cat>/<sub>`. Old `?sub=<admin slug or name>` links and a renamed sub's old URL (`previousUrlSlugs`)
  redirect client-side to the new page. Anime's `?sub=` rows (shopRows.js) are unchanged and stay noindex.
- **Shop All phones:** every category name uses the same 28px heading; sub rows use a 16px title; order is
  `CATEGORY_PRIORITY` (Lamps, Anime, Decor, Gaming, then the rest). `ROW_ORDER` is gone.
- **Analytics:** `view_item_list` on a sub page uses `item_list_id` `category_<cat>_<sub>` and name `Category: <Cat> > <Sub>`.
  GA4 purchase items already send `item_category` / `item_category2` (= the product's sub, so it changes when a sub is renamed).
  Google/Meta feed `product_type` is unchanged on purpose (ad product sets may filter on it).
- **Worker:** `APP_ROUTES` now accepts `/category/<cat>/<sub>` so a sub page not yet prerendered is served as the SPA, not a 404.


## 2026-12-04 - Every order carries its own source (branch `feat/order-attribution`)

Why: an order's source was only recoverable from the `events` collection, which keeps a few days and misses shoppers
who block analytics, so many orders showed no source (and none at all once their events were archived).

- **Visit list in the browser (`un_touches`, localStorage, last 10):** `client/src/utils/attribution.js` records one
  entry per arrival on the site: channel (same `classifyChannel` as before, moved here unchanged), utm_*, gclid,
  fbclid, referrer host, landing page, time. Same channel within 30 min = one visit; repeated direct visits collapse.
  Internal navigation, and returns from Razorpay / Paytm / PhonePe / Cashfree / PayU / Shipmozo pages, are **not** a
  new visit (fixes the post-payment self-referral too). `un_attribution` (first touch) is unchanged.
- **Sent with the order:** both create-order calls (guest and signed in, Magic included) send
  `attribution: { firstTouch, lastTouch, touches }`; lastTouch = the last non-direct visit. The signed-in call now
  also sends `anonymousId` (stored in `metaTracking.anonymousId`, as guests already did).
- **Stored on the order:** `order.attribution` (server cleans it in `server/src/utils/orderAttribution.util.js`:
  whitelisted keys, short strings, max 15 visits, `capturedAt`). Works with analytics off or blocked, and is kept as
  long as the order.
- **Server `purchase` event:** its channel now comes from `order.attribution.firstTouch` when present; older orders
  still fall back to the device's earliest event. No GA4 / Meta payload change, no new events.
- **Not changed:** consent behaviour, GTM/GA4/Pixel calls, `captureAttribution()` rules.

## 2026-12-04 - Our own events DB: crawlers not stored, `view_item_list` stored small (branch `feat/events-slim-bots`)

Only our first-party `events` collection changes (`server/src/controller/event.controller.js`). GA4, GTM and the Meta
Pixel get exactly what they got before, from the browser.

- **Crawlers are not stored:** `POST /events` answers 204 and stores nothing when the user agent is a crawler or test
  tool (`isBotUserAgent`: Googlebot, AdsBot, Storebot, Meta's ad checker `meta-externalads` / `meta-webindexer`,
  OAI-SearchBot, Bytespider, Lighthouse, headless browsers, scripts, any UA with a `+http://` link, or an empty UA).
  Checked against every user agent in prod on 4 Dec: 887 of 25,777 events (3%) matched, all crawlers; Instagram /
  Facebook in-app browsers of real people are kept. Admin view / visitor counts drop by that much.
- **`view_item_list` keeps only** `item_list_id`, `item_list_name`, `item_count` and `items: [{ item_id }]` (max 60;
  item_id = the variant sku, else the productId). It was 7,595 rows / 31 MB of 56 MB in the collection on 4 Dec.
  Nothing in our DB read more (admin funnels read items only from view_item / add_to_cart / purchase).
  Rows stored before the deploy keep the old shape until they are archived.

## 2026-12-05 - Landing page saved in our DB, blog reading and blog product blocks tracked (branch `feat/blog-tracking`)

GA4 and Meta get nothing new for the landing page (no double count); they do get the new blog events below.

- **Landing `page_view` in our DB:** `RouteTracker` (`client/src/App.jsx`) used to skip the first page of a visit
  because the Google tag and the Meta pixel base code already count it. So our `events` collection never had the
  page a visitor landed on: a one-page visit (most Google blog visits) had no `page_view` at all. Now the first page
  calls `trackPageView({ landing: true })`, which writes `page_view` with `properties.landing: true` to our DB only
  (no gtag, no pixel). Later navigations are unchanged. Effect in Admin from the deploy day: page views, "Total
  Visitors", top pages, exit pages and campaign visitors go up (they were missing every landing page); landing
  pages can be read with `eventName: "page_view", "properties.landing": true`.
- **`blog_read`** `{ blog_slug, percent }` (GA4 + our DB): the reader scrolled past 25 / 50 / 75 / 100 % of the
  story text (`[data-blog-prose]`), once per step per page view (`client/src/pages/blog/BlogTracker.jsx`).
- **Blog product blocks seen:** `view_item_list` with `item_list_id: blog_<slug>` and `placement`
  `strip` (mobile row under the intro) | `sidebar` (desktop) | `endcard` (end of story) | `shop` (grid at the
  bottom), once per block when it reaches the upper three quarters of the screen. Blocks hidden by CSS never
  fire. Our DB keeps `placement` in the slim list shape (`slimListProperties`).
- **Blog clicks** (`select_item`, `item_list_id: blog_<slug>`) now carry the same `placement`, plus `sticky`
  (the mobile bar at the bottom, always on screen, so it has no "seen" event).
- Funnel per blog: landing `page_view` (path `/blog/<slug>`) → `blog_read` depth → `view_item_list` by placement →
  `select_item` by placement → `view_item` → order (order `attribution` keeps the blog as landing page).
- GA4: `placement`, `blog_slug` and `percent` need to be registered as custom dimensions to show in reports.

## 2026-12-08 - Pincode check back on the product page + in the cart, and checkout diagnostics (branch `feat/pincode-checker-events`)

Why: the product-page "Check delivery" box was commented out (since 2026-07), so `delivery_check` only came from
`/checkout` (buyers). And checkout could not say where people leave: 342 of 380 FAILED Katana orders (7 Nov - 8 Dec)
were `PAYMENT_TIMEOUT` ("auto-cancelled after 30 mins of inactivity"), i.e. the customer never finished paying, and
there was no event telling "never opened the payment window" from "opened it and left".

GA4 and Meta get nothing new from any of this (our DB only), so no double count and no ad-account change.

- **Pincode check (product page + cart drawer):** new `client/src/component/PincodeCheck.jsx`, same shipping-rate call
  as checkout (so "serviceable" matches checkout). It shows the courier's estimate with our buffer
  (`client/src/utils/deliveryEta.js`: courier "N Days" -> `[N+1, N+3]` days). The flat-rate fallback text
  ("24-48 hours") is not an estimate: then no date is shown. The shipping charge is not shown (free-shipping offers
  decide it; cart/checkout show it). The last pincode is kept in localStorage `un_delivery_pin` to prefill.
  Why the buffer: courier estimates run ~2 days short of what Katana customers got (median from shipping booking:
  Delhi/Haryana 2.4-2.8, UP 4, Maharashtra/Karnataka 5.7-5.9, Tamil Nadu 6.6, Kerala 8.7).
- **`delivery_check`** now also carries `source` (`pdp` | `cart` | `checkout`; older events have none) and `eta_days`
  (the courier's own number, before the buffer). The admin "after the cart" drop-off still counts it only on
  `/checkout` (`eventSummary.service.js`), so PDP/cart checks do not move that report.
- **New events (our DB only):**
  - `pincode_lookup` `{ pincode, city, state, status, source }`: address form resolved a pincode (India Post).
    `status`: `success` | `not_found` | `error`.
  - `address_saved` `{ pincode, city, state, address_type, is_guest }` / `address_save_failed` `{ pincode, error_type, is_guest }`.
  - `checkout_step_error` `{ step, step_label, error_type, field_name, is_guest }`: contact / address step did not advance.
  - `payment_modal_opened` `{ order_id, value, payment_method }`: the Razorpay window opened. Denominator for
    "opened but never paid".
  - `order_creation_failed` `{ error_type, payment_method, value, is_guest }`: order / payment init rejected before the window opened.
  - `payment_retry` `{ previous_error, payment_method }`: pressed pay again after a failure.
  - `payment_verification` `{ order_id, status, verification_attempts }`: `/payment-processing` polling;
    `status` = `started` | `verified` | `failed` | `cancelled` | `timeout`.
  - `shipping_calc_failed` `{ pincode, error_reason }`: checkout's rate call failed.
- Reading it: abandoned-at-payment = `begin_checkout` -> `add_payment_info` -> `order_created`, then split by
  `payment_modal_opened` (never opened = our side / customer hesitated; opened + `payment_modal_dismissed` or no
  event = left in the window; `payment_failed` = gateway error).
- GA4: not sent, nothing to register.
- Free text (`error_type`, `error_reason`, `previous_error`, city, state) is cut at 100 characters and carries no
  name, email or phone.

### Order-confirmed survey: "where did you hear about us" + birthday (same branch)

- **What:** an optional card on `/order-confirm/:orderId` for guests and signed-in customers
  (`client/src/component/PostPurchaseSurvey.jsx`). Source chips (instagram, facebook, youtube, google, friend,
  whatsapp, other) and a birthday date with a consent tick ("send me a birthday wish and offers"). Skip hides it on
  that device (`localStorage un_survey_<orderId>`).
- **Server:** `POST /order-survey/:orderId` (public, rate-limited 30/h/IP, Joi-validated). The order must be paid;
  name / email / mobile are copied from the Order, never from the request. Saved in the new collection `ordersurveys`
  (`model/orderSurvey.model.js`, one row per order). `users` and `orders` get no new fields (they are shared with the
  admin API).
- **Birthday rules (`utils/orderSurvey.util.js`):** `YYYY-MM-DD`, a real date, age 10-90, and only with
  `marketingConsent: true` (the server refuses a birthday without the tick). Stored with `ageAtOrder` and `ageGroup`
  (`under_18`, `18-24`, `25-34`, `35-44`, `45-54`, `55+`). The birthday is never logged.
- **Events (our DB only):** `post_purchase_survey` `{ order_id, source, has_birthday, age_group }` and
  `post_purchase_survey_skipped` `{ order_id }`. The birthday itself is never sent to analytics.
- **Not built yet:** an admin screen for the answers and any birthday message. When built: only rows with
  `marketingConsent: true`, and honour deletion requests.

## 2026-12-08 (later) - Default delivery range, saved-pincode auto-check, checkout add-ons (same branch)

- **Delivery range without a pincode:** `PincodeCheck` now always shows "Usually delivered in 3-7 days. Enter your pincode for
  your exact date." until a pincode answers (`DEFAULT_ETA_TEXT` in `client/src/utils/deliveryEta.js`; from Katana deliveries Oct-Dec 2026:
  NCR/UP/Punjab 2.4-4 days, other big states 5-6.6). A flat-rate fallback answer (no real estimate) keeps this default instead of a date.
- **Saved pincode:** the last checked pincode (`localStorage un_delivery_pin`) is checked once on load (10-minute in-memory cache per
  pincode) so the exact window shows at once. Those checks are recorded as `delivery_check` with `source` `pdp_saved` / `cart_saved`
  (never plain `pdp` / `cart`, so they are not read as a shopper action); a failed automatic check shows no error to the shopper.
- **Checkout add-ons:** `CheckoutAddOns` on the "How would you like to pay?" screen lists up to 3 cheap (<= Rs 600), in-stock products from
  the admin's "You may also like" list of the cart's dearest item, not already in the cart (`client/src/utils/checkoutAddOns.js`). Normal
  price, no offer implied. Add uses the product page's cart calls (signed-in: `POST user/cart/add` + cart refetch; guest: local cart),
  so totals, shipping and offers re-quote like any cart change. Events (our DB + GA4 as for any list/add): `view_item_list`
  `item_list_id: checkout_addons`, `placement: checkout_pay_choice`, and `add_to_cart` `placement: checkout_addon`.
  A recommended product that is itself inside a live promotion is not excluded: the server prices it with the usual rules.

## 2026-12-08 (checkout money safety) - Magic coupon rule, Magic paid-amount alert, charge-mismatch log (same branch)

Found by an audit of the discount logic (nothing here changes what a normal checkout charges):

- **Magic: coupon vs "does not combine with coupons" promotions.** A promotion with `combinesWithCoupons:false` (and no
  `linkedCouponCode`) is dropped by the engine when a coupon is applied. A Magic order cannot drop it (it is already in the line
  items), and the Razorpay modal let a coupon stack on top. Now `magicApplyPromotionController` refuses the coupon
  (`failure_code: REQUIREMENT_NOT_MET`, "<code> can't be used together with <offer>, which is already on your order") and
  `magicGetPromotionsController` returns no coupon list for such an order. The promotions are found from `order.appliedPromotions`
  (`findCouponBlockingPromotion` in `utils/magicPromotions.util.js`; current flags, even if the offer has ended). Orders without such
  a promotion, and old orders with no `appliedPromotions`, behave exactly as before; any lookup problem means "no block".
  To let one customer have both: set that promotion's `combinesWithCoupons` to true in the admin and give the coupon only to them
  (TARGETED coupon); do not use `linkedCouponCode` for Magic (it does not work there).
- **Magic paid-amount check (alert only).** In `fulfilCapturedPayment` (Magic orders, first sync while the order is unpaid) the amount
  Razorpay says was paid is compared with `amount at create + shipping fee - Razorpay promotion` (`utils/magicPaidAmount.util.js`).
  More than Rs 1 of difference either way sends one message to the same alert channel as 500 errors (`sendAlert`, Zoho Cliq) and logs it.
  It never changes the order or the payment, never throws into the webhook and never waits for the alert; one alert per Razorpay
  order (in-memory, per server process). "Paid LESS" can also mean a coupon applied inside Magic that Razorpay did not echo back.
- **`charge_mismatch` (log only, client).** Before the Razorpay window opens, checkout compares what the server asked Razorpay to charge with
  what the page showed, per path (`client/src/utils/chargeCheck.js`: Magic = total minus the shipping shown because Razorpay adds shipping
  itself; COD = the advance; prepaid = whole total). More than Rs 1 sends `charge_mismatch` `{ order_id, path, shown, charged, diff }` to our DB.
  The shopper sees nothing and the payment is never blocked or delayed. Purpose: measure how often it happens for 1-2 weeks before any
  customer prompt is built.
- Not done on purpose: reserving a coupon at order creation (single-use / per-user / total-use limits are still counted only when paid),
  and a customer-facing confirm on a total change.
