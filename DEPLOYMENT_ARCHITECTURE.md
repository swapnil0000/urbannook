# UrbanNook — Deployment & Release Architecture

> **Status of this document:** living spec, started 2026-09-26.
> Sections are marked **✅ Live**, **🚧 In progress** or **📋 Planned**. Do not assume a
> 📋 part exists — check the status table in [§9](#9-rollout-status).
>
> **This is the canonical copy.** The admin repo (`urbannook-admin`) points here.
> Any change to how code reaches production must update this file in the same PR.
>
> **New to the system or debugging an incident?** Start with the **System Guide** — the plain-
> language map of every part, how admin and storefront connect, how long each kind of change takes
> to show up (caches), and first steps per symptom. It is shown in the admin panel
> (Admin → **System Guide**) and lives in the admin repo at `client/src/content/system-guide.md`.
> This document is the deploy spec and rules; keep both in step when either changes.

---

## 0. Rules for anyone changing this system (humans and AI agents)

### Product-level PDP display settings

The Admin product editor saves optional `pdpDisplay` settings in the existing Product document. The storefront reads the settings from its existing product-detail response; no additional storefront request, collection, cache tier, or TTL is introduced. Missing settings preserve existing optional section visibility except comparison, which is opt-in for all products to avoid inventing a table on unrelated products. Comparison rows come from product-specific Admin content or, when empty, the product's existing specifications with the alternatives marked "Varies"; no product name or ID selects a template. Variant selection, price, stock, product identity, and purchase controls remain mandatory. Optional lower sections can be reordered; the visible heading can be overridden without copying product data. The FAQ JSON-LD is omitted when the visible FAQ section is disabled. Product-detail API cache remains 10 minutes and an open client's RTK product cache remains up to 5 minutes, so Admin saves are not instant on an already-open storefront. The Admin draft preview uses a read-only iframe and an in-memory message to the actual storefront PDP; it does not publish draft data. The preview marker is a URL fragment (never sent to the server) and the preview renderer forces noindex. Deploy Admin and storefront changes together through the existing reviewed-main/Jenkins release process; no deploy, secret, asset, or Cloudflare rule changes are required.

The PDP uses one purchase presentation: the revised title, rating, price, design selector, and purchase hierarchy with consistent 4px box corners and 1px control borders. The old client-only design flag and legacy markup were removed. The PDP stylesheet loads with the initial client CSS so server-rendered content is styled before hydration. The offer preview initially shows one real promotion and exposes the remaining offers on request. Product API, price calculation, checkout rules, cache TTLs, secrets, and SEO data are unchanged.

The PDP places compact 22px wishlist and share visuals over the gallery with 28×44px touch targets, hides its numeric image counter, and gives the purchase area a warm raised surface with offers before the purchase buttons. It adds no API request and does not change product, gallery, wishlist, checkout, analytics, cache, or SEO data.

The PDP type picker displays compact LED/Non-LED labels without visible stock text; unavailable types remain disabled and stock handling on the destination product is unchanged. The design selector uses compact content-width buttons and exposes scroll arrows on mobile and desktop when more designs lie offscreen. This is client presentation only, with no cache, API, or SEO change.

Ordinary Shop All, category/collection, variant-list, related-product, blog-product, and homepage product cards share `ShopProductCard` presentation: a fixed square image frame with ratio-aware fit, title, selling price, and applicable MRP/discount. Portrait and square studio photos fill the frame; wide images stay contained so long products keep both ends visible. Image fit is chosen from the already-loaded image's intrinsic dimensions with no extra request or React render. Listing badges, wishlist controls and offer copy are absent from these cards; Shop All, category and variant-list cards show a compact stock pill in the title/details area, never over the image; the PDP wishlist, promotions, and stock restrictions remain. Listing pages use compact spacing and one wrapped *Category | Type | Series* switch (`ShopBrowse.jsx`). Since card offer badges were removed, Shop All/category and variant-list views no longer fetch promotion data solely for card decoration; product, category, filters, sort, URLs, analytics and SEO data are unchanged. The floating Help button is hidden on listing pages where it covered product photos; footer support links remain available. No new endpoint, cache tier, TTL, secret, or deploy rule is introduced.
The shared header uses its compact navigation below 1024px to prevent tablet-width overflow; its routes and menu content are unchanged.
Category and variant listing headings no longer show a visible design-count line; Shop All also omits its visible subtitle. Category controls and listing filter chips use the same restrained 4px corners and Inter type as the PDP. Category item counts remain in the existing data, filters and SEO copy. The visible Shop All subtitle is absent from prerendered HTML; its SEO metadata remains unchanged.

### Page Display image curation

Admin → Page Display reuses the existing product update and hero-banner save APIs. Optional `pdpDisplay.media` references select Look closer images independently per variant and approved customer-review photos independently per product. Missing arrays keep the existing automatic order; saved arrays select only their listed images. The main product gallery and review records are unchanged. Homepage `herobanners.display` stores independent image references for collection tiles, bestseller cards, the small-catalog collection, festive price drops, and the customer photo wall. The existing hero/banner and promotion editors remain their source of truth. The storefront uses its existing product, hero-banner, and photo-review requests; no new shopper endpoint, polling, cache tier, upload location, or TTL is added. Admin saves validate image ownership and review approval. Hidden or deleted reviews are excluded by the existing approved-review queries. Product changes follow the 10-minute product cache; homepage hero display follows the existing 60-second response cache plus the open-tab cache. Releases still follow reviewed PRs and Jenkins.

### Account order history and verified guest claims

Order history uses the authenticated `userId` only; a supplied email is ignored.
Checkout email changes therefore cannot hide an account's own orders. The client
keys its history cache by account ID (email fallback for older login sessions),
skips unauthenticated fetches, and refetches when the page opens; cache TTLs do not change.

When the captured-payment handler atomically marks a guest order PAID, it also
stores normalized gateway `payment.contact` as `payment.guestClaimContact`, only
for a captured payment with the matching Razorpay order ID. The field has a sparse
index and is never populated from request-body or delivery-recipient phone numbers.
On an authenticated history request, the server can claim still-unlinked `guest_`
orders with this contact for an account with a matching WhatsApp `verifiedMobile`.
Duplicate-phone identities, suspended/unverified accounts, already-owned orders,
and orders without captured-payment evidence are excluded. Captured orders may
also be confirmed, processing, shipped, delivered or cancelled by the first login.

Claiming atomically changes only ownership plus timestamps/audit metadata;
`guestAccountClaim.previousUserId` and `claimedAt` preserve its provenance.
Order email, guest flag, prices, invoices, stock and fulfilment remain unchanged;
no payment or notification side effects are replayed. Failed claims do not prevent
already-owned orders from loading. Login before payment is supported by retrying
on the next history request. Existing guest email-account creation is unchanged.
Older orphan orders without the new gateway-contact field require individual
support verification; there is no automatic historical backfill or account merge.
Deploy through the existing reviewed-main/Jenkins flow; no secrets or TTL changes.

### Promotion display and checkout

Admin writes promotions to the shared `promotions` collection. The storefront
display API reads the configured condition product IDs and reward target IDs;
checkout independently evaluates the same rules when calculating the charge.
For a product discount whose condition is met but whose configured reward
product or variant is absent from the cart, display marks the reward target
pending and the cart sheet may offer that exact available target. The offer is
shown as applied only after an eligible target is in the cart. Product IDs,
variant SKUs, and discount values come from the promotion document.
The sheet opens only after a successful cart add signal and a display API
check that the add advanced the saved condition. Cart restoration and unrelated
cart changes do not open it. The display API resolves only published, in-stock
products and eligible variants; checkout remains the charging authority.
The recommendation sheet slides up from the bottom at all viewport widths.
The cart and checkout display APIs also return a catalog-price preview using
the same promotion discount candidates and shared quantity budgets as order
creation. The storefront shows crossed-out original prices and reduced line
totals when the preview has savings; order creation remains the final price
authority.
The customer-facing promotion sheet shows the saved offer's progress and
eligible catalog variants, then celebrates only a new API-confirmed applied
state. Applied product discounts appear as compact receipt rows in cart and
checkout with per-promotion savings from the display price preview. The UI
uses existing brand tokens and respects reduced-motion preferences.

### Storefront product demand signals

The product-list and category-details APIs derive sales counts from order
items for products in the requested result. Only orders in PAID, CONFIRMED, PROCESSING, SHIPPED, or
DELIVERED status count. It returns all-time and 30-day counts for the existing
"Most bought"/"Trending" sort signals, plus an exact 7-day unit count per
product and variant. These counts drive sorting only: product cards show no
tag or demand pills (no Bestseller/Trending/New/"Most bought" chip and no
"% OFF" pill on the photo); a card's only photo pill is "Sold out". Ranking uses the current
filter results, so availability, price, category, and type filters all apply
together. Counts
measure units sold, not distinct customers, and exclude free gift lines. These
values are read-only aggregates over orders and are served by the existing
10-minute product API cache; product documents and cache TTLs are unchanged.

Read this before touching deploy scripts, CI/CD config, the prod server, `ecosystem.config.cjs`,
env loading, or the admin "Releases" feature.

**MUST — never break these:**

1. **Every production deploy produces a release artifact** (`.tar.gz`) that is stored
   **off the server** (S3) *before* the server switches to it. No artifact → no deploy.
2. **Artifacts never contain secrets.** No `.env*`, no keys. Secrets live only in
   `shared/` on the server (later: Infisical).
3. **A release folder is never edited after it is created.** Fixes go out as a new release.
4. **Switching releases is only done by moving the `current` symlink** + restarting pm2.
   Never deploy by overwriting files inside the live folder.
5. **Keep at least the last 5 releases on the server** and the last 30 days of artifacts in S3.
6. **Rollback must work when the prod server's app is down.** Anything that controls
   deploys/rollbacks (CI, admin panel) must run *outside* the prod EC2.
7. **The admin panel can only trigger fixed, named actions** (deploy release X, roll back to
   release X) through the `UrbanNook-Deploy` SSM document. It must never be able to run an
   arbitrary shell command on prod.
8. **Do not run more than one app instance (pm2 cluster mode) on prod** until the items in
   [§8](#8-known-limitations) (in-memory CSRF store, cron jobs) are fixed. Two instances will
   break cart/checkout.
9. **Manual access (SSH / AWS console) must always remain possible** as the last-resort path
   ("break-glass"). No change may remove it.
10. **User/admin uploads never go into a website (frontend) bucket.** Frontend deploys run
    `aws s3 sync --delete`, which wipes anything not in the build. This already destroyed
    keychain photos and NFC photos (found 2026-09-26). All uploads go to
    `urbannook-assets-storage` (served via CloudFront `assets-prod.urbannook.in` (§2.3) /
    Cloudflare Worker `assets-staging.urbannook.in`).
11. **When checking that a file exists, check the content type, not just HTTP 200.** The website
    CDN answers missing files with the SPA `index.html` and status 200.

**If your change needs to break one of these rules**, don't work around it — update this
document in the same PR, explain why, and get it reviewed.

**Adding something new** (a new service, a new step in the pipeline, a new admin action):
add it to the relevant section and to the status table in §9.

---

## 1. In plain words (for non-technical readers)

Think of every update to the website as a **sealed box**.

- Every time we release an update, we pack the whole backend into a box (a zip file), give it
  a number (`release 007`), and put **one copy in a safe place outside the server** (Amazon S3).
- The server keeps the last few boxes side by side. A signboard called **`current`** points
  at the box that is live right now.
- **Going live** = pointing the signboard at the new box.
- **Undoing a bad update** = pointing the signboard back at the previous box. Takes seconds.
- If the server itself dies, we take a box from the safe place, put it on a new server, and
  we are back.
- Passwords and keys are **never** inside the boxes. They are kept separately and plugged in
  at start-up.

And from the admin panel, a super-admin will be able to see all boxes, see which one is live,
and switch back to an older one with approval — without needing an engineer at a terminal.

### What problems this solves

| Before | After |
|---|---|
| No rollback. A bad deploy stays live until someone fixes the code. | Roll back to any of the last releases in seconds. |
| Deploy overwrites live files; a failed deploy leaves a half-updated server. | New code goes into a new folder; live only switches when it's complete. |
| If the EC2 dies, recovery means rebuilding from git and hoping it matches prod. | Exact copy of every release is in S3; restore on any server. |
| Only an engineer with SSH access can recover prod. | Super-admins can roll back from the admin panel (with approval + audit log). |
| Secrets copied around in files and CI settings. | One secrets location on the server, later centralised in Infisical. |
| Nobody can tell what version is running. | Every release has a number, date and git commit, visible in admin. |

---

## 2. System overview

```
                         ┌─────────────────────────────────────────┐
  Developer ──push──►    │ CI/CD  (Jenkins on staging EC2)         │
                         └───────┬───────────────────────┬─────────┘
                                 │ client                │ server
                                 ▼                       ▼
                  S3 (frontend) + CF Worker      1. build artifact  server-<release>.tar.gz
                  → customers' browsers          2. upload to S3 artifacts bucket   (rule 1)
                                                 3. scp to prod, extract, switch `current`
                                                                 │
  Admin panel                                                    ▼
  Vercel (UI) ──► Render (admin API) ──SSM "UrbanNook-Deploy"──► Prod EC2
                         │                                        /home/ubuntu/urbannook-prod/
                         └──► S3 artifacts (list / upload)          releases/001, 002, …
                                                                    shared/.env.production
                                                                    current → releases/00N
                                                                    artifacts/ (local zips)
                                                                    pm2 → current/src/server.js
                                                                           │
                                                                           ▼
                                                                        MongoDB
```

Components and where they run:

| Component | Runs on | Notes |
|---|---|---|
| Storefront frontend | S3 `urbannook-prod-frontend`. Pages (HTML) served by Cloudflare Worker `urbannook-s3-proxy-prod`; hashed build files (`assets/*`) by `static.urbannook.in` (CloudFront + OAC, no Worker) when the build sets `VITE_STATIC_BASE` (§2.2) | Built by Jenkins, static files — including every public page rendered at build time (§2.1). Client releases are stored and rolled back as `client-<release>.tar.gz`. |
| Storefront API | **Prod EC2** (pm2, fork mode, 1 instance) | The thing this document protects. |
| Admin frontend | Vercel | Independent of prod EC2. |
| Admin API | Render | Independent of prod EC2 → can roll prod back even when prod is down. |
| Staging | Separate EC2, auto-stops at 22:00, started from admin | No real traffic. Runs the storefront API as **systemd** `urbannook-server.service` (not pm2): `infisical run --env=staging --projectId=80b13bde-… --path=/user/server -- node src/server.js`. Restart with `sudo systemctl restart urbannook-server` — secrets are only read at start. Also runs `jenkins.service` + `jenkins-agent-staging.service`. |
| Artifacts | S3 bucket (versioning ON) 📋 | Off-server copies of every release. |


### 2.1 How a website page is served (build-time rendering, "SSG")

There is **no server rendering at request time** and no extra process on the prod EC2.

1. `npm run build:prod` (Jenkins, nightly and on every client deploy) = `vite build` + `vite build --ssr`
   (`dist-ssr/`, build-only, not uploaded) + `client/scripts/ssg.mjs`. The script reads the live API
   (`VITE_API_BASE_URL`: products, categories, Admin → SEO Pages) and renders every public page with the
   real React app (`client/src/entry-server.jsx`) into `dist-prerender/ssg/<path>/index.html`: home,
   `/products`, `/category/<slug>`, `/product/<id>`, `/product/<id>/<sku>`, `/blog`, `/blog/<slug>` (published posts
   from Admin → Blog; a post with a future `publishedAt` is **scheduled**: `GET /blog` and `GET /blog/<slug>` hide it until that time, so it is rendered and added to the sitemap by the first build after it — schedule for before 21:30 IST to be in that night's build), static pages and `__404`.
   `/offers` is one of the static pages: it is rendered with the live offers list (`GET /v2/home/offers`) of that build, so Google sees the offers; the browser refetches the list on load (`refetchOnMountOrArgChange`), so a shopper never sees an offer that ended after the build. It is also in the Worker's `APP_ROUTES`, so it still opens (SPA shell, HTTP 200) if the rendered page is missing.
   It also writes `sitemap.xml` (only pages that rendered; non-indexable categories left out) and
   `llms.txt`. The sitemap lists product pages and, for products whose variants are different designs
   (categories Anime and Lamp: one katana per character, one lamp per car), each variant page
   `/product/<id>/<sku>` too — those are canonical to themselves; colour variants (Decor) stay canonical to
   `/product/<id>` (`DESIGN_CATEGORIES` in `ssg.mjs` = `VARIANT_NOUN` in `ProductDetailPage.jsx`).
   `/category/<slug>` covers the product categories and the collection pages the API builds from variants
   (`server/src/modules/catalog/category.util.js` → `buildCollections`, franchise table in `modules/catalog/series.util.js`):
   `anime-katana` and one page per series: the variant's **Series** field set in Admin (`variantDetails.series`),
   never guessed from its name (known slugs: `demon-slayer`, `one-piece`, `naruto`, … `video-game-swords`);
   under 3 items they render but are noindex and stay out of the sitemap. Sub-category pages
   `/category/<cat>/<sub>` (only for categories with Admin → Categories → *Show subcategories on the website*
   on; `GET /categories` lists them under `subcategories`) are prerendered and listed the same way (3+ items).
   A sub added in admin between deploys works at once (the Worker serves the SPA for `/category/<cat>/<sub>`)
   and gets its prerendered page + sitemap entry on the next deploy. It never fails the build: a page that can't render, or the whole step when the API is
   down, falls back to the SPA shell.
2. `jenkins/scripts/upload-client.sh` syncs `dist-prerender/ssg/` → `s3://urbannook-prod-frontend/ssg/`
   with `--delete`, `text/html`, `no-cache` (same rule as `index.html`). An empty folder (API down, or a
   rollback to a release from before SSG) removes the old pages. Older releases' `product/*` pages are
   still uploaded and served for rollbacks.
3. The Worker (`infra/cloudflare/urbannook-s3-proxy-prod.js`, `resolvePage`) for a page URL (no file
   extension): `ssg/<path>/index.html` → older `product/*` page → SPA `index.html` for any known app route
   (checkout, account incl. `/orders/<id>`, `/offers`, a product added after the last build…) → otherwise `ssg/__404/index.html` with a
   real **HTTP 404**. It serves `/products/<id>` (the variant chooser, canonical to `/product/<id>`) and **301**s
   trailing slashes → no slash, `/product` → `/products`, and old policy URLs (`/terms` → `/terms-conditions`;
   `/cancellation-refund[-policy]`, `/shipping-policy` → `/return-policy`).
   `workers_dev = false`: the site is no longer reachable on `*.workers.dev`.
4. The browser hydrates the HTML (`client/src/main.jsx`, `window.__SSR__` + `__PRELOADED_STATE__`), so
   it doesn't fetch that page's data again.

Freshness: rendered pages are as fresh as the last client build (deploy or nightly 21:30 IST). Prices and
stock in the page update on hydration from the live API, so shoppers always see live values; crawlers see
the build-time values. `client/server.mjs` (runtime SSR) is for local preview only (`npm run dev:ssr`).

### 2.2 Worker request budget — static files never through a Worker

Every request that reaches a Worker route counts toward the Cloudflare Workers quota, even when the file
is cached (the Worker runs before the cache). On 2026-11-09 the Free plan limit (100k/day, resets 05:30 IST)
was used up and the site returned 429: every page view cost ~50 Worker runs (42 JS chunks, 7 fonts, CSS,
HTML) plus one per product image. Rule: **only pages (HTML) run the website Worker; build files and images do not.**

- `client/vite.config.js`: when `VITE_STATIC_BASE` is set (Infisical prod `/user/client`,
  `https://static.urbannook.in`), every `assets/*` URL in the build — script tags, lazy chunks, CSS,
  fonts inside CSS — points there. Unset = same origin, as before (staging, local, old releases).
- `static.urbannook.in` = CloudFront distribution, origin `urbannook-prod-frontend` path `assets/*` with
  Origin Access Control (bucket stays private), CORS for `https://www.urbannook.in` and
  `https://urbannook.in`. Cloudflare DNS: CNAME, DNS only.
- `jenkins/scripts/upload-client.sh` uploads the hashed files (`assets/js|fonts|images/*`, `assets/*.css`) with
  `immutable` and **never deletes** them, so tabs opened before a deploy and rolled-back releases still find their
  chunks. Fixed-name files from `client/public/assets/` (logos, hero images) keep the old rule (no immutable, deleted
  when removed). The bucket grows by a few MB per deploy (cents a year); optional later: an S3 lifecycle rule for
  hashed files older than the oldest kept client release.
- The prod smoke test fetches the bundle from the static host when `index.html` points there and fails without a
  CORS header.
- Turning it off: remove `VITE_STATIC_BASE` and deploy; the Worker still serves `/assets/*`.
- Target: ~1 Worker run per page view (check Worker metrics after each change to how files are served).

Browser-side caching (`client/public/sw.js`, production only): hashed build files are cache-first;
images from `assets-prod.urbannook.in` are stale-while-revalidate (last 60 kept). The image cache needs
the CORS header on `assets-prod.urbannook.in` (CloudFront response headers policy `SimpleCORS`, §2.3;
the Worker `infra/cloudflare/urbannook-assets-proxy-prod.js` sets the same header, `*`); the old
CloudFront image host (`d1dhs7xre1cv0d.cloudfront.net`) has none and isn't cached. HTML and API
responses are never intercepted.

### 2.3 Product images — `assets-prod.urbannook.in` is CloudFront, not a Worker (since 2026-12-12)

Why: on 2026-12-11 Cloudflare had its Indian edges (BOM, DEL, MAA, HYD, BLR) in maintenance and the
Free plan served Indian visitors from Paris (`colo=CDG`, check `https://www.urbannook.in/cdn-cgi/trace`).
Images took 4–7 s (a 1.7 MB PNG about 100 s) even with `CF-Cache-Status: HIT`, shop cards fell back to
the logo (`onError`) and orders dropped. The server, DB and Workers were healthy. Images now come from
AWS edges in India.

- `assets-prod.urbannook.in` = **DNS-only (grey cloud) CNAME** in Cloudflare DNS to
  `dumt5ry7qsl26.cloudfront.net`. CloudFront distribution `urbannook-assets-prod` (`EX59C2TGSQY96`),
  Free plan, origin = private bucket `urbannook-assets-storage` (ap-south-1) with Origin Access Control,
  cache policy `CachingOptimized`, response headers policy `SimpleCORS` (`Access-Control-Allow-Origin: *`),
  403 and 404 error caching TTL 0 (an image uploaded right after a miss shows at once), certificate
  `*.urbannook.in` in ACM us-east-1, the plan's included WAF protections on.
- The bucket policy has one statement per distribution (principal `cloudfront.amazonaws.com`,
  `s3:GetObject`, condition on the distribution ARN). Block Public Access stays ON. Both statements
  currently share the Sid `AllowCloudFrontServicePrincipal`: rename one before the next policy edit, S3
  rejects duplicate Sids on save. Uploads are unchanged (presigned URLs, IAM user, §0 rule 10).
- URL → key is still 1:1 (`/prod/products/<id>/product-images/<file>` → key `prod/products/...`). Nothing
  in the DB changed. CloudFront ignores query strings and keeps images in its cache; the browser cache
  rule `max-age=86400` that the Worker added is not set (Free plan has no custom headers policy), the
  service worker (`sw.js`) caches images as before.
- The Worker `urbannook-assets-proxy-prod` is still deployed (`workers.dev` address) as the **rollback
  path**, but its config has **no `routes`**: a `custom_domain` route would make `wrangler deploy` take the
  hostname back from CloudFront. Do not add it back.
- Rollback (2 min, Cloudflare dashboard, read-only for everyone else): delete the `assets-prod` CNAME in
  DNS, then Workers & Pages → `urbannook-assets-proxy-prod` → Domains → Add Domain
  `assets-prod.urbannook.in`. Staging (`assets-staging.urbannook.in`) is unchanged and still a Worker.
- The prod smoke test checks the Worker on its `workers.dev` address and the public hostname
  (`< 500`) separately.

---

## 3. Prod server layout

```
/home/ubuntu/urbannook-prod/
├── releases/
│   ├── 001/            ← one complete, immutable copy of the server app (incl. node_modules)
│   ├── 002/
│   └── …               ← keep last 5
├── shared/
│   └── .env.production ← the only copy of prod secrets on disk (chmod 600)
├── current  → releases/00N      ← symlink = what is live
├── artifacts/          ← local copies of the release zips (keep last 5)
├── server/             ← OLD live folder, kept until the new layout is proven
└── server.backup-20260926-1237/ ← one-off backup taken before the migration
```

Inside each release, `.env.production` is a **symlink** to `shared/.env.production`.
The app loads env from `process.cwd()` (`server/src/shared/config/envConfigSetup.js`), so pm2 must be
started with `cwd` = `/home/ubuntu/urbannook-prod/current`.

---

## 4. Release artifact

- **Name:** release folder `<N>-<git-short-sha>-<YYYYMMDD-HHMM IST>-<developer>`, artifact `server-<release folder>.tar.gz`
  e.g. `releases/003-ffd51fe-20260928-0356-dheeraj-patnaik`, `server-003-ffd51fe-20260928-0356-dheeraj-patnaik.tar.gz`. Developer = author of the latest non-merge commit. Releases 001 and 002 use the older plain-number format.
- **Contains:** everything under `server/` **including `node_modules`** (so an emergency
  restore needs no `npm install`), built on Linux x64 with the same Node major version as prod.
- **Never contains:** `.env*`, SSH keys, AWS keys (rule 2). The build must verify this
  (`tar -tzf … | grep -i '\.env'` must return nothing).
- **Stored:** `s3://<artifacts-bucket>/prod/server/` (versioning ON, 30-day lifecycle on `prod/`) **and**
  `artifacts/` on the server. Artifacts made before 2026-09-30 are in `prod/` directly; Jenkins
  copies them into `prod/server/` and every reader checks both.

### 4.1 S3 layout (`urbannook-release-artifacts`)

```
prod/
  server/server-<release>.tar.gz     server builds (incl. node_modules)
  client/client-<release>.tar.gz     website builds (dist + dist-prerender/ssg rendered pages)
  db/<YYYYMMDD-HHMM>-<reason>/       DB snapshots: manifest.json + <collection>.jsonl.gz
                                     (nightly, manual, and "predeploy-<N>" before each server deploy)
  bundles/<id>/                      one per prod deploy / rollback (see 4.2)
  state.json                         what is live right now (read by the admin panel)
staging/db/                          staging DB snapshots (never mixed with prod)
```

### 4.2 Release bundles — "what was live after this run"

Written by Jenkins at the end of every prod deploy and rollback, **success or failure**
(`jenkins/scripts/release-bundle.mjs`), id `<YYYYMMDD-HHMM>-<commit>-<developer>-b<build>`:

- `manifest.json` — status (+ failed stage), action (deploy / nightly / rollback), commit,
  developer, who triggered, Jenkins build, the **server and client release live after the run**
  (with artifact keys), the **pre-deploy DB snapshot** folder + status, workers deployed,
  restored bundle (rollbacks).
- `env-keys.json` — Infisical key **names** for prod `/user/server` and `/user/client` (never
  values) and what was added/removed since the previous successful bundle.

Artifacts are referenced, not copied. The DB snapshot is taken by the admin API (only Render
can reach the prod DB) via `POST /api/v1/admin/releases/hooks/db-snapshot` (secret
`TIME_MACHINE_SECRET`), before the server switches; a failed snapshot is logged as a warning and
does not block the deploy.

Admin → Time Machine → **Deploy history** lists bundles; **Restore** runs
`UrbanNook-Prod-Rollback` with `COMPONENT=both` (server then client). Data is never changed by a
restore — the bundle's DB snapshot is restored by hand with `server/scripts/restore-db-backup.js`
in the admin repo (`--patch` / `--undelete` / `--into`, dry-run by default, env-guarded).

---

## 5. Flows

### 5.1 Normal deploy
1. CI builds the server and creates the artifact.
2. CI uploads it to S3. **If this fails, stop.**
3. CI asks prod (via SSM) to deploy release `N`.
4. Prod downloads the artifact → extracts to `releases/N` → links `shared/.env.production`.
5. Prod moves `current` → `releases/N` and restarts pm2.
6. Health check (`GET /health`). If it fails → automatically move `current` back to the
   previous release and restart. 📋
7. Delete releases/artifacts older than the last 5.

### 5.2 Rollback levels

| Level | Use when | How | Time |
|---|---|---|---|
| 1. Symlink | New code is bad, server is fine | `current` → previous release, restart pm2 (or admin panel button 📋) | seconds |
| 2. From local zip | Release folder deleted/corrupted | Extract `artifacts/<zip>` into a new release folder, switch | ~2 min |
| 3. From S3 | Whole EC2 lost | New EC2 → Node + pm2 → `shared/.env.production` → download zip from S3 → extract → switch | ~10–15 min |

Client rollback (`UrbanNook-Prod-Rollback`, client part) is unaffected by the static host (§2.2): old releases
reference either `www…/assets/*` (built before `VITE_STATIC_BASE`) or `static…/assets/*`, and both serve the
same files; each rollback re-uploads its own hashed files. Hashed files are never deleted only from this change on
(earlier deploys used `--delete`), so tabs left open on builds older than that may still miss lazy chunks.

### 5.3 Manual runbook (break-glass, rule 9)

Level 1 — roll back to a release:
```bash
cd /home/ubuntu/urbannook-prod
ls -1 releases/                      # pick the previous good one
ln -sfn /home/ubuntu/urbannook-prod/releases/<N> current
pm2 restart urbannook-server
curl -s localhost:<PORT>/health
```

Level 2/3 — restore from a zip:
```bash
cd /home/ubuntu/urbannook-prod
mkdir -p releases/restore
tar -xzf artifacts/<zip>.tar.gz -C releases/restore      # or download from S3 first
ln -s /home/ubuntu/urbannook-prod/shared/.env.production releases/restore/.env.production
ln -sfn /home/ubuntu/urbannook-prod/releases/restore current
pm2 restart urbannook-server
```

---

## 6. Admin panel "Releases" features 📋

Built one at a time, each only after the layer below it is proven.

| # | Feature | Who | Safety |
|---|---|---|---|
| A | **View releases** — list artifacts in S3, show which is live, show health | super_admin | Read-only |
| B | **Roll back / deploy a release** | super_admin + approval (existing approvals system) | Calls only `UrbanNook-Deploy` SSM document with a release id; audit-logged |
| C | **Upload a zip** as a new release, then deploy via B | super_admin + approval | Browser uploads straight to S3 via presigned URL (same pattern as product images); server validates the zip has no `.env*` before it can be deployed |

**Access from Render to AWS:** a dedicated IAM user (e.g. `urbannook-release-ops`), separate
from the one used for image uploads, allowed only to:
- read/write the artifacts bucket prefix,
- `ssm:SendCommand` with the `UrbanNook-Deploy` document on the prod instance only,
- read command results.

Keys live in Render env (later Infisical) and are rotated every 3–6 months.

---

## 7. Secrets

| Stage | Where prod secrets live |
|---|---|
| ✅ Today | `shared/.env.production` on the prod EC2 (chmod 600) + an encrypted backup in the team password manager |
| 📋 Next | Infisical (`--env=prod`), read by a prod-only, read-only machine identity at start-up |

Infisical rules: 2FA for every user; one machine identity per environment, read-only;
admin rights for 1–2 people only.

**Which Infisical project is real (found 2026-09-26):**
- The servers and both repos (`.infisical.json`) use project **`80b13bde-6879-405e-889f-2f9b28f4c0f4`**,
  owned by a different account, with folders `admin/{client,server}` and `user/{client,server}`.
  Scripts always pass `--path=/user/server`, `/admin/server`, etc.
- Project **"urbannook env files" (`a952fbdc-…`)** in org `ab4cb3c8-…` is an imported **copy**
  (created 2026-05-19, everything at root `/`). **Nothing reads it.** Editing it has no effect.
  To be archived.
- Staging EC2 authenticates with a **personal user login** (`~/.infisical/infisical-config.json`),
  not a machine identity. To be replaced by a read-only machine identity.

---

## 8. Known limitations

- **Single `t3.micro` (2 vCPU, ~914 MB RAM), ap-south-1b, Ubuntu 22.04, Node 24, Nginx in
  front, MongoDB is external.** Needs a bigger instance (t3.small+) before traffic grows.
  Resizing = stop → change type → start, ~2–5 min downtime, do it at night.
- **An unused Jenkins was installed on the prod EC2** (no jobs, listening publicly on 8080,
  the biggest RAM user). Stopped + disabled on 2026-09-26 (available RAM 303 → 440 MB, swap
  581 → 105 MB). Data left in `/var/lib/jenkins`; uninstall once Jenkins runs on staging.
  Never run CI on the prod EC2 again.
- **Deploys restart the only instance** → a few seconds of errors during a deploy. Deploy
  at low-traffic times until zero-downtime is possible.
- **Zero-downtime (cluster mode) is blocked by:**
  - `server/src/shared/middleware/csrf.middleware.js` keeps CSRF tokens in an in-memory `Map` — a
    second instance won't know tokens issued by the first → cart/checkout fails.
  - `server/src/modules/order/zombieOrder.Cleanup.js` (node-cron) would run once per instance.
  - `express-rate-limit` limiters and in-memory caches are per instance.
  Fix these (shared store, single cron runner) before enabling cluster mode (rule 8).

---

## API v2 and deploy order

- **Versions.** `/api/v1` lives in `server/src/deprecated/`, `/api/v2` in `server/src/modules/`. v1 stays
  up; the SSG step (`scripts/ssg.mjs` sitemap and llms.txt), webhooks, Magic Checkout, product feeds, auth
  and events still use it.
- **Server first, then the website.** The website calls `/api/v2`, and "Build client" prerenders pages
  against the live API **before** "Deploy server" runs. A change that makes the website call a new API
  route ships as two PRs: merge and deploy the server, check the route answers on
  `https://api.urbannook.in`, then merge the website. Otherwise product pages are not prerendered and drop
  out of the sitemap. The same applies to the 21:30 client rebuild.
- **Rollback.** Do not roll the server back to a release without `/api/v2` while a website that calls it is
  live: roll the website back first.
- **Browser caching.** Public v2 reads send `Cache-Control: public, max-age=60, stale-while-revalidate=600`
  (`shared/middleware/publicCache.middleware.js`). Offers, coupons, campaigns, signed-in data and errors are
  not publicly cached.
- **Catalog speed** (measured 2 Jan 2027). A cached answer takes 0.03-0.06 s; a cache miss took ~2.3 s, because
  the database primary sent ~85 KB/s (254 KB of products: ~2.8 s; 0.05 s from a secondary). So: product list,
  product page, categories and sales counts are read with `secondaryPreferred` (`modules/catalog/catalog.service.js`,
  display only, never cart / checkout / stock); `apiCache` refreshes a key in the background in the last 20% of its
  10 min and lets simultaneous misses share one read. **Cause:** the cluster is Atlas M0 (free), which slows the network after
  10 GB in 7 days; the primary sends ~28 GB. Admin and checkout still read the primary, so only a bigger plan or
  fewer reads fixes those.
- **Preflights.** `Access-Control-Max-Age` is 2 h, and the website sends public reads without its own headers
  (`PUBLIC_READS` in `client/src/store/api/apiSlice.js`), so the browser sends no OPTIONS request before them.
- **Compression.** The API compresses responses (`compression`); Cloudflare also compresses at the edge.

**Payment links** (`/pay/<code>`, collection `paymentrequests`): public routes `GET /api/v2/pay/:code` and
`POST /api/v2/pay/:code/quote`, `POST /api/v2/pay/:code/checkout`, and `/pay/` in the Worker's `APP_ROUTES`. Ships as two PRs as above:
server first, then the website with the Worker (**until the Worker knows `/pay/`, a link opened directly answers 404**, as happened to `/offers`; every route in `AppRoutes.jsx` must match `APP_ROUTES`, checked by `client/src/store/__tests__/workerRoutes.test.js`; do not send links before `curl -I https://www.urbannook.in/pay/test` says 200), then the admin panel, then the app. The page and `quote` answers list the offers on the cart
(`offers`, `gifts`) and the ones still to get with the products that complete them (`nextOffers`, `payment/paymentRequest.nextOffers.js`), and the public coupons for it (`coupons`, `payment/paymentRequest.coupons.js`).

## 9. Rollout status

| Step | What | Status |
|---|---|---|
| 1 | Backup of live `server/` folder | ✅ Done 2026-09-26 (`server.backup-20260926-1237`) |
| 2 | `releases/` + `shared/` + `current` layout, release `001` | ✅ Done 2026-09-26. `shared/.env.production` refreshed from `server/.env.production` on 2026-09-27 (old copy kept as `.env.production.bak-20260919`) |
| 3 | Zip of release 001, copy off-server | ✅ Done 2026-09-27 — `s3://urbannook-release-artifacts/prod/server-001-20260926-1259-6ea2aa3.tar.gz` |
| 4 | pm2 runs from `current` (`server/ecosystem.prod.config.cjs` uses `current` when it lives inside `releases/`) | ✅ Live 2026-09-28 (release 002) |
| 5 | CI deploys into new release folders + artifact to S3 | ✅ Live 2026-09-28 — Jenkins stages *Build server release* + *Deploy server*. Server `node_modules` built with prod's exact Node version (downloaded to `~/.cache/jenkins-node` on the agent). Bucket `urbannook-release-artifacts` (private, versioning ON, 30-day lifecycle on `prod/`); IAM user `Urbannook-Automation-User` has Put/Get/List only (no delete, no create) |
| 6 | SSM on prod + `UrbanNook-Deploy` document | 📋 |
| 7 | Jenkins (on staging EC2) replaces GitHub Actions | ✅ Live 2026-09-28 — job `UrbanNook-Prod-Deploy` (SCM, `main`, `jenkins/prod.Jenkinsfile`). Triggers: GitHub webhook on merge to main, nightly 21:30 IST (client only, SEO refresh), manual. `prod-deploy.yml` moved unchanged to `.github/disabled/`; `sync-staging` and `pr-check` stay on GitHub Actions. Cloudflare workers deployed from `infra/cloudflare/` with wrangler, smoke-tested, auto-rolled back on failure. Staging job still uses its old inline pipeline — switch to `jenkins/staging.Jenkinsfile` 📋 |
| 8 | Infisical for prod secrets | ✅ Live 2026-09-27 — pm2 → `server/scripts/start-prod.sh` → `infisical run` (prod, `/user/server`) via machine identity `prod-ec2-reader` (creds in `/home/ubuntu/.infisical-prod.env`, chmod 600). Falls back to `.env.production` if Infisical login fails. Retire `.env.production` + fallback after ~1 week. |
| 9 | Admin feature A (view) → B (rollback) → C (upload) | 🚧 A+B built 2026-09-28: admin Time Machine page reads `prod/state.json` + release lists from S3 (works with Jenkins off) and Jenkins builds/live logs via the Jenkins API (user `admin-panel`, API token in admin env `JENKINS_URL/USER/TOKEN`). Actions start only fixed jobs: `UrbanNook-Prod-Deploy`, `UrbanNook-Prod-Rollback` (COMPONENT server|client + RELEASE — also used for mix deploys), staging job. Prod actions: super_admin direct (audit-logged), others via Approvals (`RELEASE_ACTION`). Client releases stored as `prod/client/client-<release>.tar.gz`. C (upload zip) 📋 |
| 10 | Health-check auto-rollback | ✅ Live 2026-09-28 — failed `/health` → pm2 goes back to the folder it was running before the deploy |
| 11 | Instance resize, then cluster mode after §8 fixes | 📋 |
| 12 | Build-time rendering of every public page (SSG, §2.1), real 404s, `/products/<id>` 301, `workers.dev` off | 🚧 Built on branch `seo/ssg-foundation` (2026-10-15), not deployed |

Update this table in the same PR that changes a step's status.

## Homepage hero banner (admin-managed images)

Admin (Operations Hub → Hero banner) writes one `herobanners` document; the storefront reads it through
the public `GET /hero-banner/active` (`server/src/deprecated/controllers/heroBanner.controller.js`) and renders
`client/src/component/HeroBanner.jsx` on the homepage, falling back to the built-in hero when no slide is live.
Images are uploaded only to `urbannook-assets-storage` (`banner-image`). No new secrets, no new infra, no cache or
Cloudflare changes: the endpoint is an uncached single-document read (browser `max-age=60`, RTK 5 min), and the
homepage prefetches it in `entry-server.jsx` so it is in the prerendered HTML. Details: System Guide §4.8 and §7.
