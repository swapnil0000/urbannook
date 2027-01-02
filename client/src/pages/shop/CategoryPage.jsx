import { useEffect, useMemo, useRef } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useGetCategoryBySlugQuery, useGetCategoriesQuery, useGetBlogPostsQuery } from '../../store/api/productsApi';
import SEOHead from '../../component/SEOHead';
import UnProductCard from '../../component/UnProductCard';
import RevealCard from '../../component/RevealCard';
import ShopBrowse from '../../component/ShopBrowse';
import SaleBanner from '../../component/festive/SaleBanner';
import { ShopFilterSidebar, ShopFilterButton, ShopSort, ActiveFilterChips } from '../../component/ShopFilters';
import { useSessionState } from '../../hooks/useSessionState';
import { EMPTY_FILTERS, applyShopFilters, sortShopItems } from '../../utils/shopFilters';
import { toItems } from '../../utils/shopItems';
import { browseTabs } from '../../utils/shopPills';
import { CATEGORY_LABEL, toCategorySlug } from '../../utils/categoryUrl';
import NotFound from '../NotFound';
import { trackViewItemList } from '../../utils/analytics';
import { subRow, ANIME_ROWS } from '../../utils/shopRows';
import { SERIES, seriesOfItem } from '../../utils/series';

const SITE = 'https://www.urbannook.in';

// Default copy per page kind (the API's `kind`): "category" is a productCategory
// page; "collection", "series" and "game" are variant collections built by the
// server (server/src/modules/catalog/category.util.js → buildCollections). Shoppers search
// "anime katana", "demon slayer katana", "vergil sword", so titles say that.
// Admin → SEO Pages (/category/<slug>) can still override title, description,
// intro and FAQs for any of them.
const pageCopy = ({ kind, slug, name, itemCount }) => {
  const tail = 'Gift wrap, partial COD and delivery across India.';
  if (slug === 'anime-katana') return {
    h1: 'Anime Katana: Wooden & LED Swords',
    title: 'Anime Katana - Wooden & LED Swords, Buy Online in India',
    description: `${itemCount} anime katanas from Demon Slayer, One Piece, Naruto, Bleach and games: 104 cm wooden and LED display swords. ${tail}`,
  };
  // Sword wording only for the known series; one added in Admin may sell no swords.
  if (kind === 'series' && SERIES.some((s) => s.slug === slug)) return {
    h1: `${name} Swords & Collectibles`,
    title: `${name} Katana, Swords & Collectibles - Buy in India`,
    description: `${itemCount} ${name} katanas, swords and collectibles: wooden and LED display swords and figures for fans. ${tail}`,
  };
  if (kind === 'game') return {
    h1: name,
    title: `${name} - Gaming Katana Replicas, Buy in India`,
    description: `${itemCount} katanas from video games: wooden and LED display replicas for gamers and collectors. ${tail}`,
  };
  return { h1: name, title: `${name} - Buy Online in India`, description: `Shop ${itemCount} ${name} designs at UrbanNook. ${tail}` };
};
const PER_PAGE = 24;
// Pages that narrow to a series in place; a series page (Naruto …) is one already.
const narrowsBySeries = (c) => c?.kind === 'category' || c?.kind === 'collection';
const hasAnimeTypes = (c) => c?.name === 'Anime' || c?.slug === 'anime-katana';
const query = (parts) => { const q = new URLSearchParams(Object.entries(parts).filter(([, v]) => v)).toString(); return q ? `?${q}` : ''; };

