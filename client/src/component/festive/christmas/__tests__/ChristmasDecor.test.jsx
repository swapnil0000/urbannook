import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SiteCampaignProvider } from '../../../../hooks/useSiteCampaign';
import ChristmasPageDecor, { ChristmasSectionDecor, HollyDivider } from '../ChristmasDecor';

/**
 * What actually reaches the page for a Christmas campaign. The gate itself is
 * covered in hooks/__tests__/useSiteCampaign.test.jsx; this file renders the
 * real decorations and checks that each admin switch adds or removes exactly
 * its own piece and nothing else — and that a campaign that is off, a Diwali
 * campaign or a theme this build does not know draws nothing at all.
 */

const CHRISTMAS_PARTS = ['snow', 'baubles', 'holly', 'gifts'];
const SHARED_PARTS = ['headerAccent', 'countdown', 'sectionAccents'];
const DIWALI_PARTS = ['lights', 'diyas', 'torans', 'rangoli', 'sparkles', 'fireworks'];
const ALL_PARTS = [...SHARED_PARTS, ...CHRISTMAS_PARTS, ...DIWALI_PARTS];

const campaign = (over = {}) => ({
  id: '000000000000000000000001',
  themeKey: 'christmas',
  startsAt: new Date(Date.now() - 864e5).toISOString(),
  endsAt: new Date(Date.now() + 864e5).toISOString(),
  elements: Object.fromEntries(ALL_PARTS.map((k) => [k, true])),
  locations: { home: true, collection: true, product: true, other: true },
  showOnMobile: true,
  mobileEffects: true,
  countdownLabel: 'Festive offers end in',
  texts: {},
  sections: [],
  messages: [],
  preview: false,
  ...over,
});

const off = (...keys) => ({
  elements: { ...Object.fromEntries(ALL_PARTS.map((k) => [k, true])), ...Object.fromEntries(keys.map((k) => [k, false])) },
});

let fetchMock;
let isPhone = false;

/** Mounts every Christmas piece at once and counts what rendered. */
const mount = async ({ live = null, route = '/', phone = false, answers } = {}) => {
  isPhone = phone;
  fetchMock.mockReset();
  const answer = (c) => ({ ok: true, json: async () => ({ data: { campaign: c, serverTime: new Date().toISOString() } }) });
  // `answers` gives one reply per request, for the cases where the server's
  // answer changes between them (a campaign that ends while the tab is open).
  if (answers) {
    answers.forEach((c) => fetchMock.mockImplementationOnce(async () => answer(c)));
    fetchMock.mockImplementation(async () => answer(answers[answers.length - 1]));
  } else {
    fetchMock.mockImplementation(async () => answer(live));
  }
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <SiteCampaignProvider>
        <ChristmasPageDecor />
        <ChristmasSectionDecor />
        <HollyDivider />
      </SiteCampaignProvider>
    </MemoryRouter>,
  );
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const c = view.container;
  const count = () => ({
    snow: within(c).queryAllByTestId ? c.querySelectorAll('.xm-snow').length : 0,
    flakes: c.querySelectorAll('.xm-flake').length,
    garland: c.querySelectorAll('.xm-garland').length,
    stars: c.querySelectorAll('svg[viewBox="0 0 24 24"]').length,
    moons: c.querySelectorAll('svg[viewBox="0 0 28 28"]').length,
    bulbs: c.querySelectorAll('svg[viewBox="0 0 12 18"]').length,
    holly: c.querySelectorAll('svg[viewBox="0 0 48 34"]').length,
    gifts: c.querySelectorAll('svg[viewBox="0 0 44 42"]').length,
    // pieces hanging off the swag only — the corner gift stack has a bauble
    // and a bell of its own, and those belong to the gift switch
    baubles: [...c.querySelectorAll('.xm-hang')].filter((n) => !n.closest('.xm-stack')).length,
    bells: [...c.querySelectorAll('.xm-ring')].filter((n) => !n.closest('.xm-stack')).length,
    stack: c.querySelectorAll('.xm-stack').length,
    tree: c.querySelectorAll('.xm-tree').length,
    stackGifts: c.querySelectorAll('.xm-stack svg[viewBox="0 0 100 96"]').length,
  });
  return Object.assign(count, { unmount: view.unmount, container: c });
};

