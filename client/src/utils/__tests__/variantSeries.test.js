import { describe, it, expect } from 'vitest';
import { variantSeries, variantSeriesSlug } from '../variantSeries';

describe('variantSeries', () => {
  it('groups by the saved Series, ignoring case and blank values', () => {
    const list = variantSeries([{ series: 'Marvel' }, { series: 'Demon Slayer' }, { series: ' marvel ' }, { series: '' }, {}]);
    expect(list).toEqual([
      { slug: 'marvel', name: 'Marvel', count: 2 },
      { slug: 'demon-slayer', name: 'Demon Slayer', count: 1 },
    ]);
  });

  it('never guesses a series from the variant name', () => {
    expect(variantSeriesSlug({ variantName: 'Zoro Enma' })).toBe('');
  });
});
