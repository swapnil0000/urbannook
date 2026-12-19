import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SiteCampaignProvider } from '../../../../hooks/useSiteCampaign';
import ChristmasPageDecor, { ChristmasSectionDecor, HollyDivider } from '../ChristmasDecor';

// the wait for the page to finish loading is covered in afterLoad.test.js; here the effect scripts may start at once
vi.mock('../afterLoad', () => ({ afterPageLoad: () => Promise.resolve() }));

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
    // the supplied <xmas-garland>, hung over the top of the page (overlay: takes no space)
    garland: c.querySelectorAll('xmas-garland[overlay]').length,
    garlandScript: document.querySelectorAll('script[src="/christmas-garland/garland.js"]').length,
    holly: c.querySelectorAll('svg[viewBox="0 0 48 34"]').length,
    gifts: c.querySelectorAll('svg[viewBox="0 0 44 42"]').length,
    tree: c.querySelectorAll('xmas-tree[corner]').length,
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
  document.querySelectorAll('script[src^="/christmas"]').forEach((el) => el.remove());
});

describe('Christmas decorations', () => {
  it('A — all four switches on: snow, garland, holly and gifts all render', async () => {
    const n = await mount({ live: campaign() });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().snow).toBeGreaterThan(0);
    expect(n().flakes).toBeGreaterThan(10);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().gifts).toBeGreaterThan(0);
    // exactly one garland, and its classic script is added once (never in index.html)
    expect(n().garland).toBe(1);
    await waitFor(() => expect(n().garlandScript).toBe(1));
    expect(n().tree).toBe(1);
  });

  it('B — snow off: no flakes, everything else stays', async () => {
    const n = await mount({ live: campaign(off('snow')) });
    await waitFor(() => expect(n().garland).toBeGreaterThan(0));
    expect(n().snow).toBe(0);
    expect(n().flakes).toBe(0);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().gifts).toBeGreaterThan(0);
  });

  it('C — garlands off: no garland, everything else stays', async () => {
    const n = await mount({ live: campaign(off('baubles')) });
    await waitFor(() => expect(n().flakes).toBeGreaterThan(0));
    expect(n().garland).toBe(0);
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
    expect(n().tree).toBe(0);
    expect(n().holly).toBeGreaterThan(0);
    expect(n().flakes).toBeGreaterThan(0);
  });

  it('S — the corner tree moves the help button while it shows, and undoes that on unmount', async () => {
    const n = await mount({ live: campaign() });
    await waitFor(() => expect(n().tree).toBe(1));
    expect(n.container.querySelector('xmas-tree').getAttribute('aria-hidden')).toBe('true');
    expect(document.documentElement.classList.contains('xm-tree-on')).toBe(true);
    expect(document.querySelectorAll('script[src="/christmas/christmas.js"]').length).toBe(1);
    // scrolled down: the tree slides away; back at the top: it returns
    const root = document.documentElement;
    expect(root.classList.contains('xm-tree-away')).toBe(false);
    window.scrollY = 400;
    window.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(root.classList.contains('xm-tree-away')).toBe(true));
    window.scrollY = 0;
    window.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(root.classList.contains('xm-tree-away')).toBe(false));
    window.scrollY = 400;
    window.dispatchEvent(new Event('scroll'));
    await waitFor(() => expect(root.classList.contains('xm-tree-away')).toBe(true));
    n.unmount();
    expect(root.classList.contains('xm-tree-on')).toBe(false);
    expect(root.classList.contains('xm-tree-away')).toBe(false);
    window.scrollY = 0;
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
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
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
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
  });

  it('a theme this build does not know draws nothing (never Christmas as a fallback)', async () => {
    const n = await mount({ live: campaign({ themeKey: 'easter' }) });
    expect(n()).toMatchObject({ snow: 0, garland: 0, holly: 0, gifts: 0 });
    expect(document.documentElement.dataset.festive).toBeUndefined();
  });
});
