// Gift / Secret Santa / Christmas posts get a festive look instead of the
// "old Japan" sword-story style (no kanji labels or hanko seal). Decided from the
// post's slug and tags only, so Admin → Blog needs no new field.
const GIFT_TAGS = ['secret santa', 'gifts', 'gift ideas', 'christmas', 'gifts for him', 'office gifts', 'last minute gifts'];
const GIFT_SLUG = /(secret-santa|gift|christmas)/;

export const BUDGET_CHIPS = [
  { label: 'Under ₹500', to: '/blog/best-gifts-under-500-india' },
  { label: 'Under ₹1,000', to: '/blog/best-gifts-under-1000-india' },
  { label: 'Under ₹2,000', to: '/blog/best-gifts-under-2000-india' },
  { label: 'Under ₹5,000', to: '/blog/best-gifts-under-5000-india' },
];

// The New Year hub: the Secret Santa "season is over" banner points here.
export const NEW_YEAR_HUB = '/blog/new-year-gift-ideas-india';

// Text typed into WhatsApp for the "urgent in Delhi NCR" button; the team replies
// with whether next-day delivery is possible and any express charge.
export const urgentText = (title) =>
  `Hi Urban Nook, I need a Secret Santa gift fast in Delhi NCR (from "${title}"). Gift: ___ , pincode: ___ , needed by: ___`;

const isSanta = (post) => {
  const slug = String(post?.slug || '').toLowerCase();
  const tags = (post?.tags || []).map((t) => String(t).toLowerCase());
  return slug.includes('secret-santa') || tags.includes('secret santa');
};

// Secret Santa season = 1 to 25 December (India time). From 26 Dec to 30 Nov the
// Secret Santa posts stay live (and in Google) but show a banner to the New Year
// guide and are left out of the /blog list.
export function santaSeasonOver(now = new Date()) {
  const ist = new Date(new Date(now).getTime() + 330 * 60000);
  return !(ist.getUTCMonth() === 11 && ist.getUTCDate() <= 25);
}

/** true when /blog should not list this post right now (it stays reachable by its URL). */
export const hiddenFromList = (post, now = new Date()) => isSanta(post) && santaSeasonOver(now);

/** null for normal posts; otherwise the festive labels for this post. */
export function giftTheme(post, now = new Date()) {
  if (!post) return null;
  const slug = String(post.slug || '').toLowerCase();
  const tags = (post.tags || []).map((t) => String(t).toLowerCase());
  const santa = isSanta(post);
  if (!santa && !GIFT_SLUG.test(slug) && !tags.some((t) => GIFT_TAGS.includes(t))) return null;
  const over = santa && santaSeasonOver(now);
  return {
    santa,
    kicker: santa ? 'Secret Santa 2026 · Gift guide' : 'UrbanNook gift guide',
    chips: BUDGET_CHIPS.filter((c) => c.to !== `/blog/${slug}`),
    urgent: santa && !over, // only Secret Santa posts, and only in season, talk about urgent NCR delivery
    seasonOver: over ? { text: 'Secret Santa season is over. See our New Year gifts', to: NEW_YEAR_HUB } : null,
  };
}

// ── New Year posts: their own clean, simple look (NewYearStory.jsx), no Japanese styling ──
export const NEW_YEAR_POSTS = [
  { to: '/blog/new-year-gift-ideas-india', label: 'New Year gift ideas' },
  { to: '/blog/new-year-eve-lamp-ritual', label: 'The last light of 2026' },
  { to: '/blog/anime-characters-new-beginnings', label: 'Anime characters who started again' },
  { to: '/blog/new-year-gift-for-best-friend', label: 'For your best friend' },
  { to: '/blog/new-year-gift-for-yourself', label: 'A gift to yourself' },
  { to: '/blog/new-year-room-makeover-under-2000', label: 'Room glow-up under ₹2,000' },
  { to: '/blog/new-year-gifts-for-him-india', label: 'Gifts for him' },
  { to: '/blog/new-year-eve-at-home-ideas', label: 'New Year\'s Eve at home' },
];

// Text typed into WhatsApp from a New Year post: same-day in Delhi NCR is arranged by hand
// (Rapido or pickup), never promised on the page.
export const newYearNcrText = (title) =>
  `Hi Urban Nook, I am in Delhi NCR and want a gift before New Year's Eve (from "${title}"). Gift: ___ , pincode: ___ . Is Rapido delivery or pickup possible?`;

/** null unless the post is a New Year post (tag "new year" or slug starting "new-year"). */
export function newYearTheme(post) {
  if (!post) return null;
  const slug = String(post.slug || '').toLowerCase();
  const tags = (post.tags || []).map((t) => String(t).toLowerCase());
  if (!slug.startsWith('new-year') && !tags.includes('new year')) return null;
  return {
    kicker: 'New Year 2027 · UrbanNook',
    more: NEW_YEAR_POSTS.filter((p) => p.to !== `/blog/${slug}`),
  };
}
