// Which franchise an item belongs to, from its variant / product name. Powers
// the series collection pages (/category/demon-slayer, /category/one-piece,
// /category/video-game-swords …), built next to the productCategory pages in
// category.util.js.
//
// Shoppers search three ways: by series ("demon slayer katana"), by character
// ("zenitsu sword") and by sword name ("enma", "kusanagi"), so each series
// lists its characters AND its named swords. Anime and video games are kept
// apart (`kind`): a game sword (Vergil's Yamato) is not an anime katana.
//
// Adding a character = one keyword here; unmatched items simply stay out of
// every series page. Page copy (titles, intros) per slug lives in
// client/src/pages/shop/CategoryPage.jsx and Admin → SEO Pages.

export const SERIES = [
  {
    slug: "demon-slayer", name: "Demon Slayer", kind: "anime",
    keywords: ["demon slayer", "kimetsu", "nichirin", "tanjiro", "nezuko", "zenitsu", "inosuke", "giyu", "rengoku", "sanemi",
      "kokushibo", "yoriichi", "muichiro", "shinobu", "tengen", "mitsuri", "obanai", "gyomei", "akaza", "kanao", "genya"],
  },
  {
    slug: "one-piece", name: "One Piece", kind: "anime",
    keywords: ["one piece", "zoro", "enma", "shusui", "wado", "kitetsu", "yubashiri", "luffy", "law kikoku", "kikoku",
      "trafalgar", "sanji", "diable jambe", "shanks", "mihawk", "yoru", "roger", "ace"],
  },
  {
    slug: "naruto", name: "Naruto", kind: "anime",
    keywords: ["naruto", "sasuke", "kusanagi", "kakashi", "itachi", "minato", "kunai", "zabuza", "kubikiribocho", "asuma",
      "six paths", "akatsuki", "nagato", "madara", "obito", "boruto"],
  },
  { slug: "bleach", name: "Bleach", kind: "anime", keywords: ["bleach", "ichigo", "zangetsu", "aizen", "byakuya", "kenpachi"] },
  { slug: "dragon-ball", name: "Dragon Ball", kind: "anime", keywords: ["dragon ball", "goku", "vegeta", "vegito", "saiyan", "gohan", "frieza"] },
  { slug: "jujutsu-kaisen", name: "Jujutsu Kaisen", kind: "anime", keywords: ["jujutsu", "gojo", "sukuna", "yuji", "megumi"] },
  {
    // Games: one page for all of them — each game alone has too few items to be
    // worth its own page (see MIN_INDEXABLE_ITEMS).
    slug: "video-game-swords", name: "Video Game Swords", kind: "game",
    keywords: ["devil may cry", "vergil", "yamato", "dante", "ghost of tsushima", "jin sakai", "sakai"],
  },
  {
    // Comics, not anime: a Marvel figure sits in the Anime product category
    // today only because that is where the figures product lives. `kind` is
    // read for page copy as "game" or everything-else, so this page currently
    // gets the generic series wording - override it in Admin -> SEO Pages.
    slug: "marvel", name: "Marvel", kind: "comics",
    keywords: ["marvel", "carnage", "venom", "symbiote", "spider man", "spiderman", "deadpool", "wolverine"],
  },
];

const norm = (s) => ` ${String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

const hits = (...texts) => {
  const hay = norm(texts.filter(Boolean).join(" "));
  return SERIES.filter((s) => s.keywords.some((k) => hay.includes(norm(k))));
};

/** The series an item belongs to (first match wins), or null. Whole words only. */
export const seriesOf = (...texts) => hits(...texts)[0] || null;

/**
 * The series a text names, but ONLY when it names exactly one.
 *
 * For a product name this is the rule to use. Some products are umbrellas -
 * "Anime Action Figures & Statues - One Piece, Naruto & Dragon Ball Z" - and
 * with "first match wins" every variant under them inherited whichever series
 * the title mentioned first, which is how a Marvel figure ended up filed under
 * One Piece. Naming none is honest; the item stays out of every series page.
 *
 * Keep in step with client/src/utils/series.js.
 */
export const soleSeriesOf = (...texts) => {
  const found = hits(...texts);
  return found.length === 1 ? found[0] : null;
};
