import { describe, it, expect } from 'vitest';
import { giftTheme, BUDGET_CHIPS, urgentText, santaSeasonOver, hiddenFromList, newYearTheme, NEW_YEAR_HUB, newYearNcrText, storyTheme } from '../blogTheme';

const IN_SEASON = new Date('2026-12-20T06:00:00Z');
const AFTER = new Date('2026-12-25T19:00:00Z'); // 26 Dec 00:30 IST

describe('giftTheme', () => {
  it('is null for anime / sword stories', () => {
    expect(giftTheme({ slug: 'enma-zoro-sword-wano', tags: ['one piece', 'katana'] })).toBeNull();
    expect(giftTheme(null)).toBeNull();
  });

  it('marks Secret Santa posts (by slug or tag) as santa + urgent', () => {
    const t = giftTheme({ slug: 'secret-santa-gifts-delhi-ncr', tags: [] }, IN_SEASON);
    expect(t).toMatchObject({ santa: true, urgent: true });
    expect(t.kicker).toMatch(/Secret Santa/);
    expect(giftTheme({ slug: 'office-picks', tags: ['Secret Santa'] }).santa).toBe(true);
  });

  it('gives other gift posts the festive look without the urgent NCR button', () => {
    const t = giftTheme({ slug: 'katana-gift-guide-india', tags: ['katana'] });
    expect(t).toMatchObject({ santa: false, urgent: false });
    expect(giftTheme({ slug: 'some-post', tags: ['christmas'] })).not.toBeNull();
  });

  it('leaves the current post out of the budget chips', () => {
    const t = giftTheme({ slug: 'best-gifts-under-500-india', tags: [] });
    expect(t.chips).toHaveLength(BUDGET_CHIPS.length - 1);
    expect(t.chips.find((c) => c.to.endsWith('under-500-india'))).toBeUndefined();
  });

  it('pre-fills the WhatsApp text with the post title', () => {
    expect(urgentText('Last-Minute Gifts')).toContain('"Last-Minute Gifts"');
  });
});

describe('Secret Santa season', () => {
  it('is on from 1 to 25 Dec India time, over from 26 Dec', () => {
    expect(santaSeasonOver(IN_SEASON)).toBe(false);
    expect(santaSeasonOver(new Date('2026-12-25T18:00:00Z'))).toBe(false); // 25 Dec 23:30 IST
    expect(santaSeasonOver(AFTER)).toBe(true);
    expect(santaSeasonOver(new Date('2027-06-01T00:00:00Z'))).toBe(true);
    expect(santaSeasonOver(new Date('2027-12-01T00:00:00Z'))).toBe(false);
  });

  it('after the season: banner to the New Year hub, no urgent button, hidden from the list', () => {
    const post = { slug: 'secret-santa-gift-ideas-india', tags: ['secret santa'] };
    const t = giftTheme(post, AFTER);
    expect(t.seasonOver).toMatchObject({ to: NEW_YEAR_HUB });
    expect(t.urgent).toBe(false);
    expect(giftTheme(post, IN_SEASON).seasonOver).toBeNull();
    expect(hiddenFromList(post, AFTER)).toBe(true);
    expect(hiddenFromList(post, IN_SEASON)).toBe(false);
    expect(hiddenFromList({ slug: 'best-gifts-under-500-india', tags: ['gifts'] }, AFTER)).toBe(false);
  });
});

describe('newYearTheme', () => {
  it('picks New Year posts by slug or tag, and lists the other New Year posts', () => {
    const t = newYearTheme({ slug: 'new-year-gift-ideas-india', tags: [] });
    expect(t.kicker).toMatch(/New Year 2027/);
    expect(t.more.find((m) => m.to === '/blog/new-year-gift-ideas-india')).toBeUndefined();
    expect(newYearTheme({ slug: 'anime-characters-new-beginnings', tags: ['new year', 'anime'] })).not.toBeNull();
    expect(newYearTheme({ slug: 'zoro-swords-explained', tags: ['one piece'] })).toBeNull();
    expect(newYearTheme(null)).toBeNull();
  });

  it('WhatsApp text asks, never promises', () => {
    expect(newYearNcrText('X')).toMatch(/Is Rapido delivery or pickup possible\?/);
  });
});

describe('storyTheme', () => {
  it('uses the New Year words and NCR WhatsApp button for New Year posts', () => {
    const t = storyTheme({ slug: 'new-year-gift-for-yourself', title: 'A gift to yourself', tags: [] });
    expect(t.kind).toBe('new-year');
    expect(t.whatsapp.source).toBe('BLOG_NEW_YEAR');
    expect(t.links.items.find((l) => l.to.endsWith('new-year-gift-for-yourself'))).toBeUndefined();
  });

  it('gift posts get budget links; only Secret Santa in season gets WhatsApp', () => {
    expect(storyTheme({ slug: 'best-gifts-under-500-india', tags: [] }, IN_SEASON)).toMatchObject({ kind: 'gift', whatsapp: null });
    expect(storyTheme({ slug: 'secret-santa-gifts-delhi-ncr', tags: [] }, IN_SEASON).whatsapp.source).toBe('BLOG_SANTA');
    const after = storyTheme({ slug: 'secret-santa-gifts-delhi-ncr', tags: [] }, AFTER);
    expect(after.whatsapp).toBeNull();
    expect(after.seasonOver.to).toBe(NEW_YEAR_HUB);
  });

  it('normal stories link to their series shop and stories, no WhatsApp button', () => {
    const t = storyTheme({ slug: 'luffy-ace-sabo-asl-brothers-figure', tags: [], series: { slug: 'one-piece', name: 'One Piece' } });
    expect(t).toMatchObject({ kind: 'story', whatsapp: null, seasonOver: null });
    expect(t.kicker).toMatch(/One Piece/);
    expect(t.next.map((l) => l.to)).toEqual(['/category/one-piece', '/blog#one-piece']);
    expect(storyTheme({ slug: 'desk-setup-ideas', tags: [] })).toMatchObject({ links: null, next: [] });
  });
});
