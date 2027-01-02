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

### Blog post look and seasonal rules (2026-12-25)
Every `/blog/:slug` post now renders with one clean layout, `client/src/pages/blog/BlogStory.jsx` (midnight +
gold hero, plain sans-serif text, white product cards). The old "Japan journal" style (washi paper, kanji labels,
seal, Japanese web fonts) is gone. Same SEO head, JSON-LD, product zones and tracking (`data-blog-prose`,
`data-blog-zone`, `select_item` placements) as before. Only the words and links change, from
`storyTheme(post)` in `client/src/pages/blog/blogTheme.js` (slug, tags and the API's `series`; no new DB field):
- **New Year posts** (tag `new year` or slug starting `new-year`): "New Year 2027" label, chip row and "Keep
  reading" block linking the 8 New Year posts (`NEW_YEAR_POSTS`), "In Delhi NCR? Ask about today" WhatsApp
  button (`BLOG-NY`).
- **Gift posts** (gift / christmas slug or tags): "Shop by budget" chips to the 4 budget guides.
- **Secret Santa posts:** in season (1 to 25 Dec, India time) they also get the urgent-NCR WhatsApp button
  (`BLOG-SANTA`). From 26 Dec to 30 Nov they stay live and in the sitemap (Google keeps the ranking for next
  December), but a top banner links to `/blog/new-year-gift-ideas-india`, the WhatsApp button is hidden, and
  `/blog` does not list them (`hiddenFromList`). From 1 Dec they come back automatically.
- **Normal stories** (anime, figures, cars, desk): kicker "<Series> · UrbanNook Journal" and links to
  `/category/<series>` and `/blog#<series>` when the API gives a `series`.

### WhatsApp source tag and pincode checks (2026-12-25)
- **Where a chat came from:** every website WhatsApp button adds a last line `Ref: <CODE>` to the typed message
  (`WA_SOURCE` in `client/src/utils/contactHelper.js`): `HELP` (Help widget), `SUPPORT` (support page),
  `CHK-HELP` (checkout help line), `SAMEDAY-PDP` / `SAMEDAY-CHK` (Delhi NCR same-day box), `PDP-Q` (product
  question), `PIN-PDP` / `PIN-CHK` (pincode or shipping problem), `BLOG-SANTA`, `BLOG-NY`, `STALL`, `SOCIAL`.
  New button = new code there. The shopper can delete the line, so treat it as a hint, not a guarantee.
- **`delivery_check`** now has `placement` (`pdp` | `checkout`). Checkout failures were not recorded before this
  change; they now are, with `error_reason`. "Not serviceable" is only the API's `PINCODE_NOT_SERVICEABLE`
  (no courier); any other error shows "Try again" and never "not available". Both cases offer "Ask on WhatsApp".
- **Shipping rate check:** 3 tries × 8 s (was 5 × 15 s ≈ 90 s, which could time out at the proxy and look like an
  unserviceable pincode). After that the static-rate fallback applies, as before.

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

## 2026-12-14 - Scheduled blog posts (branch `feat/blog-scheduled-publish`)

- A blog post counts as live only when `status: "published"` **and** `publishedAt <= now`
  (`server/src/modules/content/blog.service.js`, `live()`). Admin → Blog can give a post a future
  `publishedAt`; until then the list, the post page API, the nightly SSG pages and the sitemap leave it out.
- Timing: the API cache is 10 min, so a post shows on the site up to ~10 min after its time (the page is
  rendered client-side until the next build). The nightly client build (21:30 IST) renders its SEO page and
  adds it to the sitemap, so schedule posts for before 21:30 IST.
- Why: new posts go out one or two a week at varied times instead of in bulk.
- Test: `server/src/__tests__/e2e/blog.routes.test.js` ("hides scheduled posts").
## 2026-12-15 - `/rewards` page removed, URL now answers a real 404 (storefront)

`/rewards` was a dead page: no link to it anywhere on the site, and the page
itself showed hardcoded fake data (2,450 points, "Gold" member status, a 2024
points history) with a Redeem button that only wrote to the console. It was
never in `sitemap.xml` and was never prerendered - `STATIC_PAGES`
(`client/scripts/ssg.mjs`) never listed it - but it was reachable, had a
`SEOHead` title/description and no `noIndex`, so anyone with the URL (and any
crawler that found it) got an indexable page promising a loyalty programme we
do not run.

What changed:
- The page, its route, its lazy export / preload entry and its SSR prefetch
  entry are gone (`client/src/pages/info/RewardsPage.jsx`,
  `client/src/store/AppRoutes.jsx`, `client/src/pages/index.js`,
  `client/src/entry-server.jsx`). `/rewards` now falls through to the catch-all
  not-found page, which is `noindex, nofollow`.
- `rewards` removed from `APP_ROUTES` in
  `infra/cloudflare/urbannook-s3-proxy-prod.js`. Without this the worker would
  still have matched `/rewards` as a known app route and answered **200** with
  the SPA shell - a soft 404, worse than before. It now falls to
  `ssg/__404/index.html` with a real **HTTP 404**, sent `no-store`.
- Stale row dropped from `ANALYTICS_TRACKING_SPEC.md` (`view_rewards` /
  `redeem_reward_attempted` pointed at the deleted file). Neither event was
  ever implemented, so no live tracking changes and no GA4 report moves.

No sitemap change (it was never in it) and no redirect. There is no page that
does what `/rewards` claimed to do: the offers page is coupons and promotions,
not a points-and-tiers loyalty programme, so a 301 to it would be an irrelevant
redirect that Google treats as a soft 404 anyway - and it would keep a promise
alive that we cannot honour. 404 is the truthful signal.

For the SEO owner:
- After the next prod deploy, confirm `curl -sI https://www.urbannook.in/rewards`
  returns `HTTP/2 404`.
- Watch Search Console -> Pages -> "Not found (404)". If `/rewards` shows real
  impressions or external inbound links, say so and we can reconsider a 301;
  otherwise let it drop out of the index on its own.
- The home page still says "Our referral rewards are launching soon"
  (`client/src/pages/home/HomePage.jsx`). That is a share CTA, not a link to
  `/rewards`, and it was left untouched.

## 2026-12-15 - Header search understands nicknames, franchises and typos (storefront)

The header search matched typed words literally against a card's name, type and
category. Anything a shopper calls by another name found nothing: "roronoa",
"demon slayer", "solo leveling", "sword", and every typo ("narutp", "zenitsy").
Those were real zeroes, visible in Admin -> Analytics -> Searches -> "only
missing".

What it does now (`client/src/utils/searchQuery.js`, `productSearch.js`):
- **Rewrites** the query first: `roronoa` -> `zoro`, `solo leveling` ->
  `sung jinwoo`, `sword`/`talwar` -> `katana`, `penstand` -> `pen stand`,
  `gta6` -> `gta 6`, `dbz` -> the Dragon Ball franchise, and so on.
- **Matches in four bands**, best first: the card's own name, anything on the
  card, the card's franchise, then one typo per word. The typo pass runs only
  when the first three found nothing, so a correct spelling is never diluted.
- **Franchise vs character:** `demon slayer` returns every Demon Slayer item;
  `zenitsu` still returns only the Zenitsu ones. Which series a card belongs to
  is the variant's saved Series field (never guessed from names); the franchise
  *nicknames* live in `FRANCHISE_TERMS` in `searchQuery.js`. Never list character
  names there, or one character would return the whole franchise.
  For the same reason two games sharing one series bucket (Devil May Cry,
  Ghost of Tsushima) are rewrites to a character, not franchise terms.
- **Says what it searched for:** when the typed words were rewritten or
  corrected *and the typed wording appears nowhere on any matching card*, the
  status line reads
  `No match for "<typed>". Showing N results for "<spelling>".` - never a
  silent swap. A rewrite whose left side is real catalogue wording says
  nothing, because there is nothing to report: `ledkatana` is the sub-category
  of those cards, so it just shows the count.

What this does to the numbers you watch:
- `POST /api/v2/search-terms` is unchanged, and so is what it stores. But the
  `results` it reports will now be **non-zero for terms that used to report 0**,
  so the "only missing" list on Analytics -> Searches should shrink. That is the
  change working, not data loss. Terms still showing 0 are genuine catalogue
  gaps worth reading as demand.
- The logged `term` is still exactly what the shopper typed, never the corrected
  spelling - so the list stays usable for finding the next rewrite to add.
- No GA4 or Meta event was added, removed or renamed. No new network call: the
  whole layer runs in the browser on the catalogue already loaded.

The typo pass can repair a word that belongs to a rewrite, not only one that
appears in a product name: the words on the left of every rewrite are part of
the vocabulary it corrects against, and after correcting it runs the query
through the rewrites a second time. That is what makes `solo levling` reach
`sung jinwoo` when "leveling" appears on no product. A word the catalogue
already knows is never "corrected", so `zoro katna` stays `zoro katana`.

A query is matched on its first six words (`MAX_WORDS`); anything past that is
dropped, which can only widen the result set, and the status line names the
words actually used - nobody searches a shop in seven words, and the cap keeps
the typo pass cheap however much text is pasted in.

Adding to it later: a nickname for ONE character, or a game title, is one line
in `PHRASE_REWRITES` / `WORD_ALIASES` in `searchQuery.js`. A name for a WHOLE
franchise goes in `FRANCHISE_TERMS` in the same file - never a character name,
that is what brings the one-character-returns-the-franchise bug back. A new
design in an existing franchise needs its Series set in Admin and nothing here.

---

## E. Search-result copy and sitelinks (proposal for the SEO owner, 2026-12-19)

**Nothing here was changed in `index.html` or `prerender.mjs`.** These are suggestions; the SEO owner decides.

### What the competitor result is
The "Urbano Fashion" result (title, "Limited Time Offers. Under 999 Store…", and four lines such as
"Buy 2 loose fit Jeans At ₹2299") is a **Google Ads result with sitelink assets**. Those lines are written in
Google Ads (Assets → Sitelinks, each with a title and two description lines). They are not on their website.
Organic results can also get sitelinks, but Google picks them by itself: they cannot be written, only encouraged
(clear top navigation, one page per topic, descriptive titles, enough brand searches).

### 1. Organic: home page title and description (today they are generic)
Now: `UrbanNook - Modern Lifestyle Store` and a description with a keyword list ("Shop modern, pen stand, 3d printed pen stand, minimal designs…").

Suggested (about 55 / 150 characters, only claims the site already makes):
- Title: `UrbanNook | Anime Katanas, LED Lamps & Desk Decor, Made in India`
- Description: `3D-printed anime katanas, brake caliper lamps, display stands and desk decor. Made in India, partial COD, free replacement if it arrives damaged.`

Same idea for the main categories (one unique title and description each, built from the real products):
- Katanas: `Anime Katanas: Wooden & LED, With Display Stands | UrbanNook`
- Lamps: `Brake Caliper Lamps & 3D-Printed Desk Lamps | UrbanNook`
- Stands and decor: `Katana Display Stands, Pen Stands & Desk Decor | UrbanNook`

### 2. Google Ads sitelinks (do in the Ads account; the copy is ready)
| Title (max 25) | Line 1 (max 35) | Line 2 (max 35) | Final URL |
|---|---|---|---|
| Anime Katana Collection | Wooden and LED katanas | Gift-ready, ships across India | /products/<katana id> |
| Brake Caliper Lamps | BMW, Porsche, Ferrari, Lamborghini | Desk lamps made in India | /products/<lamp id> |
| Katana Display Stands | Wall mount and floor stands | Show your katana properly | /products/<stand id> |
| Christmas Gift Offers | Combos and free gifts | Live until Christmas | /offers |
| Partial COD Available | Pay a small part now | Rest on delivery | /products |
| Free Replacement | If it arrives damaged | 100% happiness promise | /return-policy |

Check each claim against the live site before submitting (prices, "free gift" conditions, end date of the sale).

### 3. Things that help organic sitelinks and rich results (for information)
- Header and footer links to About, Contact, Track Order, Offers, each category: already present; keep their link text short and plain.
- `Organization` JSON-LD: add `sameAs` (Instagram, YouTube) and a contact point; `BreadcrumbList` on category and product pages.
- Google Merchant Center (account already exists): a clean product feed shows price, shipping and availability under the result; the free-shipping threshold and delivery time belong there too.
- Brand searches ("urbannook") grow with Instagram and YouTube reach; sitelinks usually appear only after that.

## 2026-12-20 - Support phone number removed from the site (storefront)

The support number (+91 91240 81005) is not reachable right now, so it is no longer shown or offered to shoppers.

- **Storefront:** no "Call" button on the checkout help line, no phone card on the Contact and Customer Support pages. One switch brings it all back: `SUPPORT_CALL_ENABLED` in `client/src/utils/contactHelper.js`.
- **`client/index.html` (structured data) - SEO owner, please review:** the Organization's `"telephone"` and the `ContactPoint` `"telephone"` were removed; the ContactPoint now carries the email (`urbanadmin@urbannook.in`) instead, which schema.org accepts. Put the phone back in both places when the number is live again.
- **Not touched:** WhatsApp links (support chat and the PDP "Chat on WhatsApp") stay; WhatsApp messaging runs through Gupshup.
- Also check any Google Business Profile / Merchant Center phone for the same number.

## 2026-12-27 - /gurgaon canopy page redesigned (storefront) - SEO owner, please review

`/gurgaon` is now the "UrbanNook Con" landing page for the 31 Dec 2026 canopy (Carlton Estate-1). Page side is done in `client/src/pages/events/GurgaonStallPage.jsx`: unique title and description, canonical, OG image (`/assets/gurgaon/og-gurgaon-canopy.jpg`), `Event`, `FAQPage` and `BreadcrumbList` JSON-LD, one H1, alt text on every photo.

- **URGENT, found live on 27 Dec:** `/gurgaon` returned HTTP **404** in production (the worker only gives 200 to prerendered pages and the `APP_ROUTES` list), so Google would not index it. Fixed by adding it to `STATIC_PAGES` (done in the working copy, needs the next prod deploy; check `curl -I https://www.urbannook.in/gurgaon` returns 200 and the sitemap lists it). Same 404 exists today for `/offers` and `/track-order` (client-only routes not in `APP_ROUTES`): SEO owner to decide if they should be indexable.
- Original note: `/gurgaon` was not in `STATIC_PAGES` in `client/scripts/ssg.mjs`, so it is neither prerendered nor in `sitemap.xml`. Add `['/gurgaon', 0.7]` (the page already works as a client-rendered route, but crawlers and link previews do better with the prerendered HTML).
- After the event (1 Jan 2027): keep the page (the countdown switches to "wrapped up" by itself) or 301 it to `/products`; the `Event` JSON-LD should be removed or updated when the next date is known.
- Starting prices in the "loot table" are written in the page file (as of 27 Dec 2026); update them if prices change.

## 2027-01-01 - Product page errors, order pages, image alt text, first-card images (storefront)

- **Product page on an API error:** only a real missing product (API 404, or an empty answer) shows "Product not found" with `noindex` and HTTP 404. A passing API error (network, 5xx, timeout) now shows "Unable to load this product" with a Retry button, **no** `noindex`, and HTTP **503** from the renderer, so Google retries instead of dropping a live product (same rule as blog posts since Dec 2026). `client/src/pages/shop/ProductDetailPage.jsx`.
- **`/orders/<id>`** is now in the Worker's `APP_ROUTES` (`infra/cloudflare/urbannook-s3-proxy-prod.js`): it gets the SPA shell with HTTP 200 instead of the rendered 404 page and a "Page not found" flash. The page stays `noindex` (account page).
- **Product gallery thumbnails** now carry the same alt text as the main photos ("<product or variant> - photo N") instead of an empty alt (`client/src/component/ImageCarousel.jsx`).
- **First product cards load first:** the first 2 cards on category pages, the Shop All grid and the first Shop All row on phones use `loading="eager"` + `fetchpriority="high"` (they are usually the LCP image); the rest stay lazy.
- **Google sign-in script loaded once:** `client/index.html` no longer injects `accounts.google.com/gsi/client` on window load; `GoogleOAuthProvider` (`@react-oauth/google`) already loads it, so it was downloaded and run twice. One Tap is unchanged.
- **Not changed, for the SEO owner:** `/products/<id>` is the variant chooser (shop grid, nav menu, "View all"), canonical to `/product/<id>`. Google indexes it separately anyway (seen for the cigarette lamp). A 301 to `/product/<id>` would remove that page for shoppers, so it needs a product decision first.

## 2027-01-02 - Shop pages: one "Category | Type | Series" switch (branch `feature/shop-browse-tabs`)

- **What changed:** Shop All and every `/category/*` page use one component (`client/src/component/ShopBrowse.jsx`) instead of different sideways-scrolling pill rows. Chips wrap; phones show the first 6, then "+N more".
- **Links:** all of them are still `<Link>`s in the HTML, including the tabs that are closed and the chips behind "+N more". Category, sub-category and series pages now link to each other on phones too; before, phones hid these links and the Anime page had none to other categories.
- **New links to a noindex page:** `/category/gaming` (2 items, still `noindex`) is now a chip, because the header already links to it.
- **Which tabs show:** Shop All: Category, Series. A category: Category, Type (its sub-categories), and Series only when its own products have one (Lamps, Gaming: none). There the Series tab narrows the page with `?series=` (before: Anime only). A series page: Category, Series.
- **Shop All opened from inside the site** draws the first cards and adds the rest on scroll; the prerendered HTML and a direct load still carry every card.
- **Category pages read `GET /api/v2/categories/<slug>`** instead of v1 (same products, fewer fields).
- **Not changed:** URLs, canonicals, titles, `noindex` on `?sub=` / `?series=` views, structured data, events. The open tab is client state, never a URL param.
