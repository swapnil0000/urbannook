import { describe, it, expect } from 'vitest';
import { giftTheme, BUDGET_CHIPS, urgentText } from '../blogTheme';

describe('giftTheme', () => {
  it('is null for anime / sword stories', () => {
    expect(giftTheme({ slug: 'enma-zoro-sword-wano', tags: ['one piece', 'katana'] })).toBeNull();
    expect(giftTheme(null)).toBeNull();
  });

  it('marks Secret Santa posts (by slug or tag) as santa + urgent', () => {
    const t = giftTheme({ slug: 'secret-santa-gifts-delhi-ncr', tags: [] });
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
