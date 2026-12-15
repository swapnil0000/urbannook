/**
 * Query understanding for the header search: what the shopper typed -> what we
 * should actually look for. Three layers, each cheap and independent:
 *
 *   1. Normalise    "Zoro's Enma (Purple)!" -> "zoro s enma purple"
 *   2. Rewrite      phrases and single words that exist in shoppers' heads but
 *                   not in any product name ("roronoa" -> "zoro", "dbz" ->
 *                   "dragon ball", "solo leveling" -> "sung jinwoo")
 *   3. Franchise    "demon slayer" matches every Demon Slayer item. Which
 *                   series a card belongs to is utils/series.js's job; the
 *                   franchise WORDING is FRANCHISE_TERMS below, and only that.
 *                   series.js's keyword list is mostly character names, and
 *                   searching it would make "zenitsu" return every Demon
 *                   Slayer katana - see the note on FRANCHISE_TERMS.
 *
 * Typo tolerance (editWithin) is the last resort: it only runs when nothing
 * matched, so a correct spelling is never diluted by near-misses.
 *
 * Yes, this file names characters (roronoa -> zoro, solo leveling -> sung
 * jinwoo). That is deliberate: a nickname for ONE character is a rewrite, a
 * name for a WHOLE franchise is a franchise term. Putting a character in
 * FRANCHISE_TERMS is the one edit that would break franchise/character
 * separation, so don't.
 *
 * Layers 1-3 sit in FRONT of the matcher, not inside it, so they survive the
 * move to a server-side search later: the rewrites become the search engine's
 * synonym map, and the franchise table becomes its own field.
 *
 * The typo pass is the exception worth knowing about. editWithin / typoBudget /
 * nearestWord are pure and portable, but the WORDS they correct against come
 * from the catalogue sitting in the browser (productSearch.js builds them from
 * the cards that did not match). Once the catalogue is no longer loaded here,
 * that vocabulary has to come from the server or did-you-mean stops working.
 */
import { SERIES } from './series';

/**
 * Most words a query is matched on. Nobody searches a shop in eight words, and
 * the capped list keeps the typo pass cheap however much text is pasted in.
 */
const MAX_WORDS = 6;

/** Lowercase, punctuation to spaces, collapse runs. "LED-Katana!" -> "led katana" */
export const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Multi-word rewrites, applied to the whole normalised query before it is split
 * into words. Left side is what shoppers type; right side is wording that
 * exists in the catalogue. Only add a line when the left side finds nothing
 * today - Analytics -> Searches -> "only missing" is the list to work from.
 */
const PHRASE_REWRITES = [
  // one word where the catalogue has two
  ['ledkatana', 'led katana'],
  ['penstand', 'pen stand'],
  ['penholder', 'pen holder'],
  ['gta6', 'gta 6'],
  ['gtavi', 'gta 6'],
  ['gta vi', 'gta 6'],
  // said one way, named another
  ['samurai sword', 'katana'],
  ['japanese sword', 'katana'],
  ['night lamp', 'lamp'],
  ['table lamp', 'desk lamp'],
  ['pencil stand', 'pen'],
  // 'pencil stand' widens to 'pen' on purpose: the Voronoi product is a pen
  // HOLDER with no "stand" in its name, so narrowing would hide it. 'pencil
  // holder' can stay narrow - every pen holder is already a holder.
  ['pencil holder', 'pen holder'],
  // series we stock without a series page of their own
  ['solo leveling', 'sung jinwoo'],
  ['sung jin woo', 'sung jinwoo'],
  // These two games share ONE series bucket (series.js 'video-game-swords'),
  // so they cannot be franchise terms: every term in a bucket matches every
  // card in it, and "ghost of tsushima" would return Vergil's Yamato. Point
  // each title at its own character instead.
  ['ghost of tsushima', 'jin sakai'],
  // Pointed at the character, not at 'dmc': the status line shows this wording
  // back to the shopper, and "showing results for dmc" explains nothing.
  // Caveat for whoever adds the next Devil May Cry product: a phrase rewrite
  // ANDs its output, so this finds Vergil only. The day a Dante exists, make
  // both rows point at a word like 'dmc' and add dmc: ['vergil', 'dante'] to
  // WORD_ALIASES - alias options are OR'd, phrase outputs are not.
  ['devil may cry', 'vergil'],
  ['dmc', 'vergil'],
];

/**
 * Alternatives for one typed word. The typed word is always kept as well, so a word
 * that already matches something keeps matching it ("sword" still finds the
 * Sword Display Stand, and also finds katanas now).
 *
 * An alternative MAY be a phrase ("solo" -> "sung jinwoo"): matching is a
 * substring test over space-normalised card text, so a phrase works as one
 * unit. A server-side search in Batch 2 must treat it as a phrase, not split
 * it into words.
 */
const WORD_ALIASES = {
  solo: ['sung jinwoo'],
  tsushima: ['jin sakai'],
  roronoa: ['zoro'],
  zorro: ['zoro'],
  sword: ['katana'],
  swords: ['katana'],
  talwar: ['katana'],
  katanas: ['katana'],
  lambo: ['lamborghini'],
  figurine: ['figure'],
  figurines: ['figure'],
  statues: ['statue'],
  toy: ['figure'],
  toys: ['figure'],
  ps5: ['controller'],
  playstation: ['controller'],
  dualsense: ['controller'],
  mount: ['stand'],
  holder: ['stand'],
  lamps: ['lamp'],
  figures: ['figure'],
  stands: ['stand'],
};

