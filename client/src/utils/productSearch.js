// Header search. Every typed word must appear somewhere in the card's name,
// variant name, product name or category ("naruto figure", "led zoro").
// Cards whose own name has all the words come first.
const norm = (s) => String(s || '').toLowerCase().replace(/led ?katana/g, 'led katana');

export const searchItems = (items = [], term = '') => {
  const words = norm(term).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const has = (text) => words.every((w) => text.includes(w));
  const top = [];
  const rest = [];
  for (const item of items) {
    const { p, group } = item;
    const own = norm(`${p?.productName} ${p?.variantDetails?.[0]?.variantName || ''}`);
    if (has(own)) top.push(item);
    else if (has(`${own} ${norm(`${group} ${p?.productCategory} ${p?.productSubCategory}`)}`)) rest.push(item);
  }
  return [...top, ...rest];
};