const CategoryPage = () => {
  // :sub = a sub-category page (/category/lamp/desk-lamps), subs from Admin → Categories
  const { slug, sub: subParam } = useParams();
  const [searchParams] = useSearchParams();
  const { data, currentData, isLoading, isFetching, error } = useGetCategoryBySlugQuery(slug);
  const { data: allRes } = useGetCategoriesQuery();
  // A franchise page (/category/demon-slayer …) ends with that franchise's journal
  // posts; the API returns none for other slugs. Same args as entry-server.jsx.
  const { data: storiesRes } = useGetBlogPostsQuery({ series: slug, limit: 6 });
  const stories = storiesRes?.data || [];

  const category = data?.data;
  // Another category was picked and is still loading: the old cards stay, dimmed,
  // instead of a blank page, while the chips already show the new pick.
  const switching = isFetching && !currentData && !!category;
  // what GET /categories already knows about the page being opened
  const listed = useMemo(() => (allRes?.data || []).find((c) => c.slug === slug), [allRes, slug]);
  // DB sub-categories (server buildSubcategories; empty unless the admin turned them on for this category)
  const subs = category?.subcategories || [];
  const dbSub = subParam ? subs.find((x) => x.slug === subParam) : null;
  // a renamed sub's old URL → its current one
  const movedSub = subParam && !dbSub ? subs.find((x) => (x.previousSlugs || []).includes(subParam)) : null;
  // old-style ?sub=<admin slug or name> on a category that has DB subs → that sub's own page
  const legacySub = !subParam ? searchParams.get('sub') : null;
  const legacyDbSub = legacySub ? subs.find((x) => (x.matchKeys || []).includes(toCategorySlug(legacySub)) || x.slug === legacySub) : null;
  const subIds = useMemo(() => (dbSub ? new Set(dbSub.productIds || []) : null), [dbSub]);
  // ?sub=ledkatana (Shop All's "LED Katanas" row → View more): only that
  // sub-category's products. Unknown values are ignored (whole page shows).
  // ignored when nothing on this category matches (e.g. /category/lamp?sub=kunai)
  const asked = subParam ? null : subRow(searchParams.get('sub'));
  const row = asked && (category?.products || []).some((p) => asked.match(p)) ? asked : null;
  const sub = row?.key || null;
  // Anime and Anime Katana are browsed by type (LED Katanas, Action Figures …).
  // Only types that have a product.
  const types = useMemo(() => (hasAnimeTypes(category) ? ANIME_ROWS.filter((r) => (category.products || []).some(r.match)) : []), [category]);
  // ?series=dragon-ball narrows a category page (or one type of it) to a franchise.
  const askedSeries = searchParams.get('series');
  const { seriesChips, series, allItems } = useMemo(() => {
    const only = subRow(sub);
    const typeItems = toItems((category?.products || []).filter((p) => (!only || only.match(p)) && (!subIds || subIds.has(p.productId))));
    // Known series keep their order; ones typed in Admin follow.
    const found = new Map(narrowsBySeries(category) ? typeItems.map(seriesOfItem).filter(Boolean).map((s) => [s.slug, s]) : []);
    const chips = [...SERIES.filter((s) => found.has(s.slug)), ...[...found.values()].filter((s) => !SERIES.some((k) => k.slug === s.slug))];
    const active = chips.find((s) => s.slug === askedSeries)?.slug || null;
    return { seriesChips: chips, series: active, allItems: active ? typeItems.filter((x) => seriesOfItem(x)?.slug === active) : typeItems };
  }, [category, sub, subIds, askedSeries]);
  // Availability / price filters: client state only (see ShopFilters), reset per category.
  const [filters, setFilters] = useSessionState(`shop:${slug}${subParam ? `/${subParam}` : ''}:filters`, EMPTY_FILTERS);
  const [sort, setSort] = useSessionState(`shop:${slug}${subParam ? `/${subParam}` : ''}:sort`, 'featured');
  // Filters and sort start fresh on every category.
  const items = useMemo(() => sortShopItems(applyShopFilters(allItems, filters), sort), [allItems, filters, sort]);
  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const page = Math.min(Math.max(1, parseInt(searchParams.get('page'), 10) || 1), totalPages);
  const pageItems = useMemo(() => items.slice((page - 1) * PER_PAGE, page * PER_PAGE), [items, page]);
  // Browse chips: Category, Type (this category's own kinds) and Series.
  const tabs = useMemo(() => {
    const [cats, allSeries] = browseTabs(allRes?.data || [], slug);
    const open = switching || !category ? listed : category;
    const openSubs = open?.subcategories || [];
    const path = `/category/${slug}`;
    const all = `All ${CATEGORY_LABEL[open?.name] || open?.name}`;
    const anime = hasAnimeTypes(open) && !openSubs.length;
    const kinds = openSubs.length
      ? [{ key: 'all', label: all, to: path, active: !subParam }, ...openSubs.map((x) => ({ key: x.slug, label: x.name, to: `${path}/${x.slug}`, active: x.slug === subParam }))]
      // ANIME_ROWS until the products are in, then only the types that have one
      : anime ? [{ key: 'all', label: all, to: path, active: !sub }, ...(types.length && !switching ? types : ANIME_ROWS.filter((r) => slug === 'anime' || /katana/.test(r.key))).map((r) => ({ key: r.key, label: r.title, to: `${path}?sub=${r.key}`, active: r.key === sub }))]
      : [];
    // A category lists only the series its own products have (Lamps: none, so no tab);
    // a series page lists every series.
    const inPage = narrowsBySeries(open);
    // while the products load, GET /categories says whether there will be one
    const loaded = category && !switching;
    const pageSeries = inPage && (loaded ? seriesChips.length > 0 : open.hasSeries) && {
      key: 'series', label: 'Series', navLabel: `${CATEGORY_LABEL[open.name] || open.name} series`, value: loaded ? seriesChips.find((s) => s.slug === series)?.name : undefined,
      chips: [{ slug: null, name: 'All series' }, ...(loaded ? seriesChips : [])].map((s) => ({ key: s.slug || 'all', label: s.name, replace: true, active: series === s.slug, to: `${subParam ? `${path}/${subParam}` : path}${query({ sub, series: s.slug })}` })),
    };
    return [cats, kinds.length > 1 && { key: 'type', label: 'Type', navLabel: `${CATEGORY_LABEL[open.name] || open.name} types`, chips: kinds }, inPage ? pageSeries : allSeries].filter(Boolean);
  }, [allRes, slug, subParam, category, listed, switching, types, sub, series, seriesChips]);
  const has = (key) => tabs.some((t) => t.key === key);
  const isSeriesPage = tabs.find((t) => t.key === 'series')?.chips.some((c) => c.slug === slug);
  const openTab = series || isSeriesPage ? 'series' : has('type') ? 'type' : 'category';
  const browse = <ShopBrowse className="mt-4" tabs={tabs} initial={openTab} pageKey={`${slug}:${has('type')}`} />;

  // New cards fade in over the dimmed ones.
  const gridRef = useRef(null);
  const view = `${category?.slug}/${subParam || ''}/${sub || ''}/${series || ''}/${page}`;
  const shownView = useRef(view);
  useEffect(() => {
    if (shownView.current === view) return;
    shownView.current = view;
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) gridRef.current?.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }, [view]);

  useEffect(() => { window.scrollTo(0, 0); }, [slug, subParam, page]);
  useEffect(() => {
    if (!category || switching || error || !pageItems.length) return;
    trackViewItemList?.({
      listName: `Category: ${category.name}${dbSub ? ` > ${dbSub.name}` : ''}`,
      listId: `category_${category.slug}${dbSub ? `_${dbSub.slug}` : ''}`,
      items: pageItems.map(({ p }, i) => ({ itemId: p.productId, itemName: p.productName, price: p.variantDetails?.[0]?.variantPrice || 0, index: i })),
    });
  }, [category, dbSub, pageItems, switching, error]);

  if (isLoading) {
    return (
      <div className="shop-listing-page font-inter bg-paper text-ink min-h-screen">
        <div className="max-w-[1280px] mx-auto px-5 pt-5 md:pt-8">
          <nav aria-label="Breadcrumb" className="text-[12px] md:text-[13px] text-faint mb-3">
            <Link to="/" className="hover:text-brand">Home</Link> / <Link to="/products" className="hover:text-brand">Shop</Link>{listed && <> / <span className="text-ink">{listed.name}</span></>}
          </nav>
          <SaleBanner className="mb-4" />
          <p role="status" className="font-inter text-[32px] md:text-[44px] font-semibold leading-tight tracking-tight">{listed ? pageCopy(listed).h1 : 'Loading…'}</p>
          {listed && browse}
        </div>
        <div aria-hidden="true" className="max-w-[1280px] mx-auto px-5 pt-5 pb-28 flex gap-8">
          <div className="hidden w-64 shrink-0 lg:block" />
          <div className="flex-1 min-w-0 pt-[52px] grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-4">{[...Array(8)].map((_, i) => <div key={i} className="aspect-[4/5] bg-hair animate-pulse border border-hair" />)}</div>
        </div>
      </div>
    );
  }
  if (!switching && movedSub) return <Navigate replace to={`/category/${category.slug}/${movedSub.slug}`} />;
  if (!switching && legacyDbSub) return <Navigate replace to={`/category/${category.slug}/${legacyDbSub.slug}`} />;
  if (error?.status === 404 || (!error && !category) || (subParam && !dbSub && !switching)) return <NotFound />;
  if (error) {
    return (
      <div className="min-h-[70vh] grid place-items-center bg-surface font-inter text-center px-5">
        <SEOHead title="Unable to load" noIndex />
        <div>
          <h1 className="text-2xl font-extrabold">Unable to load this category</h1>
          <button onClick={() => window.location.reload()} className="gl-press bg-brand text-white font-bold text-sm px-7 py-3.5 rounded-xl mt-6 hover:bg-brandHi">Retry</button>
        </div>
      </div>
    );
  }

  const { name: catName } = category;
  const name = dbSub ? dbSub.name : catName;
  const indexable = dbSub ? dbSub.indexable : category.indexable;
  const copy = dbSub ? pageCopy({ kind: 'category', slug: dbSub.slug, name: dbSub.name, itemCount: dbSub.itemCount }) : pageCopy(category);
  const catPath = `/category/${category.slug}`;
  const basePath = dbSub ? `${catPath}/${dbSub.slug}` : catPath;
  // canonical/SEO URL never carries ?sub (same page, narrowed); in-page links keep it
  const pagePath = (n) => (n > 1 ? `${basePath}?page=${n}` : basePath);
  const navPath = (n) => `${basePath}${query({ sub, series, page: n > 1 ? n : null })}`;

  // Defaults (pageCopy above); Admin → SEO Pages (/category/<slug>) can override
  // them, and adds the intro text + FAQs above the footer (SeoPageContent).
  const { title, description } = copy;

  const structuredData = [
    {
      '@context': 'https://schema.org', '@type': 'CollectionPage', name, url: `${SITE}${pagePath(page)}`,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: pageItems.map(({ p, href }, i) => ({ '@type': 'ListItem', position: (page - 1) * PER_PAGE + i + 1, url: `${SITE}${href}`, name: p.productName })),
      },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE}/products` },
        { '@type': 'ListItem', position: 3, name: CATEGORY_LABEL[catName] || catName, item: `${SITE}${catPath}` },
        ...(dbSub ? [{ '@type': 'ListItem', position: 4, name, item: `${SITE}${basePath}` }] : []),
      ],
    },
  ];

  return (
    <div className="shop-listing-page font-inter bg-paper text-ink min-h-screen">
      <SEOHead
        title={page > 1 ? `${title} - Page ${page}` : title}
        description={description}
        url={pagePath(page)}
        image={category.image || undefined}
        // Fewer than 3 items is a thin page: keep it out of the index until it grows.
        // ?sub views show a narrowed list under the plain canonical: noindex (SEOHead: noindex, nofollow)
        noIndex={!indexable || !!row || !!series}
        structuredData={structuredData}
      />

      <div className="max-w-[1280px] mx-auto px-5 pt-5 md:pt-8">
        <nav aria-label="Breadcrumb" className="text-[12px] md:text-[13px] text-faint mb-3">
          <Link to="/" className="hover:text-brand">Home</Link> / <Link to="/products" className="hover:text-brand">Shop</Link> / {dbSub
            ? <><Link to={catPath} className="hover:text-brand">{CATEGORY_LABEL[catName] || catName}</Link> / <span className="text-ink">{name}</span></>
            : row
            ? <><Link to={basePath} className="hover:text-brand">{name}</Link> / <span className="text-ink">{row.title}</span></>
            : <span className="text-ink">{name}</span>}
        </nav>
        {/* the sale, announced once per page (no longer repeated on every card) */}
        <SaleBanner className="mb-4" />
        <h1 className="font-inter text-[32px] md:text-[44px] font-semibold leading-tight tracking-tight">{row ? row.title : copy.h1}</h1>
        {browse}
      </div>

      <section className="max-w-[1280px] mx-auto px-5 pt-5 pb-28 flex gap-8 [overflow-anchor:none]">
        <ShopFilterSidebar items={allItems} filters={filters} setFilters={setFilters} />
        <div ref={gridRef} aria-busy={switching} className={`flex-1 min-w-0 transition-opacity duration-200 motion-reduce:transition-none ${switching ? 'opacity-40' : ''}`}>
        <div className="mb-3 flex items-center justify-between gap-2 sm:gap-3">
          <ShopFilterButton items={allItems} filters={filters} setFilters={setFilters} resultCount={items.length} />
          <p className="ml-auto whitespace-nowrap text-xs text-muted sm:text-sm">{items.length} of {allItems.length} items</p>
          <ShopSort value={sort} onChange={setSort} />
        </div>
        <ActiveFilterChips filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} />
        {items.length === 0 && (
          <div className="text-center py-20 border border-hair bg-white">
            <p className="font-extrabold text-lg">No products match these filters</p>
            <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="mt-3 text-sm font-bold text-brand hover:underline">Clear filters</button>
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 md:gap-4">
          {pageItems.map(({ key, p, href, soldOut }, i) => (
            <RevealCard key={key} index={i}>
              <UnProductCard
                p={p}
                href={href}
                index={i}
                listId={`category_${category.slug}`}
                listName={`Category: ${name}`}
                showStock
                outOfStock={soldOut}
                priority={i < 2}
              />
            </RevealCard>
          ))}
        </div>

        {totalPages > 1 && (
          <nav aria-label="Pagination" className="flex items-center justify-center gap-2 mt-10">
            {page > 1 && <Link to={navPath(page - 1)} rel="prev" className="px-4 py-2 border border-hair rounded-lg text-sm font-semibold hover:border-ink">Previous</Link>}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              n === page
                ? <span key={n} aria-current="page" className="px-3.5 py-2 rounded-lg text-sm font-bold bg-ink text-white">{n}</span>
                : <Link key={n} to={navPath(n)} className="px-3.5 py-2 border border-hair rounded-lg text-sm font-semibold hover:border-ink">{n}</Link>
            ))}
            {page < totalPages && <Link to={navPath(page + 1)} rel="next" className="px-4 py-2 border border-hair rounded-lg text-sm font-semibold hover:border-ink">Next</Link>}
          </nav>
        )}
        </div>
      </section>

      {stories.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-5 pb-12" aria-labelledby="stories-heading">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <h2 id="stories-heading" className="text-2xl md:text-3xl font-extrabold tracking-tight">The stories behind the swords</h2>
            <Link to={`/blog#${category.slug}`} className="text-sm font-bold text-brand hover:underline">All {name} stories →</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-5">
            {stories.map((p) => (
              <Link key={p.slug} to={`/blog/${p.slug}`} className="group bg-white border border-hair rounded-2xl overflow-hidden hover:border-ink transition-colors flex gap-4 p-3">
                {p.coverImage && <img src={p.coverImage} alt={p.coverAlt || p.title} loading="lazy" className="w-24 h-24 object-cover rounded-xl shrink-0" />}
                <span className="flex flex-col min-w-0">
                  <span className="font-extrabold leading-snug group-hover:text-brand line-clamp-2">{p.title}</span>
                  {p.excerpt && <span className="text-sm text-muted line-clamp-2 mt-1">{p.excerpt}</span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

    </div>
  );
};

export default CategoryPage;
