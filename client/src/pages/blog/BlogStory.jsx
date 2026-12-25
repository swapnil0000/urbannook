import { useState } from 'react';
import { Link } from 'react-router-dom';
import ShopProductCard from '../../component/ShopProductCard';
import { trackSelectItem } from '../../utils/analytics';
import { getSupportWhatsAppUrl, WA_SOURCE } from '../../utils/contactHelper';
import BlogTracker from './BlogTracker';

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

// Click-to-play YouTube: only the thumbnail loads until the reader presses play.
const Video = ({ id, title }) => {
  const [play, setPlay] = useState(false);
  return (
    <figure className="mt-10 relative aspect-video rounded-2xl overflow-hidden bg-[#0e1530]">
      {play ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="absolute inset-0 w-full h-full" />
      ) : (
        <button type="button" onClick={() => setPlay(true)} className="absolute inset-0 w-full h-full group" aria-label={`Play video: ${title}`}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-white/95 text-[#0e1530] grid place-items-center text-xl pl-1" aria-hidden="true">▶</span>
        </button>
      )}
    </figure>
  );
};

// One shoppable pick (sidebar, mobile strip): a real <a href> to the exact variant.
const Pick = ({ pick, index, listId, listName, placement }) => (
  <Link
    to={pick.href}
    onClick={() => trackSelectItem({ itemId: pick.productId, sku: pick.sku, itemName: pick.productName, itemVariant: pick.name, price: pick.price, listId, listName, index, placement })}
    className="ny-pick group"
  >
    <img src={pick.image} alt={pick.name} loading="lazy" className="w-[72px] h-[72px] rounded-xl object-cover bg-[#f4f1ea] shrink-0" />
    <span className="flex flex-col min-w-0 flex-1">
      <span className="text-[14px] font-semibold leading-snug line-clamp-2">{pick.name}</span>
      <span className="mt-1 flex items-baseline gap-2 flex-wrap text-[14px]">
        <span className="font-bold">{inr(pick.price)}</span>
        {pick.mrp > pick.price && <span className="text-xs line-through text-[#8a8f98]">{inr(pick.mrp)}</span>}
      </span>
      <span className={`mt-1 text-[12.5px] font-bold ${pick.oos ? 'text-[#8a8f98]' : 'text-[#b7791f] group-hover:underline'}`}>{pick.oos ? 'Out of stock · View' : 'Shop now →'}</span>
    </span>
  </Link>
);

/**
 * /blog/:slug, every post: one clean, simple layout (midnight + soft gold, plain
 * sans-serif type). The words and links come from blogTheme.storyTheme (New Year,
 * gift / Secret Santa, or a normal story with its series links). Product zones and
 * tracking hooks: data-blog-prose / data-blog-zone are read by BlogTracker.
 * Replaced the "old Japan" journal style on 25 Dec 2026.
 */
