import { describe, it, expect } from 'vitest';
import { variantsForPage } from '../productSchema';

// Google matched every variant page of a "designs" product to the whole group:
// the Kakashi page's search result showed Zenitsu's photos (the first variant)
// and the group's price range.
const productUrl = 'https://www.urbannook.in/product/p1';
const variants = [
  { sku: 'ZEN', variantName: 'Zenitsu Wooden Katana' },
  { sku: 'LUF', variantName: 'Luffy Wooden Katana' },
  { sku: 'KAK', variantName: 'Kakashi Hatake Wooden Katana' },
  { sku: 'OLD', variantName: 'Retired', isActive: false },
];

describe('variantsForPage', () => {
  it('on a variant page: that variant first, every variant with the url of its own page', () => {
    const out = variantsForPage(variants, { productUrl, ownPages: true, pageSku: 'KAK' });
    expect(out.map((x) => x.variant.sku)).toEqual(['KAK', 'ZEN', 'LUF']);
    expect(out.map((x) => x.url)).toEqual([`${productUrl}/KAK`, `${productUrl}/ZEN`, `${productUrl}/LUF`]);
  });

  it('on the product page: the admin order, still one url per variant page', () => {
    const out = variantsForPage(variants, { productUrl, ownPages: true, pageSku: null });
    expect(out.map((x) => x.variant.sku)).toEqual(['ZEN', 'LUF', 'KAK']);
    expect(out[2].url).toBe(`${productUrl}/KAK`);
  });

  it('a product without variant pages points every variant at the product page', () => {
    const out = variantsForPage(variants, { productUrl, ownPages: false, pageSku: null });
    expect(new Set(out.map((x) => x.url))).toEqual(new Set([productUrl]));
  });

  it('skips inactive variants and encodes the sku', () => {
    const out = variantsForPage([...variants, { sku: 'A B', variantName: 'Spaced' }], { productUrl, ownPages: true, pageSku: 'A B' });
    expect(out[0].url).toBe(`${productUrl}/A%20B`);
    expect(out.some((x) => x.variant.sku === 'OLD')).toBe(false);
  });
});
