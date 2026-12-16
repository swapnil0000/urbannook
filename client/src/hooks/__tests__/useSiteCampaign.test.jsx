import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SiteCampaignProvider, useSiteCampaign } from '../useSiteCampaign';

/**
 * The festive layer's gate. One campaign decides everything the storefront
 * shows festively, so this covers the rules that must never slip: a theme only
 * ever shows its own decorations, an unknown theme shows nothing at all (never
 * another theme as a fallback), the admin's switches/pages/phone rules decide,
 * checkout is never decorated, and the admin's wording wins over the theme's.
 */

const DIWALI_PARTS = ['lights', 'diyas', 'torans', 'rangoli', 'sparkles', 'fireworks'];
const CHRISTMAS_PARTS = ['snow', 'baubles', 'holly', 'gifts'];
const SHARED_PARTS = ['headerAccent', 'countdown', 'sectionAccents'];
const ALL_PARTS = [...SHARED_PARTS, ...DIWALI_PARTS, ...CHRISTMAS_PARTS];

// What the server sends for a live campaign (it only ever sends a theme its
// own switches; the extra keys here prove the client gates on the theme too).
const campaign = (over = {}) => ({
  id: '000000000000000000000001',
  themeKey: 'christmas',
  startsAt: new Date(Date.now() - 864e5).toISOString(),
  endsAt: new Date(Date.now() + 864e5).toISOString(),
  elements: Object.fromEntries(ALL_PARTS.map((k) => [k, true])),
  locations: { home: true, collection: true, product: true, other: false },
  showOnMobile: true,
  mobileEffects: false,
  countdownLabel: 'Festive offers end in',
  texts: {},
  stripText: '',
  phuljadi: null,
  sections: [],
  messages: [{ text: 'Free shipping over ₹999', linkUrl: '/offers' }],
  preview: false,
  ...over,
});

const Probe = () => {
  const { active, themeKey, copy, can, messages } = useSiteCampaign();
  return (
    <pre data-testid="probe">
      {JSON.stringify({
        active,
        themeKey,
        allowed: ALL_PARTS.filter((e) => can(e)),
        heavy: ALL_PARTS.filter((e) => can(e, { heavy: true })),
        copy,
        messages: messages.length,
      })}
    </pre>
  );
};

let fetchMock;
let isPhone = false;

const answer = (live, serverTime = new Date().toISOString()) =>
  ({ ok: true, json: async () => ({ data: { campaign: live, serverTime } }) });

/** Mounts the provider with what the server would answer, and reads the gate. */
const mount = async ({ live = null, route = '/', phone = false, answers, probes = 1 } = {}) => {
  isPhone = phone;
  fetchMock.mockReset();
  if (answers) answers.forEach((a) => fetchMock.mockImplementationOnce(async () => answer(a)));
  else fetchMock.mockImplementation(async () => answer(live));
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <SiteCampaignProvider>
        {Array.from({ length: probes }, (_, i) => <Probe key={i} />)}
      </SiteCampaignProvider>
    </MemoryRouter>,
  );
  const read = () => JSON.parse(within(view.container).getAllByTestId('probe')[0].textContent);
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  return Object.assign(read, { unmount: view.unmount, view });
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
});

