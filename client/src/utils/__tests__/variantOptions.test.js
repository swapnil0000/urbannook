import { describe, expect, it } from 'vitest';
import { variantOptionGroups, pickVariant, optionVariantTitle } from '../variantOptions';

const v = (variantName, sku) => ({ variantName, sku });
const lamp = [
  v('Size: Small (66 cm) · Bud colour: Pink', 'SP'),
  v('Size: Small (66 cm) · Bud colour: Yellow', 'SY'),
  v('Size: Medium (100 cm) · Bud colour: Pink', 'MP'),
  v('Size: Medium (100 cm) · Bud colour: Yellow', 'MY'),
];

describe('variantOptionGroups', () => {
  it('builds one group per label, values in first-seen order', () => {
    const g = variantOptionGroups(lamp);
    expect(g.groups).toEqual([
      { label: 'Size', values: ['Small (66 cm)', 'Medium (100 cm)'] },
      { label: 'Bud colour', values: ['Pink', 'Yellow'] },
    ]);
    expect(g.choices[1].values).toEqual(['Small (66 cm)', 'Yellow']);
  });

  it('gives no toggles to ordinary names, mixed labels or a single variant', () => {
    expect(variantOptionGroups([v('BMW-Inspired Brake Caliper Lamp'), v('Ferrari-Inspired Brake Caliper Lamp')])).toBeNull();
    expect(variantOptionGroups([v('Size: S · Bud colour: Pink'), v('Bud colour: Pink · Size: S')])).toBeNull();
    expect(variantOptionGroups([v('Size: S · Bud colour: Pink'), v('Size: M')])).toBeNull();
    expect(variantOptionGroups([lamp[0]])).toBeNull();
  });
});

describe('optionVariantTitle', () => {
  it('titles option-style variants with the product name and leaves others alone', () => {
    const g = variantOptionGroups(lamp);
    expect(optionVariantTitle('Cigarette Floor Lamp', g, lamp[3].variantName)).toBe('Cigarette Floor Lamp – Medium (100 cm) · Yellow');
    expect(optionVariantTitle('Brake Caliper Lamp', null, 'BMW-Inspired Brake Caliper Lamp')).toBe('BMW-Inspired Brake Caliper Lamp');
  });
});

describe('pickVariant', () => {
  const { choices } = variantOptionGroups(lamp);
  it('keeps the other picks when changing one option', () => {
    expect(pickVariant(choices, ['Small (66 cm)', 'Yellow'], 0, 'Medium (100 cm)').sku).toBe('MY');
    expect(pickVariant(choices, ['Medium (100 cm)', 'Pink'], 1, 'Yellow').sku).toBe('MY');
  });
  it('falls back to the first variant with the new value when the combination is missing', () => {
    const { choices: some } = variantOptionGroups(lamp.slice(0, 3));
    expect(pickVariant(some, ['Small (66 cm)', 'Yellow'], 0, 'Medium (100 cm)').sku).toBe('MP');
  });
});