/**
 * What a shopper types when they mean the WHOLE franchise, per series slug.
 *
 * Deliberately NOT series.js's keyword list: that list is mostly character and
 * sword names, and it exists to decide which series an item belongs to. Using
 * it here would make "zenitsu" return every Demon Slayer katana, because
 * "zenitsu" is one of the series' keywords. A character name must find that
 * character; only a franchise name finds the franchise.
 *
 * The series' own name is added automatically, so most rows list only the
 * nicknames.
 */
const FRANCHISE_TERMS = {
  'demon-slayer': ['kimetsu', 'kny'],
  'dragon-ball': ['dbz'],
  'jujutsu-kaisen': ['jjk'],
  // Only the bucket's own wording - the game titles in it are PHRASE_REWRITES,
  // see above. The server calls this series "Video Game Swords".
  'video-game-swords': ['video game swords'],
  naruto: ['shippuden'],
};

const FRANCHISE_TEXT = new Map(
  SERIES.map((s) => [s.slug, norm(`${s.name} ${(FRANCHISE_TERMS[s.slug] || []).join(' ')}`)]),
);

/** Franchise wording for one series slug, as searchable text. */
export const franchiseText = (slug) => FRANCHISE_TEXT.get(slug) || '';

/**
 * Words the typo pass may correct TO, over and above what is in the catalogue:
 * every franchise word and every word on the left of a rewrite. Without the
 * second half, a misspelled nickname ("solo levling", "lamborgini") would be
 * corrected against product names only - which do not contain it - and the
 * rewrite that was meant to catch it would never run.
 */
const FRANCHISE_WORDS = [...new Set([
  ...[...FRANCHISE_TEXT.values()].flatMap((t) => t.split(' ')),
  ...PHRASE_REWRITES.flatMap(([from]) => from.split(' ')),
  ...Object.keys(WORD_ALIASES),
])];

/**
 * Levenshtein distance, but it stops as soon as it cannot come in at or under
 * `max`. Two short rows only, so it stays cheap on every keystroke.
 */
export const editWithin = (a, b, max) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (row[j] < best) best = row[j];
    }
    if (best > max) return false; // every path from here is already too far
    prev = row;
  }
  return prev[b.length] <= max;
};

/** How wrong a word may be before we stop guessing. Short words: not at all. */
export const typoBudget = (word) => (word.length <= 3 ? 0 : word.length <= 6 ? 1 : 2);

/**
 * The typed term as the matcher should use it.
 *
 * @returns {{ words: string[], options: string[][], rewritten: boolean }}
 *   `words` - the query after rewriting, one entry per word.
 *   `options[i]` - every spelling that satisfies `words[i]` (itself + aliases).
 *   `rewritten` - true when rewriting changed the query, so the page can say
 *   which words it actually searched for.
 */
export const expandQuery = (term = '') => {
  const typed = norm(term);
  if (!typed) return { words: [], options: [], rewritten: false };
  let text = ` ${typed} `;
  for (const [from, to] of PHRASE_REWRITES) text = text.split(` ${from} `).join(` ${to} `);
  const words = text.trim().split(' ').filter(Boolean).slice(0, MAX_WORDS);
  return {
    words,
    options: words.map((w) => [w, ...aliasesFor(w)]),
    rewritten: words.join(' ') !== typed,
  };
};

const ALIAS_KEYS = Object.keys(WORD_ALIASES);

/**
 * What a typed word may also mean: its own aliases, plus those of any alias key
 * it is the start of. Without the second half "sol" finds nothing while "zen"
 * finds Zenitsu - the difference being that "zenitsu" is really on a card and
 * "solo" is only a word in this file. Three letters minimum, so "to" does not
 * drag in every key.
 */
const aliasesFor = (word) => {
  const out = [...(WORD_ALIASES[word] || [])];
  if (word.length >= 3) {
    for (const key of ALIAS_KEYS) {
      if (key !== word && key.startsWith(word)) out.push(key, ...WORD_ALIASES[key]);
    }
  }
  return [...new Set(out)];
};

/**
 * Does any accepted spelling of this word START a word in `hay`?
 *
 * Typing part of a word has to work - "zen" must find Zenitsu - but matching
 * anywhere inside a word turns short queries into nonsense: "ze" matched the
 * "Size:" in a lamp's variant name, "oni" matched "Monica", "goku" matched
 * "Rengoku". `hay` is already space-normalised, so one leading space is the
 * whole test.
 */
export const wordInText = (options, hay) => {
  const padded = ` ${hay}`;
  return options.some((o) => padded.includes(` ${o}`));
};

/**
 * The closest word in `tokens` to `word`, or null. Used only to tell the
 * shopper what we searched for instead ("showing results for zenitsu").
 */
export const nearestWord = (word, tokens) => {
  const budget = typoBudget(word);
  if (!budget) return null;
  for (let d = 1; d <= budget; d += 1) {
    const hit = tokens.find((t) => t.length > 2 && editWithin(word, t, d));
    if (hit) return hit;
  }
  return null;
};

export const SEARCH_VOCABULARY_EXTRA = FRANCHISE_WORDS;
