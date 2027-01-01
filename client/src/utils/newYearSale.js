import { useSyncExternalStore } from 'react';

// New Year sale window (IST). The bar, the cards' ribbon and the home offers section show only inside it and
// disappear by themselves after the end - nothing to switch off. The offers themselves live in the admin
// (Promotions); this is only the look.
export const NEW_YEAR_START_MS = Date.parse('2026-12-30T00:00:00+05:30');
// Brought back on 2 Jan 2027 after the first run ended on 1 Jan: now runs to 4 Jan 2027 23:59 IST.
export const NEW_YEAR_END_MS = Date.parse('2027-01-04T23:59:59+05:30');
// From this moment the bar says "back by popular demand" (the sale ended once and returned).
export const NEW_YEAR_BACK_FROM_MS = Date.parse('2027-01-02T00:00:00+05:30');

// ONE clock for the whole page (a product list has dozens of cards, each must not run its own timer).
// It ticks every second only while something is subscribed.
const listeners = new Set();
let timer = null;
const subscribe = (cb) => {
  listeners.add(cb);
  if (!timer) timer = setInterval(() => listeners.forEach((l) => l()), 1000);
  return () => {
    listeners.delete(cb);
    if (!listeners.size && timer) { clearInterval(timer); timer = null; }
  };
};
const inWindow = (ms) => ms >= NEW_YEAR_START_MS && ms <= NEW_YEAR_END_MS;

/** true only on the client, inside the sale window. Re-renders only when this flips, not every second. */
export function useNewYearLive() {
  return useSyncExternalStore(subscribe, () => inWindow(Date.now()), () => false);
}

// The server (and hydration) reads null, so the prerendered HTML never bakes in a sale state.
const clientSecond = () => Math.floor(Date.now() / 1000);
const serverSecond = () => null;

/** { live, d, h, m, s } - the countdown; re-renders every second, so use it in ONE place (the bar, the PDP strip). */
export function useNewYearSale() {
  const sec = useSyncExternalStore(subscribe, clientSecond, serverSecond);
  const now = sec == null ? null : sec * 1000;
  if (now == null || !inWindow(now)) return { live: false, d: 0, h: 0, m: 0, s: 0 };
  const left = Math.floor((NEW_YEAR_END_MS - now) / 1000);
  return { live: true, d: Math.floor(left / 86400), h: Math.floor((left % 86400) / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 };
}
