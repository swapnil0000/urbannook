import { useEffect, useMemo } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { useGetCategoryBySlugQuery, useGetCategoriesQuery, useGetBlogPostsQuery } from '../../store/api/productsApi';
import SEOHead from '../../component/SEOHead';
import UnProductCard from '../../component/UnProductCard';
import RevealCard from '../../component/RevealCard';
import ScrollRow from '../../component/ScrollRow';
import SaleBanner from '../../component/festive/SaleBanner';
import { ShopFilterSidebar, ShopFilterButton, ShopSort, ActiveFilterChips } from '../../component/ShopFilters';
import { useSessionState } from '../../hooks/useSessionState';
import { EMPTY_FILTERS, applyShopFilters, sortShopItems } from '../../utils/shopFilters';
import { toItems } from '../../utils/shopItems';
import { shopPills } from '../../utils/shopPills';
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

const CategoryPage = () => {
  // :sub = a sub-category page (/category/lamp/desk-lamps), subs from Admin → Categories
  const { slug, sub: subParam } = useParams();
  const [searchParams] = useSearchParams();
  const { data, isLoading, error } = useGetCategoryBySlugQuery(slug);
  const { data: allRes } = useGetCategoriesQuery();
  // A franchise page (/category/demon-slayer …) ends with that franchise's journal
  // posts; the API returns none for other slugs. Same args as entry-server.jsx.
  const { data: storiesRes } = useGetBlogPostsQuery({ series: slug, limit: 6 });
  const stories = storiesRes?.data || [];

  const category = data?.data;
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
  // Anime is browsed by type (LED Katanas, Action Figures …), not by a row mixing
  // categories and series. Only types that have a product; series stay in the header menu.
  const types = useMemo(() => (category?.name === 'Anime' ? ANIME_ROWS.filter((r) => (category.products || []).some(r.match)) : []), [category]);
  // ?series=dragon-ball narrows the Anime page (or one type of it) to a franchise.
  const askedSeries = searchParams.get('series');
  const { seriesChips, series, allItems } = useMemo(() => {
    const only = subRow(sub);
    const typeItems = toItems((category?.products || []).filter((p) => (!only || only.match(p)) && (!subIds || subIds.has(p.productId))));
    // Known series keep their order; ones typed in Admin follow.
    const found = new Map(category?.name === 'Anime' ? typeItems.map(seriesOfItem).filter(Boolean).map((s) => [s.slug, s]) : []);
    const chips = [...SERIES.filter((s) => found.has(s.slug)), ...[...found.values()].filter((s) => !SERIES.some((k) => k.slug === s.slug))];
    const active = chips.find((s) => s.slug === askedSeries)?.slug || null;
    return { seriesChips: chips, series: active, allItems: active ? typeItems.filter((x) => seriesOfItem(x)?.slug === active) : typeItems };
  }, [category, sub, subIds, askedSeries]);
  const query = (parts) => { const q = new URLSearchParams(Object.entries(parts).filter(([, v]) => v)).toString(); return q ? `?${q}` : ''; };
  // Availability / price filters: client state only (see ShopFilters), reset per category.
  const [filters, setFilters] = useSessionState(`shop:${slug}${subParam ? `/${subParam}` : ''}:filters`, EMPTY_FILTERS);
  const [sort, setSort] = useSessionState(`shop:${slug}${subParam ? `/${subParam}` : ''}:sort`, 'featured');
  // Filters and sort start fresh on every category.
  const items = useMemo(() => sortShopItems(applyShopFilters(allItems, filters), sort), [allItems, filters, sort]);
  const totalPages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const page = Math.min(Math.max(1, parseInt(searchParams.get('page'), 10) || 1), totalPages);
  const pageItems = useMemo(() => items.slice((page - 1) * PER_PAGE, page * PER_PAGE), [items, page]);
  // Chips: every other page that is worth a visit (indexable), categories first.
  const pills = useMemo(() => shopPills(allRes?.data || [], slug), [allRes, slug]);

  useEffect(() => { window.scrollTo(0, 0); }, [slug, subParam, page]);
  useEffect(() => {
    if (!category || !pageItems.length) return;
    trackViewItemList?.({
      listName: `Category: ${category.name}${dbSub ? ` > ${dbSub.name}` : ''}`,
      listId: `category_${category.slug}${dbSub ? `_${dbSub.slug}` : ''}`,
      items: pageItems.map(({ p }, i) => ({ itemId: p.productId, itemName: p.productName, price: p.variantDetails?.[0]?.variantPrice || 0, index: i })),
    });
  }, [category, dbSub, pageItems]);

  if (isLoading) {
    return <div className="min-h-[70vh] grid place-items-center bg-surface"><div className="w-12 h-12 border-2 border-brand border-t-transparent rounded-full animate-spin" /></div>;
  }
  if (category && movedSub) return <Navigate replace to={`/category/${category.slug}/${movedSub.slug}`} />;
  if (category && legacyDbSub) return <Navigate replace to={`/category/${category.slug}/${legacyDbSub.slug}`} />;
  if (error?.status === 404 || (!error && !category) || (subParam && !dbSub)) return <NotFound />;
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
        {/* sub-categories of this category (Admin → Categories), on every screen size: All · Desk Lamps · Floor Lamps */}
        {subs.length > 0 && (
          <nav aria-label={`${CATEGORY_LABEL[catName] || catName} types`}>
            <ScrollRow className="mt-4" activeKey={dbSub?.slug || 'all'} hideControls>
              <Link to={catPath} aria-current={!dbSub ? 'page' : undefined}
                className={`shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap border ${!dbSub ? 'bg-brand text-white border-brand' : 'bg-white border-hair hover:border-ink'}`}>All {CATEGORY_LABEL[catName] || catName}</Link>
              {subs.map((x) => (
                <Link key={x.slug} to={`${catPath}/${x.slug}`} aria-current={dbSub?.slug === x.slug ? 'page' : undefined}
                  className={`shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap border ${dbSub?.slug === x.slug ? 'bg-brand text-white border-brand' : 'bg-white border-hair hover:border-ink'}`}>{x.name}</Link>
              ))}
            </ScrollRow>
          </nav>
        )}
        {types.length > 0 && subs.length === 0 && (
          <nav aria-label="Anime types">
            <ScrollRow className="mt-4" activeKey={sub || 'all'} hideControls>
              {[{ key: null, title: 'All Anime' }, ...types].map((r) => (
                <Link key={r.key || 'all'} to={`${catPath}${query({ sub: r.key })}`} aria-current={sub === r.key ? 'page' : undefined}
                  className={`shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap border ${sub === r.key ? 'bg-brand text-white border-brand' : 'bg-white border-hair hover:border-ink'}`}>{r.title}</Link>
              ))}
            </ScrollRow>
          </nav>
        )}
        {seriesChips.length > 1 && subs.length === 0 && (
          <nav aria-label="Anime series">
            <ScrollRow className="mt-2" activeKey={series || 'all'} hideControls>
              {[{ slug: null, name: 'All series' }, ...seriesChips].map((s) => (
                <Link key={s.slug || 'all'} to={`${catPath}${query({ sub, series: s.slug })}`} replace aria-current={series === s.slug ? 'true' : undefined}
                  className={`shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap border ${series === s.slug ? 'bg-ink text-white border-ink' : 'bg-white border-hair hover:border-ink'}`}>{s.name}</Link>
              ))}
            </ScrollRow>
          </nav>
        )}
        {/* phones: no pills (same as Shop All); desktop keeps them */}
        {pills.length > 0 && types.length === 0 && (
          <nav aria-label="Shop categories" className="hidden md:block">
            <ScrollRow className="mt-4" activeKey={slug} hideControls>
              <Link to="/products" className="shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap bg-white border border-hair hover:border-ink">All</Link>
              {/* same fixed order as Shop All; the current one is highlighted in place */}
              {pills.map((c) => (
                <Link key={c.slug} to={`/category/${c.slug}`} aria-current={c.slug === slug ? 'page' : undefined}
                  className={`shop-category-pill gl-press flex min-h-10 shrink-0 items-center justify-center px-3 py-2 text-center text-[13px] font-medium leading-tight whitespace-nowrap border ${c.slug === slug ? 'bg-brand text-white border-brand' : 'bg-white border-hair hover:border-ink'}`}>{CATEGORY_LABEL[c.name] || c.name}</Link>
              ))}
            </ScrollRow>
          </nav>
        )}
      </div>

      <section className="max-w-[1280px] mx-auto px-5 pt-5 pb-28 flex gap-8 [overflow-anchor:none]">
        <ShopFilterSidebar items={allItems} filters={filters} setFilters={setFilters} />
        <div className="flex-1 min-w-0">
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
