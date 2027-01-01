import { describe, it, expect } from 'vitest';
import { shortOptionLabels } from '../../../utils/optionLabels';

describe('shortOptionLabels', () => {
  it('drops the shared ending so the differing words stay whole', () => {
    expect(shortOptionLabels(['Single Katana Sword Display Stand', 'Double Katana Sword Display Stand', 'Triple Katana Sword Display Stand']))
      .toEqual(['Single Katana', 'Double Katana', 'Triple Katana']);
  });
  it('keeps names that share nothing', () => {
    expect(shortOptionLabels(['Red Pen Stand', 'Blue Lamp'])).toEqual(['Red Pen Stand', 'Blue Lamp']);
  });
  it('keeps a single option as is', () => {
    expect(shortOptionLabels(['Single Katana Sword Display Stand'])).toEqual(['Single Katana Sword Display Stand']);
  });
  it('never shortens a name to one word', () => {
    expect(shortOptionLabels(['Red Stand', 'Blue Stand'])).toEqual(['Red Stand', 'Blue Stand']);
  });
});
