// Header search matching. Query understanding (aliases, series, typos) lives in
// utils/searchQuery.js; this file decides which cards satisfy the query and in
// what order.
//
// Four tiers, best first. A card is listed once, in its best tier:
//   1. every word is in the card's OWN name (product + variant)
//   2. every word is somewhere on the card (name, type, category)
//   3. every word is on the card OR names the card's franchise - so
//      "demon slayer" finds Tanjiro, Zenitsu, Rengoku … while "zenitsu" still
//      finds only Zenitsu
//   4. every word is within a typo of something on the card
//
// Tier 4 runs only when 1-3 found nothing, so a correctly spelled search is
// never diluted by near-misses.
import { seriesOfItem } from './series';
import { expandQuery, norm, nearestWord, wordInText, franchiseText, SEARCH_VOCABULARY_EXTRA } from './searchQuery';

/** Every distinct word on the cards that did not match, plus the series words. */
const vocabularyOf = (rest, extra) => {
  const words = new Set(extra);
  for (const { hay } of rest) hay.withSeries.split(' ').forEach((w) => { if (w.length > 2) words.add(w); });
  return [...words];
};

/**
 * The three bands of text a card can be matched on. Built once per card and
 * kept, because they depend only on the catalogue - without this the series
 * scan in seriesOfItem would run for every card on every keystroke. The cache
 * is keyed by the card object, so a new catalogue simply builds new entries.
 */
const CARD_TEXT = new WeakMap();

const haystacks = (item) => {
  const cached = CARD_TEXT.get(item);
  if (cached) return cached;
  const { p, group } = item;
  const own = norm(`${p?.productName} ${p?.variantDetails?.[0]?.variantName || ''}`);
  const wide = `${own} ${norm(`${group} ${p?.productCategory} ${p?.productSubCategory}`)}`;
  const series = seriesOfItem(item);
  const built = { own, wide, withSeries: series ? `${wide} ${franchiseText(series.slug) || norm(series.name)}` : wide };
  CARD_TEXT.set(item, built);
  return built;
};

/**
 * Cards matching `term`, best first.
 *
 * @returns {{ items: object[], correction: string|null }} `correction` is the
 *   wording actually searched for, set whenever it differs from what was typed
 *   - either a rewritten phrase or a corrected spelling. The page shows it next
 *   to the typed text, so the shopper is never quietly given something else.
 */
export const searchItems = (items = [], term = '') => {
  const { words, options, rewritten } = expandQuery(term);
  if (!words.length) return { items: [], correction: null };

  const tier1 = [];
  const tier2 = [];
  const tier3 = [];
  const rest = [];

  for (const item of items) {
    const hay = haystacks(item);
    if (options.every((o) => wordInText(o, hay.own))) tier1.push(item);
    else if (options.every((o) => wordInText(o, hay.wide))) tier2.push(item);
    else if (options.every((o) => wordInText(o, hay.withSeries))) tier3.push(item);
    else rest.push({ item, hay });
  }

  const found = [...tier1, ...tier2, ...tier3];
  if (found.length) {
    // Only say "no match for what you typed" when that is actually true. Some
    // rewrites have a left side that IS real catalogue wording - "ledkatana"
    // is a subcategory - and those matched literally, so there is nothing to
    // report. "solo leveling" and "gta6" appear nowhere, so those still do.
    const typed = norm(term).split(' ').filter(Boolean);
    const literal = found.some((item) => typed.every((w) => haystacks(item).withSeries.includes(w)));
    return { items: found, correction: rewritten && !literal ? words.join(' ') : null };
  }

  // Nothing matched as typed: allow one near-miss per word, and report what we
  // searched for instead so the shopper is never silently given other products.
  const vocabulary = vocabularyOf(rest, SEARCH_VOCABULARY_EXTRA);
  const known = new Set(vocabulary);
  const corrected = [];
  let changed = false;
  for (const word of words) {
    // A word we already know is spelled right, even if the whole query found
    // nothing. Without this, "zoro katna" would tell the shopper their correct
    // "zoro" should have been "zorro" - an alias key one letter away.
    if (known.has(word)) { corrected.push(word); continue; }
    const near = nearestWord(word, vocabulary);
    corrected.push(near || word);
    if (near) changed = true;
  }
  if (!changed) return { items: [], correction: null };

  // Expand again: a repaired word may itself be half of a rewrite, so
  // "solo levling" -> "solo leveling" -> "sung jinwoo".
  const second = expandQuery(corrected.join(' '));
  const fuzzy = rest
    .filter(({ hay }) => second.options.every((o) => wordInText(o, hay.withSeries)))
    .map(({ item }) => item);
  return { items: fuzzy, correction: fuzzy.length ? second.words.join(' ') : null };
};
