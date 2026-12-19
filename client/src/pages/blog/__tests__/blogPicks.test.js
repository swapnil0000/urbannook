import { describe, it, expect } from 'vitest';
import { toPicks } from '../blogPicks';

const v = (sku, extra = {}) => ({ sku, variantName: `Name ${sku}`, variantPrice: 1000, variantMrp: 1500, variantImage: [`https://img/${sku}.webp`], isActive: true, ...extra });
const figures = { productId: 'fig', productName: 'Anime Action Figures', variantDetails: [v('ASURA', { variantPrice: 8499 }), v('CARNAGE', { variantPrice: 2099 }), v('ITACHI', { variantPrice: 499 })] };
const kunai = { productId: 'kun', productName: 'Naruto Kunai', variantDetails: [v('MINATO', { variantOutOfStock: true }), v('STANDARD', { variantPrice: 249 })] };
const stands = { productId: 'std', productName: 'Katana Stands', variantDetails: [v('SINGLE', { variantPrice: 399 })] };

describe('toPicks', () => {
  it('shows the variant the post is about, not the product\'s first variant', () => {
    const [pick] = toPicks([figures], ['CARNAGE']);
    expect(pick).toMatchObject({ sku: 'CARNAGE', name: 'Name CARNAGE', price: 2099, image: 'https://img/CARNAGE.webp', href: '/product/fig/CARNAGE' });
  });

  it('orders linked variants as the post lists them, across products', () => {
    const picks = toPicks([figures, kunai], ['STANDARD', 'ITACHI', 'CARNAGE']);
    expect(picks.map((p) => p.sku)).toEqual(['STANDARD', 'ITACHI', 'CARNAGE']);
  });

  it('falls back to the first in-stock variant for products with no listed SKU, after listed ones', () => {
    const picks = toPicks([kunai, stands], ['SINGLE']);
    expect(picks.map((p) => p.sku)).toEqual(['SINGLE', 'STANDARD']);
  });

  it('never shows hidden variants and flags out-of-stock ones', () => {
    const p = { productId: 'x', productName: 'X', variantDetails: [v('HIDDEN', { isActive: false }), v('GONE', { variantQuantity: 0 })] };
    const picks = toPicks([p], ['HIDDEN', 'GONE']);
    expect(picks.map((x) => [x.sku, x.oos])).toEqual([['GONE', true]]);
  });

  it('matches SKUs case-insensitively and respects the limit', () => {
    expect(toPicks([figures], ['carnage'])[0].sku).toBe('CARNAGE');
    expect(toPicks([figures], ['ASURA', 'CARNAGE', 'ITACHI'], 2)).toHaveLength(2);
  });

  it('uses the second variant image as the hover image when there is one', () => {
    const p = { productId: 'y', productName: 'Y', variantDetails: [v('A', { variantImage: ['https://img/a1.webp', 'https://img/a2.webp'] })] };
    expect(toPicks([p], ['A'])[0].secondaryImage).toBe('https://img/a2.webp');
    expect(toPicks([figures], ['CARNAGE'])[0].secondaryImage).toBeNull();
  });
});
