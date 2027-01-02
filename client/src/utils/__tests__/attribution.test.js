import { describe, it, expect } from 'vitest';
import { visitTouch, addTouch, orderAttribution, classifyChannel, MAX_TOUCHES } from '../attribution';

const at = (iso) => Date.parse(iso);
const host = 'www.urbannook.in';

describe('visitTouch: one arrival on the site', () => {
  it('a Meta ad keeps its campaign / ad set / ad ids and placement next to the names', () => {
    const t = visitTouch({
      search: '?utm_source=meta&utm_medium=paid_social&utm_campaign=katana-scaling-winners&utm_term=adset-a&utm_content=katana-posters-price1599&campaign_id=120001&adset_id=120002&ad_id=120003&placement=Instagram_Reels&site_source=ig&fbclid=IwAR1',
      path: '/', hostname: host, now: at('2026-12-04T10:00:00Z'),
    });
    expect(t).toMatchObject({ channel: 'meta_ads', utm_campaign: 'katana-scaling-winners', utm_content: 'katana-posters-price1599', campaign_id: '120001', adset_id: '120002', ad_id: '120003', placement: 'Instagram_Reels' });
  });

  it('a Google search is google_organic, with the referrer host and landing page', () => {
    const t = visitTouch({ referrer: 'https://www.google.com/', hostname: host, path: '/blog/enma-zoro-sword-wano', now: at('2026-12-04T10:00:00Z') });
    expect(t).toMatchObject({ channel: 'google_organic', referrer: 'google.com', landing_page: '/blog/enma-zoro-sword-wano', at: '2026-12-04T10:00:00.000Z' });
  });

  it('a Meta ad click (fbclid, in-app browser without referrer) is meta_ads and keeps the click id', () => {
    const t = visitTouch({ search: '?fbclid=IwAR123', referrer: '', hostname: host, path: '/product/p1' });
    expect(t.channel).toBe('meta_ads');
    expect(t.fbclid).toBe('IwAR123');
  });

  it('a tagged campaign wins over the referrer', () => {
    const t = visitTouch({ search: '?utm_source=instagram&utm_medium=paid&utm_campaign=katana_dec', referrer: 'https://l.instagram.com/', hostname: host });
    expect(t).toMatchObject({ channel: 'meta_ads', utm_campaign: 'katana_dec' });
  });

  it('gclid is google_ads', () => {
    expect(visitTouch({ search: '?gclid=abc', hostname: host }).channel).toBe('google_ads');
  });

  it('no referrer and no tags is direct', () => {
    expect(visitTouch({ hostname: host }).channel).toBe('direct');
  });

  it('a link inside our own site, or the return from a payment page, is not a new arrival', () => {
    expect(visitTouch({ referrer: 'https://www.urbannook.in/products', hostname: host })).toBeNull();
    expect(visitTouch({ referrer: 'https://urbannook.in/', hostname: host })).toBeNull();
    expect(visitTouch({ referrer: 'https://api.razorpay.com/v1/checkout', hostname: host })).toBeNull();
  });

  it('…unless it carries a campaign tag (our own WhatsApp link opened from the site)', () => {
    expect(visitTouch({ search: '?utm_source=whatsapp', referrer: 'https://www.urbannook.in/', hostname: host }).channel).toBe('whatsapp');
  });

  it('classifyChannel did not change: Gmail is email, not organic search', () => {
    expect(classifyChannel({ referrer: 'https://mail.google.com/' })).toBe('email');
  });
});

describe('addTouch: the visit list', () => {
  const t = (channel, iso) => ({ channel, at: iso });

  it('Meta first, Google later: both kept, in order', () => {
    let list = addTouch([], t('meta_ads', '2026-12-01T10:00:00Z'));
    list = addTouch(list, t('google_organic', '2026-12-03T09:00:00Z'));
    expect(list.map((x) => x.channel)).toEqual(['meta_ads', 'google_organic']);
  });

  it('the same source again within 30 minutes is the same visit', () => {
    const list = addTouch([t('meta_ads', '2026-12-01T10:00:00Z')], t('meta_ads', '2026-12-01T10:20:00Z'));
    expect(list).toHaveLength(1);
  });

  it('back-to-back direct visits collapse into one', () => {
    const list = addTouch([t('direct', '2026-12-01T10:00:00Z')], t('direct', '2026-12-05T10:00:00Z'));
    expect(list).toHaveLength(1);
  });

  it(`keeps the last ${MAX_TOUCHES}`, () => {
    let list = [];
    for (let i = 0; i < 14; i++) list = addTouch(list, t(i % 2 ? 'meta_ads' : 'google_organic', new Date(Date.UTC(2026, 10, 1 + i)).toISOString()));
    expect(list).toHaveLength(MAX_TOUCHES);
    expect(list[MAX_TOUCHES - 1].at).toBe('2026-11-14T00:00:00.000Z');
  });

  it('ignores junk in storage', () => {
    expect(addTouch([null, {}, 'x', t('direct', '2026-12-01T00:00:00Z')], null)).toHaveLength(1);
  });
});

describe('orderAttribution: what the order stores', () => {
  it('first touch from storage, last real touch, every visit', () => {
    const out = orderAttribution({
      firstTouch: { channel: 'meta_ads', utm_campaign: 'katana_dec', landing_page: '/product/p1' },
      touches: [
        { channel: 'meta_ads', at: '2026-12-01T10:00:00Z', landing_page: '/product/p1', fbclid: 'IwAR1' },
        { channel: 'google_ads', at: '2026-12-03T08:00:00Z', referrer: 'google.com', landing_page: '/category/anime-katana', gclid: 'Cj0KCQ' },
        { channel: 'google_organic', at: '2026-12-03T09:00:00Z', referrer: 'google.com', landing_page: '/' },
        { channel: 'direct', at: '2026-12-04T09:00:00Z', landing_page: '/cart' },
      ],
    });
    expect(out.firstTouch.channel).toBe('meta_ads');
    expect(out.lastTouch.channel).toBe('google_organic');
    expect(out.touches.map((x) => x.channel)).toEqual(['meta_ads', 'google_ads', 'google_organic', 'direct']);
    expect(out.touches[0].fbclid).toBeUndefined(); // the list stays compact
    expect(out.touches[1].gclid).toBe('Cj0KCQ'); // except the Google Ads click id
  });

  it('only direct visits: first and last touch are direct', () => {
    const out = orderAttribution({ firstTouch: {}, touches: [{ channel: 'direct', at: '2026-12-04T09:00:00Z' }] });
    expect(out.firstTouch.channel).toBe('direct');
    expect(out.lastTouch.channel).toBe('direct');
  });

  it('nothing recorded: nulls, empty list', () => {
    expect(orderAttribution({})).toEqual({ firstTouch: null, lastTouch: null, touches: [] });
  });
});