describe('festive campaign gate', () => {
  it('Christmas live: only Christmas and shared parts, with Christmas wording', async () => {
    const read = await mount({ live: campaign() });
    await waitFor(() => expect(read().active).toBe(true));

    expect(read().allowed.sort()).toEqual([...SHARED_PARTS, ...CHRISTMAS_PARTS].sort());
    expect(read().allowed.filter((e) => DIWALI_PARTS.includes(e))).toEqual([]);
    expect(read().copy.saleTitle).toBe('Christmas Sale');
    expect(read().copy.badge).toBe('Christmas Special');
    expect(document.documentElement.dataset.festive).toBe('christmas');
  });

  it('Diwali live: unchanged — only Diwali and shared parts, Diwali wording', async () => {
    const read = await mount({ live: campaign({ themeKey: 'diwali' }) });
    await waitFor(() => expect(read().active).toBe(true));

    expect(read().allowed.sort()).toEqual([...SHARED_PARTS, ...DIWALI_PARTS].sort());
    expect(read().allowed.filter((e) => CHRISTMAS_PARTS.includes(e))).toEqual([]);
    expect(read().copy.saleTitle).toBe('Diwali Sale');
    expect(read().copy.badge).toBe('Diwali Special');
    expect(read().copy.priceLabel).toBe('Diwali Price');
    expect(document.documentElement.dataset.festive).toBe('diwali');
  });

  it('one switch off hides only that decoration', async () => {
    const read = await mount({ live: campaign({ elements: { ...campaign().elements, snow: false } }) });
    await waitFor(() => expect(read().active).toBe(true));

    expect(read().allowed).not.toContain('snow');
    expect(read().allowed).toEqual(expect.arrayContaining(['baubles', 'holly', 'gifts', 'countdown']));
  });

  it('campaign off, expired or outside its dates: the normal site', async () => {
    const read = await mount({ live: null });
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    expect(read().active).toBe(false);
    expect(read().allowed).toEqual([]);
    expect(read().copy).toEqual({});
    expect(read().messages).toBe(0);
    expect(document.documentElement.dataset.festive).toBeUndefined();
  });

  it('a campaign that ends while the tab is open drops itself', async () => {
    // First answer: live but one second from its end. Then the server says none.
    const ending = campaign({ endsAt: new Date(Date.now() + 1000).toISOString() });
    const read = await mount({ answers: [ending, null] });
    await waitFor(() => expect(read().active).toBe(true));
    await waitFor(() => expect(read().active).toBe(false), { timeout: 4000 });
    expect(document.documentElement.dataset.festive).toBeUndefined();
  });

  it('an unknown theme is ignored completely — never another theme instead', async () => {
    const read = await mount({ live: campaign({ themeKey: 'easter' }) });
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    expect(read().active).toBe(false);
    expect(read().themeKey).toBe(null);
    expect(read().allowed).toEqual([]);
    expect(read().copy).toEqual({});
    expect(document.documentElement.dataset.festive).toBeUndefined();
  });

  it('phones: the master switch hides everything, heavy parts need their own switch', async () => {
    const off = await mount({ live: campaign({ showOnMobile: false }), phone: true });
    await waitFor(() => expect(off().active).toBe(true));
    expect(off().allowed).toEqual([]);
    off.unmount();

    const on = await mount({ live: campaign({ showOnMobile: true, mobileEffects: false }), phone: true });
    await waitFor(() => expect(on().allowed.length).toBeGreaterThan(0));
    expect(on().heavy).toEqual([]);
  });

  it('page targeting: a page the admin switched off gets nothing', async () => {
    const live = campaign({ locations: { home: true, collection: true, product: false, other: false } });
    const onProduct = await mount({ live, route: '/product/lamp-1' });
    await waitFor(() => expect(onProduct().active).toBe(true));
    expect(onProduct().allowed).toEqual([]);
    onProduct.unmount();

    const onHome = await mount({ live, route: '/' });
    await waitFor(() => expect(onHome().allowed.length).toBeGreaterThan(0));
  });

  it('checkout and payment are never decorated', async () => {
    for (const route of ['/checkout', '/payment-processing', '/order-confirm/1']) {
      const read = await mount({ live: campaign(), route });
      await waitFor(() => expect(read().active).toBe(true));
      expect(read().allowed).toEqual([]);
      expect(read().messages).toBe(0);
      read.unmount();
    }
  });

  it("the admin's own wording wins over the theme's", async () => {
    const read = await mount({ live: campaign({ texts: { saleTitle: 'Winter Sale', badge: 'Winter pick' } }) });
    await waitFor(() => expect(read().active).toBe(true));

    expect(read().copy.saleTitle).toBe('Winter Sale');
    expect(read().copy.badge).toBe('Winter pick');
    // A key the admin left alone keeps the theme's wording.
    expect(read().copy.offersTitle).toBe('Christmas Offers');
  });

  it('asks the server once, however many parts read the campaign', async () => {
    const read = await mount({ live: campaign(), probes: 3 });
    await waitFor(() => expect(read().active).toBe(true));
    expect(within(read.view.container).getAllByTestId('probe')).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
