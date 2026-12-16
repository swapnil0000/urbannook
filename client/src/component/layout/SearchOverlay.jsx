import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useGetProductsQuery, useGetTopSearchTermsQuery } from '../../store/api/productsApi';
import { toItems } from '../../utils/shopItems';
import { sortShopItems } from '../../utils/shopFilters';
import { subRow } from '../../utils/shopRows';
import { searchItems } from '../../utils/productSearch';
import { createSearchLog } from '../../utils/searchLog';
import SearchRequestForm from './SearchRequestForm';

const LEAVE_MS = 200;
// Shortcuts offered before typing (and after a search that found nothing): each
// opens that section's page (the same rows as Shop All).
// The API's largest page. The catalogue is far below it (14 products, Dec 2026).
const CATALOGUE = { page: 1, limit: 48 };
const SHORTCUTS = [
  ...['figures', 'ledkatana', 'katana'].map(subRow).map((r) => [r.title, r.more]),
  ['Lamps', '/category/lamp'],
  [subRow('kunai').title, subRow('kunai').more],
];
const PRICE_SORTS = [['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low']];
const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';

/* Header search: type and the matching designs appear below. The whole
   catalogue is one request, filtered in the browser, so a variant is found by
   its own name ("vegito", "shusui") and typing sends nothing to the server.
   Mounted only while open. */
