import { describe, it, expect } from 'vitest';
import { browseTabs, shopPills } from '../shopPills';

const pages = [
  { slug: 'naruto', name: 'Naruto', kind: 'series', itemCount: 16, indexable: true },
  { slug: 'anime-katana', name: 'Anime Katana', kind: 'collection', itemCount: 46, indexable: true },
  { slug: 'lamp', name: 'Lamp', kind: 'category', itemCount: 12, indexable: true },
  { slug: 'gaming', name: 'Gaming', kind: 'category', itemCount: 2, indexable: false },
  { slug: 'superheroes', name: 'Superheroes', kind: 'category', itemCount: 1, indexable: false },
  { slug: 'decor', name: 'Decor', kind: 'category', itemCount: 0, indexable: true },
  { slug: 'dc', name: 'DC', kind: 'theme', itemCount: 1, indexable: false, pinned: true },
];

describe('shop browse tabs', () => {
  it('keeps header categories and pinned pages, drops empty and thin ones', () => {
    expect(shopPills(pages).map((c) => c.slug)).toEqual(['lamp', 'gaming', 'anime-katana', 'naruto', 'dc']);
    expect(shopPills(pages, 'superheroes').map((c) => c.slug)).toContain('superheroes');
  });

  it('splits into Category and Series, with All active on Shop All', () => {
    const [category, series] = browseTabs(pages);
    expect(category.chips.map((c) => c.label)).toEqual(['All', 'Lamps', 'Gaming', 'Anime Katana']);
    expect(series.chips.map((c) => c.label)).toEqual(['Naruto', 'DC']);
    expect(category.chips.filter((c) => c.active).map((c) => c.key)).toEqual(['all']);
  });

  it('marks only the open page', () => {
    const active = browseTabs(pages, 'naruto').flatMap((t) => t.chips).filter((c) => c.active);
    expect(active.map((c) => c.key)).toEqual(['naruto']);
  });

  it('leaves the Series tab out when there is no series', () => {
    expect(browseTabs([pages[2]]).map((t) => t.key)).toEqual(['category']);
  });
});
