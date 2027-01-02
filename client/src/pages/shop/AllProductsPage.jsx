import { useMemo, useEffect, useRef, useState, useSyncExternalStore, startTransition } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import { categoryPath, CATEGORY_LABEL, toCategorySlug, sortByCategoryPriority } from '../../utils/categoryUrl';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../store/api/productsApi';
import SEOHead from '../../component/SEOHead';
import UnProductCard from '../../component/UnProductCard';
import { firstVariant } from '../../utils/productCardData';
import { toItems } from '../../utils/shopItems';
import { browseTabs } from '../../utils/shopPills';
import { trackViewItemList } from '../../utils/analytics';
import RevealCard from '../../component/RevealCard';
import ShopBrowse from '../../component/ShopBrowse';
import SaleBanner from '../../component/festive/SaleBanner';
import { ShopFilterSidebar, ShopFilterButton, ShopSort, ActiveFilterChips } from '../../component/ShopFilters';
import { useSessionState } from '../../hooks/useSessionState';
import { EMPTY_FILTERS, applyShopFilters, sortShopItems } from '../../utils/shopFilters';
import { animeRowOf, ANIME_ROWS } from '../../utils/shopRows';


const productList = (res) => res?.data?.products || res?.data?.listofPublishedProducts || [];

// Opened from inside the site, the page draws the first cards and adds the rest as
// the shopper gets near them: ~140 cards at once held the old page for seconds on a
// phone. A page load (and the prerendered HTML) still carries every card and link.
const noSubscribe = () => () => {};
const FIRST_CARDS = 12;
const MORE_CARDS = 24;
const ROW_CARDS = 6;
const WIDE = '(min-width: 768px)';
// How many cards each visit had drawn: Back needs the same page height to land where the shopper was.
const shownAt = new Map();

/** One sideways row; cards past the first few are added on first touch, scroll or focus. */
const CardRow = ({ items, full, children }) => {
  const [all, setAll] = useState(full);
  const open = all ? undefined : () => startTransition(() => setAll(true));
  return (
    <div data-row-scroll onPointerDown={open} onPointerEnter={open} onScroll={open} onFocus={open}
      className="-mx-2 grid grid-flow-col auto-cols-[calc(50%-5px)] gap-2.5 overflow-x-auto gl-hscroll snap-x snap-mandatory">
      {(all ? items : items.slice(0, ROW_CARDS)).map(children)}
    </div>
  );
};

