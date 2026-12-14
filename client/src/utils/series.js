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
];

const norm = (s) => ` ${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
const match = (text) => {
  const hay = norm(text);
  return SERIES.find((s) => s.keywords.some((k) => hay.includes(norm(k)))) || null;
};

/** Series of one card from toItems: the variant's own name first, then the product's. */
export const seriesOfItem = (item) => match(item?.p?.variantDetails?.[0]?.variantName) || match(item?.group);
