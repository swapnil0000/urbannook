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

// Text typed into WhatsApp for the "urgent in Delhi NCR" button; the team replies
// with whether next-day delivery is possible and any express charge.
export const urgentText = (title) =>
  `Hi Urban Nook, I need a Secret Santa gift fast in Delhi NCR (from "${title}"). Gift: ___ , pincode: ___ , needed by: ___`;

/** null for normal posts; otherwise the festive labels for this post. */
export function giftTheme(post) {
  if (!post) return null;
  const slug = String(post.slug || '').toLowerCase();
  const tags = (post.tags || []).map((t) => String(t).toLowerCase());
  const santa = slug.includes('secret-santa') || tags.includes('secret santa');
  if (!santa && !GIFT_SLUG.test(slug) && !tags.some((t) => GIFT_TAGS.includes(t))) return null;
  return {
    santa,
    kicker: santa ? 'Secret Santa 2026 · Gift guide' : 'UrbanNook gift guide',
    chips: BUDGET_CHIPS.filter((c) => c.to !== `/blog/${slug}`),
    urgent: santa, // only Secret Santa posts talk about urgent NCR delivery
  };
}
