// Franchise of a card, from its names. Same keyword list as
// server/src/modules/catalog/series.util.js (keep them in step).
export const SERIES = [
  { slug: 'demon-slayer', name: 'Demon Slayer', keywords: ['demon slayer', 'kimetsu', 'nichirin', 'tanjiro', 'nezuko', 'zenitsu', 'inosuke', 'giyu', 'rengoku', 'sanemi', 'kokushibo', 'yoriichi', 'muichiro', 'shinobu', 'tengen', 'mitsuri', 'obanai', 'gyomei', 'akaza', 'kanao', 'genya'] },
  { slug: 'one-piece', name: 'One Piece', keywords: ['one piece', 'zoro', 'enma', 'shusui', 'wado', 'kitetsu', 'yubashiri', 'luffy', 'law kikoku', 'kikoku', 'trafalgar', 'sanji', 'diable jambe', 'shanks', 'mihawk', 'yoru', 'roger', 'ace'] },
  { slug: 'naruto', name: 'Naruto', keywords: ['naruto', 'sasuke', 'kusanagi', 'kakashi', 'itachi', 'minato', 'kunai', 'zabuza', 'kubikiribocho', 'asuma', 'six paths', 'akatsuki', 'nagato', 'madara', 'obito', 'boruto'] },
  { slug: 'bleach', name: 'Bleach', keywords: ['bleach', 'ichigo', 'zangetsu', 'aizen', 'byakuya', 'kenpachi'] },
  { slug: 'dragon-ball', name: 'Dragon Ball', keywords: ['dragon ball', 'goku', 'vegeta', 'vegito', 'saiyan', 'gohan', 'frieza'] },
  { slug: 'jujutsu-kaisen', name: 'Jujutsu Kaisen', keywords: ['jujutsu', 'gojo', 'sukuna', 'yuji', 'megumi'] },
  { slug: 'video-game-swords', name: 'Video Games', keywords: ['devil may cry', 'vergil', 'yamato', 'dante', 'ghost of tsushima', 'jin sakai', 'sakai'] },
  { slug: 'marvel', name: 'Marvel', keywords: ['marvel', 'carnage', 'venom', 'symbiote', 'spider man', 'spiderman', 'deadpool', 'wolverine'] },
];

const norm = (s) => ` ${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
const hits = (text) => {
  const hay = norm(text);
  return SERIES.filter((s) => s.keywords.some((k) => hay.includes(norm(k))));
};
const match = (text) => hits(text)[0] || null;
/**
 * A product name is only trusted when it names exactly ONE series. Some
 * products are umbrellas - "Anime Action Figures & Statues - One Piece, Naruto
 * & Dragon Ball Z" - and with "first match wins" every variant under them
 * inherited whichever series the title happened to mention first, which is how
 * a Marvel figure ended up filed under One Piece. Naming none is honest; the
 * card simply stays out of every series.
 */
const sole = (text) => { const found = hits(text); return found.length === 1 ? found[0] : null; };

/** A series typed on the variant in Admin, matched to the list above when it names one of them. */
const typed = (value) => {
  const name = String(value || '').trim();
  const slug = norm(name).trim().replace(/ /g, '-');
  return slug ? SERIES.find((s) => s.slug === slug || norm(s.name) === norm(name)) || { slug, name, keywords: [] } : null;
};

/** Series of one card from toItems: set in Admin, else the variant's own name, else the product's. */
export const seriesOfItem = (item) => {
  const v = item?.p?.variantDetails?.[0];
  return typed(v?.series) || match(v?.variantName) || sole(item?.group);
};
