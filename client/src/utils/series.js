// Series of a card: only the Series saved on the variant in Admin, never guessed
// from names. The list gives the known series their page slug, label and order.
export const SERIES = [
  { slug: 'demon-slayer', name: 'Demon Slayer' },
  { slug: 'one-piece', name: 'One Piece' },
  { slug: 'naruto', name: 'Naruto' },
  { slug: 'bleach', name: 'Bleach' },
  { slug: 'dragon-ball', name: 'Dragon Ball' },
  { slug: 'jujutsu-kaisen', name: 'Jujutsu Kaisen' },
  { slug: 'video-game-swords', name: 'Video Games' },
  { slug: 'marvel', name: 'Marvel' },
];

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** A saved Series, matched to the list above when it names one of them. */
const typed = (value) => {
  const name = String(value || '').trim();
  const slug = norm(name).replace(/ /g, '-');
  return slug ? SERIES.find((s) => s.slug === slug || norm(s.name) === norm(name)) || { slug, name } : null;
};

/** Series of one card from toItems, or null. */
export const seriesOfItem = (item) => typed(item?.p?.variantDetails?.[0]?.series);