const AllProductsPage = () => {
  // true on the server and while hydrating its HTML (direct load, reload), false when opened from inside the site
  const hydrating = useSyncExternalStore(noSubscribe, () => false, () => true);
  const [startedFull] = useState(hydrating);
  // null = draw both layouts (server HTML); the browser then keeps the one it shows
  const [wide, setWide] = useState(() => (startedFull ? null : window.matchMedia(WIDE).matches));
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const set = () => startTransition(() => setWide(mq.matches));
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, []);
  const { key } = useLocation();
  const [shown, setShown] = useState(() => (startedFull ? Infinity : shownAt.get(key) || FIRST_CARDS));
  useEffect(() => { shownAt.set(key, shown); }, [key, shown]);
  const moreRef = useRef(null);
  const [searchParams] = useSearchParams();
  const activeCat = searchParams.get('category') || 'All';

  const { data: productsResponse, isLoading, error } = useGetProductsQuery({ page: 1, limit: 24 });

  useEffect(() => { window.scrollTo(0, 0); }, []);
  // ?tag=best_seller (footer "Bestsellers") - narrows to products carrying
  // that tag, the same tag that puts the "Bestseller" badge on a card.
  const activeTag = searchParams.get('tag');

  const products = useMemo(() => productList(productsResponse), [productsResponse]);
  // Browse chips = the store's real category pages (GET /categories, same list the
  // category pages use), by category or by series.
  const { data: catRes } = useGetCategoriesQuery();
  // ?category=Lamp (old links) marks that category's chip.
  const tabs = useMemo(() => browseTabs(catRes?.data || [], activeCat === 'All' ? null : toCategorySlug(activeCat)), [catRes, activeCat]);

  // Price sorting is gone with its control: with a catalogue this size the
  // whole category fits on one screen, so sorting solved a problem nobody had
  // while taking the room the categories actually needed.
  // Category/tag chips pick products; the grid then shows one card per
  // sellable variant (toItems: round-robin, sold-out last), so the card count
  // and the Availability counts match what can actually be bought.
  const chipProducts = useMemo(() => toItems(products.filter((p) =>
    (activeCat === 'All' || p.productCategory === activeCat) &&
    (!activeTag || (p.tags || []).includes(activeTag)))), [products, activeCat, activeTag]);
  // Availability / price filters: client state only, never URL params (see ShopFilters).
  const [filters, setFilters] = useSessionState('shop:all:filters', EMPTY_FILTERS);
  const [sort, setSort] = useSessionState('shop:all:sort', 'featured');
  const displayProducts = useMemo(() => sortShopItems(applyShopFilters(chipProducts, filters), sort), [chipProducts, filters, sort]);
  // Phones, plain Shop All: one sideways row per category, each ending in
  // "View more" -> that category's page, instead of one long column of every
  // card (and no pills - the rows are the categories). Desktop keeps the grid;
  // ?category= / ?tag= links keep the grid on phones too.
  const rowMode = activeCat === 'All' && !activeTag;
  // Phone rows are grouped by category (CATEGORY_PRIORITY order: Lamps, Anime,
  // Decor, Gaming, then the rest). A category is one row, unless it is split into
  // sub rows under its own heading:
  //  - Anime: by kind (shopRows.js: LED Katanas, Wooden Katanas, Action Figures, Kunai, Anime Accessories);
  //  - a category whose sub-categories the admin turned on (Admin → Categories →
  //    "Show sub-categories on the website", e.g. Lamps → Desk Lamps, Floor Lamps):
  //    one row per sub, in the admin's sub order, no code change. Its products that
  //    fit no sub go to a last "More <category>" row.
  const catMeta = useMemo(() => new Map((catRes?.data || []).filter((c) => c.kind === 'category').map((c) => [c.slug, c])), [catRes]);
  const groups = useMemo(() => {
    const g = new Map();
    const group = (c) => {
      if (!g.has(c)) {
        const subs = catMeta.get(toCategorySlug(c))?.subcategories || [];
        g.set(c, { id: c, title: CATEGORY_LABEL[c] || c, more: categoryPath(c), split: c === 'Anime' || subs.length > 0, subs, rows: new Map() });
      }
      return g.get(c);
    };
    const add = (gr, id, title, more, rank, it) => { if (!gr.rows.has(id)) gr.rows.set(id, { id, title, more, rank, items: [] }); gr.rows.get(id).items.push(it); };
    displayProducts.forEach((it) => {
      const c = it.p.productCategory || 'Other';
      const gr = group(c);
      if (c === 'Anime') {
        // it.group = the product's own name (it.p.productName is the variant's)
        const r = animeRowOf({ ...it.p, productName: it.group });
        if (r) return add(gr, `anime:${r.key}`, r.title, r.more, ANIME_ROWS.indexOf(r), it);
      }
      if (gr.subs.length) {
        const key = toCategorySlug(it.p.productSubCategory);
        const i = gr.subs.findIndex((x) => (x.matchKeys || []).includes(key));
        if (i !== -1) { const x = gr.subs[i]; return add(gr, `${c}:${x.slug}`, x.name, `${gr.more}/${x.slug}`, i, it); }
        return add(gr, `${c}:_more`, `More ${gr.title}`, gr.more, gr.subs.length, it);
      }
      add(gr, c, gr.title, gr.more, 0, it);
    });
    return sortByCategoryPriority([...g.values()], (x) => x.id)
      .map((x) => ({ ...x, rows: [...x.rows.values()].map((r, i) => [r, i]).sort((a, b) => a[0].rank - b[0].rank || a[1] - b[1]).map(([r]) => r) }));
  }, [displayProducts, catMeta]);

  // A new sort or filter sends every row back to its first card (rows kept
  // their old sideways scroll, so you stayed mid-row on the new order). Rows slide
  // back smoothly (only those not already at the start); only the scroll moves - no remount, so nothing re-renders or reloads.
  const rowsRef = useRef(null);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const frames = [];
    const rowEls = [...(rowsRef.current?.querySelectorAll('[data-row-scroll]') || [])];
    rowEls.forEach((el) => {
      const from = el.scrollLeft;
      if (from <= 0) return;
      if (reduce) { el.scrollLeft = 0; return; }
      // Own rAF slide (~350ms, ease-out) rather than scrollTo smooth: native
      // smooth scrolling got cancelled by snap-mandatory re-snapping. Snap is
      // off only while the row slides.
      el.style.scrollSnapType = 'none';
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 350);
        el.scrollLeft = from * (1 - (1 - (1 - k) ** 3));
        if (k < 1) frames.push(requestAnimationFrame(step)); else el.style.scrollSnapType = '';
      };
      frames.push(requestAnimationFrame(step));
    });
    // a new change mid-slide stops this one; snap goes back on either way
    return () => { frames.forEach(cancelAnimationFrame); rowEls.forEach((el) => { el.style.scrollSnapType = ''; }); };
  }, [sort, filters]);

  useEffect(() => {
    if (displayProducts.length) trackViewItemList?.({ listName: 'All Products', listId: 'all_products', items: displayProducts.map(({ p }, i) => ({ itemId: p.productId, itemName: p.productName, price: firstVariant(p)?.variantPrice || 0, index: i })) });
  }, [displayProducts]);

  const gridItems = shown < displayProducts.length ? displayProducts.slice(0, shown) : displayProducts;
  const hasMore = gridItems.length < displayProducts.length;
  useEffect(() => {
    const el = moreRef.current;
    if (!hasMore || !el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) startTransition(() => setShown((n) => n + MORE_CARDS)); }, { rootMargin: '1200px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, shown, wide, rowMode]);

  // First row on phones (row mode): its first two cards are above the fold.
  const firstRowId = groups[0]?.rows?.[0]?.id;
  const row = ({ id, title, more, items }, H = 'h2') => (
    <section key={id} aria-label={title}>
      {/* header: title left, "View more" on the same line at the right */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <H className={H === 'h2' ? 'text-[28px] font-bold leading-tight tracking-tight' : 'text-[16px] font-semibold leading-tight'}>{title}</H>
        <Link to={more} aria-label={`View more ${title}`} className="view-more inline-flex min-h-10 shrink-0 items-center text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
          <span>View more</span>
        </Link>
      </div>
      {/* columns sized off the row itself (not 100vw) and the row stays nearly inside the
          page padding (-mx-2: a little wider cards), so exactly two cards show and no sliver of a third */}
      <CardRow items={items} full={startedFull}>
        {({ key, p, href, soldOut }, i) => (
          <div key={key} className="min-w-0 snap-start">
            <UnProductCard p={p} href={href} index={i} listId="all_products" listName="All Products" compact outOfStock={soldOut} priority={id === firstRowId && i < 2} />
          </div>
        )}
      </CardRow>
    </section>
  );

  return (
    <div className="shop-listing-page font-inter bg-paper text-ink min-h-screen">
      <SEOHead title="Shop All Products" url={activeCat === 'All' ? '/products' : categoryPath(activeCat)} description="Browse UrbanNook's full collection of 3D-printed desk lamps, pen stands & décor. Made in India, fast pan-India delivery." />

      <div className="max-w-[1280px] mx-auto px-5 pt-5 md:pt-8">
        {/* same header shape as category pages (breadcrumb → title → line → pills),
            so switching between them doesn't jump the layout */}
        <nav aria-label="Breadcrumb" className="text-[12px] md:text-[13px] text-faint mb-3">
          <Link to="/" className="hover:text-brand">Home</Link> / <span className="text-ink">Shop</span>
        </nav>
        {/* the sale, announced once per page (no longer repeated on every card) */}
        <SaleBanner className="mb-4" />
        <h1 className="font-inter text-[32px] md:text-[44px] font-semibold leading-tight tracking-tight">{activeTag === 'best_seller' ? 'Bestsellers' : 'Shop All'}</h1>
        <ShopBrowse className="mt-4" tabs={tabs} initial="category" pageKey="all" />
      </div>

      <section className="max-w-[1280px] mx-auto px-5 pt-5 pb-28 flex gap-8 [overflow-anchor:none]">
        {!isLoading && !error && products.length > 0 && <ShopFilterSidebar items={chipProducts} filters={filters} setFilters={setFilters} />}
        <div className="flex-1 min-w-0">
        {!isLoading && !error && products.length > 0 && (
          <div className="mb-3 flex items-center justify-between gap-2 sm:gap-3">
            <ShopFilterButton items={chipProducts} filters={filters} setFilters={setFilters} resultCount={displayProducts.length} />
            <p className="ml-auto whitespace-nowrap text-xs text-muted sm:text-sm">{displayProducts.length} of {chipProducts.length} items</p>
            <ShopSort value={sort} onChange={setSort} />
          </div>
        )}
        <ActiveFilterChips filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} />
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-4">{[...Array(8)].map((_, i) => <div key={i} className="aspect-[4/5] bg-hair animate-pulse rounded-2xl border border-hair" />)}</div>
        ) : error ? (
          <div className="text-center py-28 border border-hair rounded-2xl bg-white">
            <h2 className="text-2xl font-extrabold">Unable to load products</h2>
            <p className="text-muted mt-2">Please check your connection and try again.</p>
            <button onClick={() => window.location.reload()} className="gl-press bg-brand text-white font-bold text-sm px-7 py-3.5 rounded-xl mt-6 hover:bg-brandHi">Retry</button>
          </div>
        ) : displayProducts.length === 0 ? (
          <div className="text-center py-28 border border-hair rounded-2xl bg-white">
            {chipProducts.length > 0 ? (
              <>
                <h2 className="text-2xl font-extrabold">No products match these filters</h2>
                <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="mt-3 text-sm font-bold text-brand hover:underline">Clear filters</button>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-extrabold">Dropping soon</h2>
                <p className="text-muted mt-2">New pieces land here - check back Friday.</p>
              </>
            )}
          </div>
        ) : (
          <>
          {rowMode && wide !== true && (
            <div ref={rowsRef} className="md:hidden space-y-6">
              {groups.map((gr) => (gr.split ? (
                // split category: just its name, then one row per sub (each with its own "View more")
                <section key={gr.id} aria-label={gr.title} className="space-y-3">
                  <h2 className="text-[28px] font-bold leading-tight tracking-tight">{gr.title}</h2>
                  {gr.rows.map((r) => row(r, 'h3'))}
                </section>
              ) : gr.rows.map((r) => row(r))))}
            </div>
          )}
          {(!rowMode || wide !== false) && <div className={`${rowMode ? 'hidden md:grid' : 'grid'} grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-4`}>
            {gridItems.map(({ key, p, href, soldOut }, i) => (
              <RevealCard key={key} index={i}>
              <UnProductCard p={p} href={href} index={i} listId="all_products" listName="All Products" showStock outOfStock={soldOut} priority={i < 2} />
              </RevealCard>
            ))}
          </div>}
          {hasMore && (!rowMode || wide) && <div ref={moreRef} aria-hidden="true" className="h-px" />}
          </>
        )}
        </div>
      </section>
    </div>
  );
};

export default AllProductsPage;
