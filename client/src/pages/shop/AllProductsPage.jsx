import { useMemo, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { categoryPath, CATEGORY_LABEL } from '../../utils/categoryUrl';
import { useGetProductsQuery, useGetCategoriesQuery } from '../../store/api/productsApi';
import SEOHead from '../../component/SEOHead';
import UnProductCard from '../../component/UnProductCard';
import { firstVariant } from '../../utils/productCardData';
import { toItems } from '../../utils/shopItems';
import { shopPills } from '../../utils/shopPills';
import { trackViewItemList } from '../../utils/analytics';
import RevealCard from '../../component/RevealCard';
import ScrollRow from '../../component/ScrollRow';
import SaleBanner from '../../component/festive/SaleBanner';
import { ShopFilterSidebar, ShopFilterButton, ShopSort, ActiveFilterChips } from '../../component/ShopFilters';
import { useSessionState } from '../../hooks/useSessionState';
import { EMPTY_FILTERS, applyShopFilters, sortShopItems } from '../../utils/shopFilters';
import { animeRowOf } from '../../utils/shopRows';

// Row order on phones (by row title); rows not listed follow in catalogue order.
const ROW_ORDER = ['Lamps', 'LED Katanas', 'Wooden Katanas', 'Anime Accessories', 'Action Figures', 'Decor', 'Gaming', 'Superheroes', 'Kunai'];

const productList = (res) => res?.data?.products || res?.data?.listofPublishedProducts || [];

const AllProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCat = searchParams.get('category') || 'All';

  const { data: productsResponse, isLoading, error } = useGetProductsQuery({ page: 1, limit: 24 });

  useEffect(() => { window.scrollTo(0, 0); }, []);
  // ?tag=best_seller (footer "Bestsellers") - narrows to products carrying
  // that tag, the same tag that puts the "Bestseller" badge on a card.
  const activeTag = searchParams.get('tag');

  const products = useMemo(() => productList(productsResponse), [productsResponse]);
  // Pills = the store's real category pages (GET /categories, same list the
  // category pages use): product categories first, then collections, series
  // and games. Only indexable ones (enough items to be worth a visit).
  const { data: catRes } = useGetCategoriesQuery();
  const pills = useMemo(() => shopPills(catRes?.data || []).map((c) => ({ slug: c.slug, label: CATEGORY_LABEL[c.name] || c.name })), [catRes]);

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
  // Anime is ~60 cards, mostly katanas, so figures and kunai were buried deep in
  // one row. It is split by sub-category into its own rows instead, in the order ROW_ORDER sets. Anime products that fit no row go to Anime Accessories (shopRows.js).
  const rows = useMemo(() => {
    const m = new Map();
    const add = (id, title, more, it) => { if (!m.has(id)) m.set(id, { id, title, more, items: [] }); m.get(id).items.push(it); };
    displayProducts.forEach((it) => {
      const c = it.p.productCategory || 'Other';
      // it.group = the product's own name (it.p.productName is the variant's)
      const sub = c === 'Anime' && animeRowOf({ ...it.p, productName: it.group });
      if (sub) add(`anime:${sub.key}`, sub.title, sub.more, it);
      else add(c, CATEGORY_LABEL[c] || c, categoryPath(c), it);
    });
    const rank = (r) => { const i = ROW_ORDER.indexOf(r.title); return i === -1 ? ROW_ORDER.length : i; };
    return [...m.values()].map((r, i) => [r, i]).sort((x, y) => rank(x[0]) - rank(y[0]) || x[1] - y[1]).map(([r]) => r);
  }, [displayProducts]);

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

  const selectCat = (c) => {
    // Picking a chip leaves the bestseller view - chips are the way back out of it.
    searchParams.delete('tag');
    if (c === 'All') { searchParams.delete('category'); setSearchParams(searchParams, { replace: true }); }
    else setSearchParams({ category: c }, { replace: true });
  };

  const chip = (c) => `shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap transition-colors ${activeCat === c ? 'bg-brand text-white' : 'bg-white border border-hair hover:border-ink'}`;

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
        <nav aria-label="Shop categories" className={rowMode ? 'hidden md:block' : undefined}>
          <ScrollRow className="mt-4" activeKey={activeCat} hideControls>
            <button onClick={() => selectCat('All')} aria-current={activeCat === 'All' ? 'page' : undefined} className={chip('All')}>All</button>
            {/* Each pill opens that category's own page (real, indexable URL). */}
            {pills.map((c) => (
              <Link key={c.slug} to={`/category/${c.slug}`} className={chip(c.slug)}>{c.label}</Link>
            ))}
          </ScrollRow>
        </nav>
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
          {rowMode && (
            <div ref={rowsRef} className="md:hidden space-y-6">
              {rows.map(({ id, title, more, items }) => (
                <section key={id} aria-label={title}>
                  {/* header: title left, "View more" on the same line at the right */}
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-[20px] font-semibold leading-tight tracking-tight">{title}</h2>
                    <Link to={more} aria-label={`View more ${title}`} className="view-more inline-flex min-h-10 shrink-0 items-center text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                      <span>View more</span>
                    </Link>
                  </div>
                  {/* columns sized off the row itself (not 100vw) and the row stays nearly inside the
                      page padding (-mx-2: a little wider cards), so exactly two cards show and no sliver of a third */}
                  <div data-row-scroll className="-mx-2 grid grid-flow-col auto-cols-[calc(50%-5px)] gap-2.5 overflow-x-auto gl-hscroll snap-x snap-mandatory">
                    {items.map(({ key, p, href, soldOut }, i) => (
                      <div key={key} className="min-w-0 snap-start">
                        <UnProductCard p={p} href={href} index={i} listId="all_products" listName="All Products" compact outOfStock={soldOut} />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
          <div className={`${rowMode ? 'hidden md:grid' : 'grid'} grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-4`}>
            {displayProducts.map(({ key, p, href, soldOut }, i) => (
              <RevealCard key={key} index={i}>
              <UnProductCard p={p} href={href} index={i} listId="all_products" listName="All Products" showStock outOfStock={soldOut} />
              </RevealCard>
            ))}
          </div>
          </>
        )}
        </div>
      </section>
    </div>
  );
};

export default AllProductsPage;