export default function BlogStory({ post, theme, picks, shopPicks, firstPick, listId, listName, reviews }) {
  const [zoom, setZoom] = useState(null);
  const select = (pick, index, placement) => () => trackSelectItem({ itemId: pick.productId, sku: pick.sku, itemName: pick.productName, itemVariant: pick.name, price: pick.price, listId, listName, index, placement });

  return (
    <div className={`ny-page font-inter min-h-screen ${firstPick ? 'pb-20 lg:pb-0' : ''}`}>
      {/* Secret Santa posts after 25 Dec: stay live for Google, but send readers on to New Year. */}
      {theme.seasonOver && (
        <Link to={theme.seasonOver.to} className="season-over">
          <span>{theme.seasonOver.text}</span> <span aria-hidden="true">→</span>
        </Link>
      )}
      {/* ── Hero: midnight sky, title left, cover photo right ── */}
      <header className="ny-hero">
        <div className="relative max-w-[1160px] mx-auto px-5 pt-8 pb-12 md:pt-12 md:pb-16 grid md:grid-cols-[1.05fr_1fr] gap-8 md:gap-12 items-center">
          <div className="order-2 md:order-1">
            <nav aria-label="Breadcrumb" className="text-[13px] text-white/60 mb-5">
              <Link to="/" className="hover:text-white">Home</Link> <span className="mx-1">/</span> <Link to="/blog" className="hover:text-white">Journal</Link>
            </nav>
            <p className="ny-kicker">{theme.kicker}</p>
            <h1 className="ny-title">{post.title}</h1>
            {post.excerpt && <p className="mt-4 text-[17px] leading-relaxed text-white/80 max-w-[560px]">{post.excerpt}</p>}
            <p className="mt-5 text-[13px] text-white/55">
              {post.author || 'UrbanNook'}{post.publishedAt ? ` · ${date(post.publishedAt)}` : ''}{post.readingMinutes ? ` · ${post.readingMinutes} min read` : ''}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {shopPicks.length > 0 && <a href="#shop" className="ny-btn ny-btn-gold">{theme.shopCta}</a>}
              {theme.whatsapp && (
                <a href={getSupportWhatsAppUrl(theme.whatsapp.text, WA_SOURCE[theme.whatsapp.source])} target="_blank" rel="noopener noreferrer" className="ny-btn ny-btn-ghost">
                  <i className="fa-brands fa-whatsapp" aria-hidden="true" /> {theme.whatsapp.label}
                </a>
              )}
            </div>
          </div>
          {post.coverImage && (
            <div className="order-1 md:order-2">
              <img src={post.coverImage} alt={post.coverAlt || post.title} fetchPriority="high" className="ny-cover" />
            </div>
          )}
        </div>
      </header>

      {/* Related links one tap away (other New Year posts, budget guides, the series): internal links for Google too. */}
      {theme.links && (
        <nav aria-label={theme.links.label.replace(/:$/, '')} className="border-b border-[#ece7dc] bg-white">
          <div className="max-w-[1160px] mx-auto px-5 py-3 overflow-x-auto gl-hscroll">
            <div className="flex gap-2 w-max items-center">
              <span className="text-[13px] font-semibold text-[#6b7280] mr-1">{theme.links.label}</span>
              {theme.links.items.map((m) => <Link key={m.to} to={m.to} className="ny-chip">{m.label}</Link>)}
            </div>
          </div>
        </nav>
      )}

      {/* ── Story + sticky picks (desktop) ── */}
      <div className={`max-w-[1160px] mx-auto px-5 pt-10 pb-10 ${picks.length ? 'lg:grid lg:grid-cols-[minmax(0,700px)_300px] lg:gap-14 lg:justify-center' : ''}`}>
        <article className={picks.length ? '' : 'max-w-[700px] mx-auto'}>
          {picks.length > 0 && (
            <div className="lg:hidden -mx-5 px-5 mb-8 overflow-x-auto gl-hscroll" data-blog-zone="strip">
              <p className="ny-label mb-3">{theme.picksLabel}</p>
              <div className="flex gap-3 w-max pb-2">
                {picks.map((pick, i) => <div key={pick.key} className="w-[270px]"><Pick pick={pick} index={i} listId={listId} listName={listName} placement="strip" /></div>)}
              </div>
            </div>
          )}

          {post.videoId && <Video id={post.videoId} title={post.title} />}
          <div className="ny-prose" data-blog-prose dangerouslySetInnerHTML={{ __html: post.contentHtml || '' }} />

          {firstPick && (
            <aside className="ny-endcard" data-blog-zone="endcard">
              <img src={firstPick.image} alt={firstPick.name} loading="lazy" />
              <div>
                <p className="ny-label">{theme.endLabel}</p>
                <p className="text-xl font-extrabold leading-snug mt-1">{firstPick.name}</p>
                <p className="mt-2"><span className="font-bold text-lg">{inr(firstPick.price)}</span>{firstPick.mrp > firstPick.price && <span className="ml-2 line-through text-[#8a8f98]">{inr(firstPick.mrp)}</span>}</p>
                <p className="text-sm text-[#6b7280] mt-1">Gift wrap · Partial COD · Delivered across India</p>
                <Link to={firstPick.href} onClick={select(firstPick, 0, 'endcard')} className="ny-btn ny-btn-dark mt-4">{firstPick.oos ? 'View this piece' : 'Shop now'}</Link>
              </div>
            </aside>
          )}

          {theme.next.length > 0 && (
            <section className="mt-12" aria-label="Keep reading">
              <p className="ny-label">Keep reading</p>
              <div className="grid sm:grid-cols-2 gap-3 mt-3">
                {theme.next.map((m) => (
                  <Link key={m.to} to={m.to} className="ny-next">
                    <span>{m.label}</span><span aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {picks.length > 0 && (
          <aside className="hidden lg:block" aria-label="Products in this story" data-blog-zone="sidebar">
            <div className="sticky top-24">
              <p className="ny-label">{theme.picksLabel}</p>
              <p className="text-xl font-extrabold mt-1 mb-4">{theme.shopCta}</p>
              <div className="flex flex-col gap-3">
                {picks.map((pick, i) => <Pick key={pick.key} pick={pick} index={i} listId={listId} listName={listName} placement="sidebar" />)}
              </div>
              <p className="text-xs text-[#6b7280] mt-4">Gift wrap available · Partial COD</p>
            </div>
          </aside>
        )}
      </div>

      {firstPick && (
        <Link to={firstPick.href} onClick={select(firstPick, 0, 'sticky')} className="ny-sticky lg:hidden" data-sticky-buybar>
          <img src={firstPick.image} alt="" className="w-11 h-11 object-cover rounded-lg" />
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold truncate">{firstPick.name}</span>
            <span className="block text-sm">{inr(firstPick.price)}</span>
          </span>
          <span className="ny-btn ny-btn-dark !py-2 !px-4 !text-sm">Shop</span>
        </Link>
      )}

      {reviews.length > 0 && (
        <section className="bg-white border-y border-[#ece7dc]">
          <div className="max-w-[1100px] mx-auto px-5 py-14">
            <p className="ny-label text-center">From our customers</p>
            <h2 className="text-2xl md:text-3xl font-extrabold text-center mt-1">In real rooms, on real desks</h2>
            <div className="columns-2 md:columns-3 gap-4 mt-8 [&>*]:mb-4">
              {reviews.flatMap((r, ri) => r.images.map((src, ii) => (
                <figure key={`${ri}-${ii}`} className="break-inside-avoid rounded-2xl overflow-hidden border border-[#ece7dc] bg-[#fbfaf7]">
                  <button type="button" onClick={() => setZoom({ src, name: r.name })} className="block w-full" aria-label={`Open photo from ${r.name}`}>
                    <img src={src} alt={`Customer photo from ${r.name}`} loading="lazy" className="w-full" />
                  </button>
                  {ii === 0 && (
                    <figcaption className="p-3">
                      <span aria-label={`${r.rating} out of 5`} className="text-[#d9a441] tracking-widest text-sm">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                      <p className="text-sm leading-relaxed mt-1 line-clamp-3">“{r.text}”</p>
                      <p className="text-xs mt-2 text-[#6b7280]">{r.name}</p>
                    </figcaption>
                  )}
                </figure>
              )))}
            </div>
          </div>
        </section>
      )}

      {shopPicks.length > 0 && (
        <section id="shop" className="max-w-[1100px] mx-auto px-5 py-14 scroll-mt-24" data-blog-zone="shop">
          <p className="ny-label text-center">{theme.shopKicker}</p>
          <h2 className="text-2xl md:text-3xl font-extrabold text-center mt-1 mb-8">{theme.shopTitle}</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {shopPicks.map((pick, i) => (
              <ShopProductCard key={pick.key} href={pick.href} onClick={select(pick, i, 'shop')} title={pick.name} image={pick.image} secondaryImage={pick.secondaryImage} price={pick.price} mrp={pick.mrp} showStock={pick.oos} outOfStock={pick.oos} />
            ))}
          </div>
        </section>
      )}

      <BlogTracker slug={post.slug} listId={listId} listName={listName} picks={picks} shopPicks={shopPicks} />

      {zoom && (
        <div role="dialog" aria-modal="true" aria-label="Customer photo" className="fixed inset-0 z-50 bg-black/85 grid place-items-center p-4" onClick={() => setZoom(null)}>
          <img src={zoom.src} alt={`Customer photo from ${zoom.name}`} className="max-h-[85vh] max-w-full rounded-lg" />
          <button type="button" className="absolute top-4 right-5 text-white text-3xl" aria-label="Close">×</button>
        </div>
      )}

      <style>{`
        .season-over { display:flex; justify-content:center; gap:.5rem; padding:.75rem 1rem; background:#d9a441; color:#1b1405; font-weight:700; font-size:.95rem; text-align:center; }
        .season-over:hover { background:#e6b558; }
        .ny-page { --night:#0e1530; --gold:#d9a441; --gold-d:#b7791f; --ink:#141824; --line:#ece7dc; background:#fbfaf7; color:var(--ink); }
        .ny-hero { position:relative; color:#fff; overflow:hidden;
          background:
            radial-gradient(1.5px 1.5px at 12% 22%, rgba(255,255,255,.7) 50%, transparent 51%),
            radial-gradient(1px 1px at 28% 68%, rgba(255,255,255,.55) 50%, transparent 51%),
            radial-gradient(1.5px 1.5px at 46% 14%, rgba(255,255,255,.6) 50%, transparent 51%),
            radial-gradient(1px 1px at 63% 82%, rgba(255,255,255,.5) 50%, transparent 51%),
            radial-gradient(1.5px 1.5px at 84% 30%, rgba(255,255,255,.65) 50%, transparent 51%),
            radial-gradient(1px 1px at 92% 72%, rgba(255,255,255,.5) 50%, transparent 51%),
            radial-gradient(ellipse at 80% 0%, rgba(217,164,65,.22), transparent 55%),
            linear-gradient(160deg, #0e1530 0%, #1b2450 60%, #2a1f45 100%); }
        .ny-kicker { display:inline-block; font-size:12px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--gold); padding:.35rem .75rem; border:1px solid rgba(217,164,65,.45); border-radius:999px; }
        .ny-title { font-weight:800; font-size:clamp(1.9rem, 4.6vw, 3.2rem); line-height:1.12; letter-spacing:-.02em; margin-top:1rem; text-wrap:balance; }
        .ny-cover { width:100%; aspect-ratio:4/3; object-fit:cover; border-radius:20px; box-shadow:0 30px 60px -25px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08); background:#1b2450; }
        .ny-btn { display:inline-flex; align-items:center; gap:.5rem; padding:.8rem 1.35rem; border-radius:999px; font-weight:700; font-size:.95rem; text-decoration:none; transition:background .2s, color .2s; }
        .ny-btn-gold { background:var(--gold); color:#1b1405; } .ny-btn-gold:hover { background:#e6b558; }
        .ny-btn-ghost { color:#fff; box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.4); } .ny-btn-ghost:hover { background:rgba(255,255,255,.1); }
        .ny-btn-dark { background:var(--night); color:#fff; } .ny-btn-dark:hover { background:#1b2450; }
        .ny-chip { padding:.4rem .85rem; border-radius:999px; border:1px solid var(--line); background:#fbfaf7; font-size:13.5px; font-weight:600; white-space:nowrap; }
        .ny-chip:hover { border-color:var(--night); }
        .ny-label { font-size:12px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--gold-d); }
        .ny-pick { display:flex; gap:.85rem; align-items:center; padding:.65rem; background:#fff; border:1px solid var(--line); border-radius:16px; transition:border-color .2s, transform .2s; }
        .ny-pick:hover { border-color:var(--night); transform:translateY(-1px); }
        .ny-prose { font-size:17.5px; line-height:1.8; color:#262b36; }
        .ny-prose > * + * { margin-top:1.1em; }
        .ny-prose h2 { font-size:1.6rem; line-height:1.25; font-weight:800; letter-spacing:-.01em; color:var(--ink); margin-top:2.2em; }
        .ny-prose h2::before { content:''; display:block; width:36px; height:3px; border-radius:3px; background:var(--gold); margin-bottom:.8rem; }
        .ny-prose h3 { font-size:1.2rem; font-weight:700; color:var(--ink); margin-top:1.6em; }
        .ny-prose a { color:var(--gold-d); font-weight:600; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:3px; }
        .ny-prose ul, .ny-prose ol { padding-left:1.3em; } .ny-prose ul { list-style:disc; } .ny-prose ol { list-style:decimal; }
        .ny-prose li::marker { color:var(--gold-d); } .ny-prose li + li { margin-top:.5em; }
        .ny-prose blockquote { margin:2.2em 0; padding:1.6em 1.5em; border-radius:18px; background:var(--night); color:#fff; font-size:1.25em; line-height:1.5; font-weight:600; text-align:center; }
        .ny-prose img { width:100%; border-radius:16px; }
        .ny-prose figcaption { font-size:.85rem; text-align:center; color:#6b7280; margin-top:.5rem; }
        .ny-prose hr { border:0; border-top:1px solid var(--line); margin:2.4em 0; }
        .ny-endcard { margin-top:3rem; display:grid; grid-template-columns:130px 1fr; gap:1.25rem; align-items:center; padding:1.25rem; background:#fff; border:1px solid var(--line); border-radius:20px; }
        .ny-endcard img { width:130px; height:130px; object-fit:cover; border-radius:14px; background:#f4f1ea; }
        @media (max-width:480px) { .ny-endcard { grid-template-columns:1fr; } .ny-endcard img { width:100%; height:auto; aspect-ratio:1; } }
        .ny-next { display:flex; justify-content:space-between; gap:1rem; padding:1rem 1.1rem; background:#fff; border:1px solid var(--line); border-radius:14px; font-weight:700; }
        .ny-next:hover { border-color:var(--night); }
        .ny-sticky { position:fixed; left:0; right:0; bottom:0; z-index:40; display:flex; align-items:center; gap:.75rem; padding:.6rem 1rem calc(.6rem + env(safe-area-inset-bottom)); background:#fff; border-top:1px solid var(--line); box-shadow:0 -8px 20px -12px rgba(0,0,0,.25); color:var(--ink); }
        @media (max-width:767px) { .ny-sticky { z-index:39; bottom:calc(58px + env(safe-area-inset-bottom)); padding-bottom:.6rem; } }
        @media (min-width:1024px) { .ny-sticky { display:none; } }
        @media (min-width:768px) and (max-width:1023px) { body:has(.ny-sticky) .un-help-fab { bottom:6rem; } }
        @media (max-width:767px) { .ny-prose { font-size:17px; } .ny-prose h2 { font-size:1.4rem; } }
      `}</style>
    </div>
  );
}
