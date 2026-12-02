// Anime splits into its own Shop All phone rows (Anime alone is ~60 cards, so
// figures, kunai and stands were buried behind the katanas). Each row: a key
// (also the ?sub= value on category pages), title, a match on the PRODUCT, and
// `more` = where that row's "View more" goes (a category page narrowed with
// ?sub=). Katana stands share the "katana" sub-category with wooden katanas, so
// they are told apart by the word "stand" in the product name and fall into the
// Anime Accessories catch-all.
const subOf = (p) => String(p?.productSubCategory || '').toLowerCase();
const isStand = (name) => /\bstand\b/i.test(String(name || ''));

const KIND_ROWS = [
  { key: 'ledkatana', title: 'LED Katanas', more: '/category/anime-katana?sub=ledkatana', match: (p) => subOf(p) === 'ledkatana' },
  { key: 'katana', title: 'Wooden Katanas', more: '/category/anime-katana?sub=katana', match: (p) => subOf(p) === 'katana' && !isStand(p.productName) },
  { key: 'figures', title: 'Action Figures', more: '/category/anime?sub=figures', match: (p) => subOf(p) === 'figures' },
  { key: 'kunai', title: 'Kunai', more: '/category/anime?sub=kunai', match: (p) => subOf(p) === 'kunai' },
];
// Catch-all, last: katana stands and any other Anime product that fits none of
// the rows above (a new sub-category lands here instead of a stray "Anime" row).
const ACCESSORIES = { key: 'accessories', title: 'Anime Accessories', more: '/category/anime?sub=accessories', match: (p) => String(p?.productCategory || '') === 'Anime' && !KIND_ROWS.some((r) => r.match(p)) };
export const ANIME_ROWS = [...KIND_ROWS, ACCESSORIES];

/** The Anime row a product belongs to, or null. Pass the product as the server sent it (its own productName). */
export const animeRowOf = (p) => ANIME_ROWS.find((r) => r.match(p)) || null;

/** Row for a ?sub= value, or null when it is not one we know. */
export const subRow = (sub) => ANIME_ROWS.find((r) => r.key === String(sub || '').toLowerCase()) || null;
