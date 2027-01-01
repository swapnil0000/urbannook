// The known franchises: slug, name and kind of their series pages
// (/category/demon-slayer, /category/one-piece …), built in category.util.js
// from the Series saved on each variant in Admin. Anime and video games are
// kept apart (`kind`): a game sword (Vergil's Yamato) is not an anime katana.
//
// The keywords are only for blog posts (blog.service.js), which have no Series
// field: a post is filed under the franchise its title or tags name.
// Page copy (titles, intros) per slug lives in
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
