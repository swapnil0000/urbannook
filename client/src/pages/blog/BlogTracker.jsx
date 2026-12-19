import { useEffect, useRef } from 'react';
import { track, trackViewItemList } from '../../utils/analytics';

const DEPTHS = [25, 50, 75, 100];

// Blog engagement, for our DB and GA4 (renders nothing):
// - blog_read {blog_slug, percent}: how far down the story text ([data-blog-prose])
//   the reader got, once per 25 / 50 / 75 / 100.
// - view_item_list (list blog_<slug>, placement strip | sidebar | endcard | shop):
//   a product block ([data-blog-zone]) came into view, once per block. Blocks hidden
//   by CSS (sidebar on mobile, strip on desktop) never fire. The mobile sticky bar
//   is always on screen, so it has no "seen" event; its clicks carry placement "sticky".
// Clicks are select_item with the same list id and a placement (BlogPostPage).
export default function BlogTracker({ slug, listId, listName, picks, shopPicks }) {
  const lists = useRef({ picks, shopPicks });
  useEffect(() => { lists.current = { picks, shopPicks }; });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const sent = new Set();
    const prose = document.querySelector('[data-blog-prose]');
    let frame = 0;
    const check = () => {
      frame = 0;
      if (!prose) return;
      const r = prose.getBoundingClientRect();
      if (r.height <= 0) return;
      const read = ((window.innerHeight - r.top) / r.height) * 100;
      for (const d of DEPTHS) {
        if (read >= d && !sent.has(d)) { sent.add(d); track('blog_read', { blog_slug: slug, percent: d }); }
      }
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(check); };
    window.addEventListener('scroll', onScroll, { passive: true });

    // Both lists are exact variants (blogPicks.js); the shop grid just shows more of them.
    const itemsFor = (zone) => ((zone === 'shop' ? lists.current.shopPicks : lists.current.picks) || [])
      .map((p) => ({ itemId: p.productId, sku: p.sku, itemName: p.productName, itemVariant: p.name, price: p.price }));
    let io = null;
    if ('IntersectionObserver' in window) {
      // Counts once the block reaches the upper three quarters of the screen.
      io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          const zone = e.target.getAttribute('data-blog-zone');
          trackViewItemList({ listId, listName, placement: zone, items: itemsFor(zone) });
        }
      }, { rootMargin: '0px 0px -25% 0px' });
      document.querySelectorAll('[data-blog-zone]').forEach((el) => io.observe(el));
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      io?.disconnect();
    };
  }, [slug, listId, listName]);

  return null;
}
