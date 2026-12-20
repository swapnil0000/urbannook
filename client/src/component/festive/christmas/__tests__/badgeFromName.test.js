import { describe, it, expect } from 'vitest';
import { badgeFromName } from '../useChristmasCards';

describe('badgeFromName (home Christmas box)', () => {
  it.each([
    ['Buy 2 Katanas, get a Display Stand FREE', 'FREE'],
    ['Buy 2 Pen Stands, save ₹120', 'SAVE ₹120'],
    ['Buy a Lamp, get ₹150 off a Pen Stand', '₹150 OFF'],
    ['Get 20% off on lamps', '20% OFF'],
    ['Save ₹1,250 on combo', 'SAVE ₹1,250'],
    ['Buy a Katana + Display Stand', ''],
    ['', ''],
    [undefined, ''],
  ])('%s -> %s', (name, badge) => expect(badgeFromName(name)).toBe(badge));
});
