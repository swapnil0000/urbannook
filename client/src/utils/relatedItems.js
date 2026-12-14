import { seriesOfItem } from './series';

// "You may also like" order for the design being viewed:
//   1. same character, other type, the action figure first (Ichigo katana → Ichigo figure)
//   2. same character, same type (Ichigo wooden ↔ Ichigo LED)
//   3. same series, other type   4. same series, same type
//   5. same type (stands after)   6. same category
// Inside each step: in stock first, then what sold most.

// Words that describe the kind of item or its finish, not who it is.
const GENERIC = new Set(('wooden led katana sword dagger kunai figure action statue diorama stand display wall mount single double triple layer ' +
  'white red blue purple black green yellow pink ivory the with and of a an inspired collection anime mini super saiyan ' +
  'one piece dragon ball naruto jujutsu kaisen demon slayer bleach cm table bowl hats magic wand lamp holder pen desk').split(' '));

const nameOf = (item) => item?.p?.variantDetails?.[0]?.variantName || item?.p?.productName || '';
const words = (item) => nameOf(item).toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !GENERIC.has(w));
const typeOf = (item) => String(item?.p?.productSubCategory || '').toLowerCase().replace(/[^a-z]/g, '');
const sold = (item) => Number(item?.p?.variantDetails?.[0]?.soldTotal ?? 0);

export const relatedItems = (items = [], current, limit = 8) => {
  if (!current) return [];
  const mine = new Set(words(current));
  const series = seriesOfItem(current)?.slug;
  const type = typeOf(current);
  const category = current.p?.productCategory;
  const step = (item) => {
    const sameType = typeOf(item) === type;
    const sameSeries = series && seriesOfItem(item)?.slug === series;
    // a shared word only means "same character" inside one series (or with none)
    if ((sameSeries || !series) && words(item).some((w) => mine.has(w))) return sameType ? 2 : typeOf(item) === 'figures' ? 0 : 1;
    if (sameSeries) return sameType ? 4 : 3;
    if (sameType) return /\bstand\b/i.test(nameOf(item)) ? 5.5 : 5;
    return item.p?.productCategory === category ? 6 : 7;
  };
  return items
    .filter((item) => item.key !== current.key)
    .map((item) => ({ item, rank: step(item) }))
    .filter(({ rank }) => rank < 7)
    .sort((a, b) => a.rank - b.rank || Number(a.item.soldOut) - Number(b.item.soldOut) || sold(b.item) - sold(a.item))
    .slice(0, limit)
    .map(({ item }) => item);
};

const skuOf = (item) => item?.p?.variantDetails?.[0]?.sku;

/**
 * The admin's choice (Product editor → You may also like) first, in its order;
 * then the automatic order unless "show all the others" is off.
 * `chosen` = { items: [sku], showRest } or undefined.
 */
export const suggestedItems = (items = [], current, chosen, limit = 8) => {
  if (!current) return [];
  const bySku = new Map(items.map((i) => [skuOf(i), i]));
  const first = (chosen?.items || []).map((sku) => bySku.get(sku)).filter((i) => i && i.key !== current.key);
  if (!first.length) return relatedItems(items, current, limit);
  if (chosen.showRest === false) return first;
  const taken = new Set(first.map((i) => i.key));
  const rest = relatedItems(items, current, items.length).filter((i) => !taken.has(i.key));
  return [...first, ...rest.slice(0, Math.max(limit - first.length, 0))];
};
