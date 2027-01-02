import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePrefetch } from '../store/api/productsApi';
import { preloadPageForPath } from '../pages';

// Phones show this many chips, then "+N more". They wrap: nothing to scroll sideways.
const PHONE_LIMIT = 6;

const CHIP = 'shop-category-pill gl-press min-h-11 items-center justify-center border px-3 py-2 text-center text-[13px] font-medium leading-tight md:min-h-10';
const chipTone = (on) => (on ? 'bg-brand text-white border-brand' : 'bg-white text-ink border-hair hover:border-ink');

const Chips = ({ chips, label }) => {
  const [all, setAll] = useState(false);
  // The router draws the next page before it swaps, so the tapped chip lights up
  // by itself until the page catches up.
  const current = chips.find((c) => c.active)?.key;
  const [tapped, setTapped] = useState(null);
  if (tapped && tapped.from !== current) setTapped(null);
  // Back before the next page arrived: that page never comes.
  useEffect(() => {
    const clear = () => setTapped(null);
    window.addEventListener('popstate', clear);
    return () => window.removeEventListener('popstate', clear);
  }, []);
  const on = (c) => (tapped ? c.key === tapped.key : c.active);
  const tap = (e, c) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) setTapped({ key: c.key, from: current }); };
  const prefetchCategory = usePrefetch('getCategoryBySlug');
  // One left over is shown, not hidden behind "+1 more". The current chip always shows.
  const collapses = chips.length > PHONE_LIMIT + 1;
  const extra = (c, i) => collapses && i >= PHONE_LIMIT && !c.active;
  const hiddenCount = chips.filter(extra).length;
  // The page starts loading on press, so it is mostly there when the click lands.
  const warm = (c) => {
    preloadPageForPath(c.to.split('?')[0]);
    if (c.slug) prefetchCategory(c.slug);
  };
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2 p-1 md:gap-2.5">
      {chips.map((c, i) => (
        <Link key={c.key} to={c.to} replace={c.replace} aria-current={c.active ? 'page' : undefined} onPointerDown={() => warm(c)} onClick={(e) => tap(e, c)}
          className={`${CHIP} ${chipTone(on(c))} ${!extra(c, i) ? 'flex' : all ? 'shop-chip-in flex' : 'hidden md:flex'}`}>{c.label}</Link>
      ))}
      {collapses && (
        <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)}
          className={`${CHIP} flex border-transparent font-semibold text-ink underline underline-offset-4 md:hidden`}>
          {all ? 'Show less' : `+${hiddenCount} more`}
        </button>
      )}
    </nav>
  );
};

/**
 * "Browse by" switch of every shop page (Shop All and /category/*): Category,
 * Type and Series, one set of chips at a time.
 *
 * `tabs`: [{ key, label, value?, navLabel, chips: [{ key, label, to, active, slug?, replace? }] }];
 * `value` is a pick made in that tab that the page title does not show.
 * `initial` is the tab open first; it applies again when `pageKey` changes.
 * Every panel stays in the HTML, so crawlers see all the links.
 */
const ShopBrowse = ({ tabs, initial, pageKey, className = '' }) => {
  const id = useId();
  const [tab, setTab] = useState(initial);
  const [prevKey, setPrevKey] = useState(pageKey);
  if (pageKey !== prevKey) { setPrevKey(pageKey); setTab(initial); }
  const at = Math.max(0, tabs.findIndex((t) => t.key === tab));
  if (!tabs.length) return null;

  return (
    <div className={className}>
      {tabs.length > 1 && (
        <div role="group" aria-label="Browse by" className="shop-browse-tabs relative grid w-full border border-hair bg-white p-1 md:w-[420px]"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          <span aria-hidden="true" className="shop-browse-thumb absolute inset-y-1 left-1 bg-ink"
            style={{ width: `calc((100% - 8px) / ${tabs.length})`, transform: `translateX(${at * 100}%)` }} />
          {tabs.map((t, i) => (
            <button key={t.key} type="button" aria-pressed={i === at} aria-controls={`${id}-${t.key}`} onClick={() => setTab(t.key)}
              className={`shop-browse-tab relative min-h-11 truncate px-2 text-[13px] font-semibold md:min-h-9 ${i === at ? 'text-white' : 'text-muted hover:text-ink'}`}>
              {t.value ? `${t.label}: ${t.value}` : t.label}
            </button>
          ))}
        </div>
      )}
      {tabs.map((t, i) => (
        <div key={t.key} id={`${id}-${t.key}`} inert={i !== at} className={`shop-browse-panel -mx-1 ${i === at ? 'is-open' : ''}`}>
          <div><div className="pt-2"><Chips chips={t.chips} label={t.navLabel} /></div></div>
        </div>
      ))}
    </div>
  );
};

export default ShopBrowse;