const SearchOverlay = ({ onClose }) => {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false); // drives the enter / leave transition
  const closing = useRef(null);
  // fade out first, then unmount
  const close = () => {
    if (closing.current) return;
    setOpen(false);
    closing.current = setTimeout(onClose, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : LEAVE_MS);
  };
  const inputRef = useRef(null);
  const panelRef = useRef(null);
  const { data, isLoading, isError, refetch } = useGetProductsQuery(CATALOGUE);
  // What other shoppers searched for. Server-side it is the last 30 days,
  // searches that found something, and only words enough people asked for.
  const { data: popular } = useGetTopSearchTermsQuery();
  const items = useMemo(() => toItems(data?.data?.listofPublishedProducts || data?.data?.products || []), [data]);
  const [sort, setSort] = useState(null); // null = best match first
  // `correction` is the wording actually searched for, set whenever it differs
  // from what was typed - a rewritten phrase ("gta6") or a corrected spelling
  // ("narutp"). Said once, in the status line below, alongside the typed text.
  const { items: hits, correction } = useMemo(() => searchItems(items, term), [items, term]);
  const matches = useMemo(() => (sort ? sortShopItems(hits, sort) : hits), [hits, sort]);
  const typed = term.trim().length > 0;
  const [searchLog] = useState(createSearchLog);
  const found = matches.length;
  useEffect(() => { if (data) searchLog.note(term, found); }, [data, term, found, searchLog]);
  useEffect(() => () => searchLog.flush(), [searchLog]); // closed, or a result was opened

  useEffect(() => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    const { scrollbarGutter } = document.documentElement.style;
    // keep the scrollbar's space, so locking the page does not shift it sideways
    if (window.innerWidth > document.documentElement.clientWidth) document.documentElement.style.scrollbarGutter = 'stable';
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus({ preventScroll: true });
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(closing.current);
      document.body.style.overflow = overflow;
      document.documentElement.style.scrollbarGutter = scrollbarGutter;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const focusable = panelRef.current.querySelectorAll('input, button:not(:disabled), a[href]');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (typed && matches[0]) { onClose(); navigate(matches[0].href); }
  };


  return createPortal(
    <div className="fixed inset-0 z-[100] font-inter">
      <div className={`absolute inset-0 bg-ink/60 transition-opacity duration-200 ease-out motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`} onClick={close} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Search products" onKeyDown={onKeyDown}
        className={`relative mx-auto flex h-full w-full max-w-[680px] flex-col bg-paper text-ink transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none sm:mt-20 sm:h-[min(560px,calc(100dvh-7rem))] sm:border sm:border-hair sm:shadow-2xl ${open ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}>
        <form role="search" onSubmit={onSubmit} className="flex items-center gap-2 border-b border-hair bg-white p-3">
          <input ref={inputRef} type="search" name="q" autoComplete="off" enterKeyHint="search" value={term} onChange={(e) => setTerm(e.target.value)}
            aria-label="Search products" placeholder="Search katanas, figures, lamps…"
            className={`h-11 min-w-0 flex-1 border border-hair bg-white px-3 text-base ${focusRing}`} />
          <button type="button" onClick={close} className={`h-11 px-3 text-sm font-semibold hover:text-brand ${focusRing}`}>Close</button>
        </form>

        {typed && matches.length > 1 && (
          <div role="group" aria-label="Sort results" className="flex flex-wrap gap-2 px-4 pt-3">
            {PRICE_SORTS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort((v) => (v === key ? null : key))}
                className={`gl-press min-h-10 border px-3 text-[13px] font-medium ${sort === key ? 'border-ink bg-ink text-white' : 'border-hair bg-white hover:border-ink'} ${focusRing}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <p role="status" aria-atomic="true" className="px-4 pt-3 text-xs text-muted">
          {isLoading ? 'Loading products…'
            : isError ? 'Could not load products.'
            : !typed ? 'Type a name, or pick one:'
            : matches.length === 0 ? `No products match “${term.trim()}”. Try one of these:`
            : correction ? `No match for “${term.trim()}”. Showing ${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${correction}”.`
            : `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`}
        </p>
        {/* Sections first, directly under the prompt. They wrap onto a second
            line rather than scrolling sideways: a row that scrolls hides what is
            in it, and there are only five. */}
        {!isLoading && !isError && (!typed || matches.length === 0) && (
          <nav aria-label="Popular sections" className="flex flex-wrap gap-2 px-4 pt-3">
            {SHORTCUTS.map(([label, to]) => (
              <Link key={to} to={to} onClick={onClose}
                className={`gl-press flex min-h-10 items-center whitespace-nowrap border border-hair bg-white px-3 text-[13px] font-medium hover:border-ink ${focusRing}`}>
                {label}
              </Link>
            ))}
          </nav>
        )}
        {/* Then what people are actually searching for. Its own line below the
            sections, so the two never read as one list. */}
        {!typed && popular?.length > 0 && (
          <div className="px-4 pt-4">
            <p className="text-xs text-muted">Popular searches</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {popular.map(({ term }) => (
                <button key={term} type="button" onClick={() => { setTerm(term); inputRef.current?.focus(); }}
                  className={`gl-press flex min-h-10 items-center whitespace-nowrap border border-hair bg-white px-3 text-[13px] font-medium hover:border-ink ${focusRing}`}>
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
        {isError && <button type="button" onClick={refetch} className={`mx-4 mt-2 self-start text-sm font-bold text-brand hover:underline ${focusRing}`}>Retry</button>}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {!isLoading && !isError && typed && matches.length === 0 && <SearchRequestForm term={term.trim()} />}
        <ul className="p-2">
          {isLoading && [0, 1, 2, 3].map((n) => <li key={n} aria-hidden="true" className="m-2 h-14 animate-pulse bg-white motion-reduce:animate-none" />)}
          {typed && matches.map(({ key, p, href, soldOut, price }) => (
            <li key={key}>
              <Link to={href} onClick={onClose} className={`flex items-center gap-3 p-2 hover:bg-white ${focusRing}`}>
                <img src={p.variantDetails?.[0]?.variantImage?.[0] || p.productImg} alt="" width="56" height="56" loading="lazy" className="h-14 w-14 shrink-0 border border-hair bg-white object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-semibold leading-snug">{p.productName}</span>
                  <span className="text-xs text-muted">{p.productCategory}{soldOut ? ' · Sold out' : ''}</span>
                </span>
                {price > 0 && <span className="shrink-0 text-sm font-bold tabular-nums">₹{price.toLocaleString('en-IN')}</span>}
              </Link>
            </li>
          ))}
        </ul>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default SearchOverlay;
