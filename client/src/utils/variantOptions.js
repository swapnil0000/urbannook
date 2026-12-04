// Option toggles on the product page (Size, Bud colour, …) come straight from
// the variant names, so admin needs no new field: name every variant of a
// product as "Label: value · Label: value", in the same label order, e.g.
//   "Size: Small (66 cm) · Bud colour: Pink"
//   "Size: Medium (100 cm) · Bud colour: Yellow"
// Any product whose names don't all follow that pattern gets no toggles.
const SEP = ' · ';
const PART = /^\s*([^:]{1,30}):\s*(.+?)\s*$/;

const parse = (name) => {
  const parts = String(name || '').split(SEP);
  const out = [];
  for (const p of parts) {
    const m = p.match(PART);
    if (!m) return null;
    out.push([m[1].trim(), m[2]]);
  }
  return out;
};

// { groups: [{ label, values }], choices: [{ variant, values }] } or null.
export const variantOptionGroups = (variants = []) => {
  if (variants.length < 2) return null;
  const parsed = variants.map((v) => parse(v?.variantName));
  if (parsed.some((p) => !p)) return null;
  const labels = parsed[0].map(([label]) => label);
  if (parsed.some((p) => p.length !== labels.length || p.some(([label], i) => label !== labels[i]))) return null;
  return {
    groups: labels.map((label, i) => ({ label, values: [...new Set(parsed.map((p) => p[i][1]))] })),
    choices: variants.map((variant, k) => ({ variant, values: parsed[k].map(([, value]) => value) })),
  };
};

// Title for one variant of an option-style product: "Cigarette Floor Lamp –
// Small (66 cm) · Pink". Ordinary names come back unchanged.
export const optionVariantTitle = (productName, groups, variantName) => {
  const c = groups?.choices.find((x) => x.variant.variantName === variantName);
  return c ? `${productName} – ${c.values.join(' · ')}` : variantName;
};

// The variant for the current picks with one option changed: the exact match,
// else the first variant that has the new value.
export const pickVariant = (choices, current, groupIndex, value) => {
  const want = current.map((v, i) => (i === groupIndex ? value : v));
  const exact = choices.find((c) => c.values.every((x, i) => x === want[i]));
  return (exact || choices.find((c) => c.values[groupIndex] === value))?.variant || null;
};