beforeEach(() => {
  isPhone = false;
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('matchMedia', (query) => ({
    matches: isPhone && query.includes('max-width'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.festive;
  document.documentElement.classList.remove('xm-trim');
});

describe('Christmas decorations', () => {
  it('A — all four switches on: snow, garland, holly and gifts all render', async () => {
    const n = await mount({ live: campaign() });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().snow).toBeGreaterThan(0);
    expect(n().flakes).toBeGreaterThan(10);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().gifts).toBeGreaterThan(0);
    expect(n().baubles).toBeGreaterThan(0);
    expect(n().bells).toBeGreaterThan(0);
    // the string is stars and a moon, not a pine swag
    expect(n().stars).toBeGreaterThan(4);
    expect(n().moons).toBeGreaterThan(0);
    // green/red fairy lights fill the gaps between them
    expect(n().bulbs).toBeGreaterThan(4);
    expect(n().stack).toBe(1);
    expect(n().tree).toBe(1);
    expect(n().stackGifts).toBeGreaterThan(3);
  });

  it('B — snow off: no flakes, everything else stays', async () => {
    const n = await mount({ live: campaign(off('snow')) });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().snow).toBe(0);
    expect(n().flakes).toBe(0);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().gifts).toBeGreaterThan(0);
  });

  it('C — garlands off: no swag and no baubles, everything else stays', async () => {
    const n = await mount({ live: campaign(off('baubles')) });
    await waitFor(() => expect(n().flakes).toBeGreaterThan(0));
    expect(n().garland).toBe(0);
    expect(n().baubles).toBe(0);
    expect(n().bells).toBe(0);
    expect(n().stars).toBe(0);
    expect(n().moons).toBe(0);
    expect(n().bulbs).toBe(0);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().gifts).toBeGreaterThan(0);
  });

  it('D — holly off: no sprigs and no seam divider, everything else stays', async () => {
    const n = await mount({ live: campaign(off('holly')) });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().holly).toBe(0);
    expect(n().gifts).toBeGreaterThan(0);
    expect(n().flakes).toBeGreaterThan(0);
  });

  it('E — gifts off: no gift boxes, everything else stays', async () => {
    const n = await mount({ live: campaign(off('gifts')) });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().gifts).toBe(0);
    expect(n().stack).toBe(0);
    expect(n().tree).toBe(0);
    expect(n().stackGifts).toBe(0);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().flakes).toBeGreaterThan(0);
  });

  it('S — the corner gift stack is hidden from assistive tech and holds nothing focusable', async () => {
    const n = await mount({ live: campaign() });
    await waitFor(() => expect(n().stack).toBe(1));
    const stack = n.container.querySelector('.xm-stack');
    expect(stack.getAttribute('aria-hidden')).toBe('true');
    // every piece inside is decorative, so nothing in it can be tabbed to
    expect(stack.querySelectorAll('a,button,input,[tabindex]').length).toBe(0);
  });

  it('T — the card trim class goes on <html> with Section accents, and comes off again', async () => {
    const on = await mount({ live: campaign() });
    await waitFor(() => expect(document.documentElement.classList.contains('xm-trim')).toBe(true));
    on.unmount();
    expect(document.documentElement.classList.contains('xm-trim')).toBe(false);

    // switch off → the cards keep their own border, whatever else is running
    await mount({ live: campaign(off('sectionAccents')) });
    await waitFor(() => expect(document.documentElement.dataset.festive).toBe('christmas'));
    expect(document.documentElement.classList.contains('xm-trim')).toBe(false);
  });

  it('U — a Diwali campaign never puts the Christmas card trim on <html>', async () => {
    await mount({ live: campaign({ themeKey: 'diwali' }) });
    await waitFor(() => expect(document.documentElement.dataset.festive).toBe('diwali'));
    expect(document.documentElement.classList.contains('xm-trim')).toBe(false);
  });

  it('F — all four off while the campaign runs: no decoration at all', async () => {
    const n = await mount({ live: campaign(off(...CHRISTMAS_PARTS)) });
    await waitFor(() => expect(document.documentElement.dataset.festive).toBe('christmas'));
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0, baubles: 0 });
  });

  it('G — no campaign: nothing renders', async () => {
    const n = await mount({ live: null });
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
  });

  it('H — a campaign that has ended clears itself, with no reload', async () => {
    // the server sent it just before it ended, and has nothing live after that
    const n = await mount({ answers: [campaign({ endsAt: new Date(Date.now() - 1000).toISOString() }), null] });
    // the provider notices the end time passing and drops the campaign on its
    // own; the decorations go with it
    await waitFor(() => expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 }));
  });

  // Before the start date the server simply sends no campaign (its clock is
  // the one that counts — see the server's own e2e test), and then the page
  // looks exactly like "G — no campaign" above.

  it('J — phone with mobile visibility off: nothing renders', async () => {
    const n = await mount({ live: campaign({ showOnMobile: false }), phone: true });
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
  });

  it('K — phone with heavy effects off: no snow, the still pieces stay', async () => {
    const n = await mount({ live: campaign({ mobileEffects: false }), phone: true });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().flakes).toBe(0);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().gifts).toBeGreaterThan(0);
  });

  it('M — a page the admin switched off: nothing renders there', async () => {
    const n = await mount({ live: campaign({ locations: { home: false, collection: true, product: true, other: true } }), route: '/' });
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
  });

  it('O — checkout is never decorated, whatever the admin set', async () => {
    const n = await mount({ live: campaign(), route: '/checkout' });
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
    const p = await mount({ live: campaign(), route: '/payment-processing' });
    expect(p()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
  });

  it('R — a Diwali campaign draws no Christmas decoration', async () => {
    const n = await mount({ live: campaign({ themeKey: 'diwali' }) });
    await waitFor(() => expect(document.documentElement.dataset.festive).toBe('diwali'));
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0, baubles: 0 });
  });

  it('a theme this build does not know draws nothing (never Christmas as a fallback)', async () => {
    const n = await mount({ live: campaign({ themeKey: 'easter' }) });
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
    expect(document.documentElement.dataset.festive).toBeUndefined();
  });
});
