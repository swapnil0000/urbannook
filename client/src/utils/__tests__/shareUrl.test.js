import { describe, it, expect } from 'vitest';
import { withShareTags } from '../shareUrl';
import { visitTouch } from '../attribution';

describe('withShareTags', () => {
  it('adds source / medium / campaign to a product link', () => {
    expect(withShareTags('https://www.urbannook.in/product/p1/WK%20BLK', 'whatsapp'))
      .toBe('https://www.urbannook.in/product/p1/WK%20BLK?utm_source=share&utm_medium=product_share&utm_campaign=whatsapp');
  });
  it('uses the medium of the button it came from', () => {
    expect(withShareTags('https://www.urbannook.in', 'native', 'refer_save'))
      .toBe('https://www.urbannook.in?utm_source=share&utm_medium=refer_save&utm_campaign=native');
  });
  it('keeps existing params and the hash; empty url stays empty', () => {
    expect(withShareTags('https://x.in/p?a=1#top', 'copy')).toBe('https://x.in/p?a=1&utm_source=share&utm_medium=product_share&utm_campaign=copy#top');
    expect(withShareTags('', 'copy')).toBe('');
  });
  it('a friend who opens it is counted as its own "share" channel, not Direct', () => {
    const url = new URL(withShareTags('https://www.urbannook.in/product/p1', 'whatsapp'));
    const t = visitTouch({ search: url.search, hostname: 'www.urbannook.in', path: url.pathname });
    expect(t).toMatchObject({ channel: 'share', utm_source: 'share', utm_medium: 'product_share', utm_campaign: 'whatsapp', landing_page: '/product/p1' });
  });
});
