// "Pick up where you left off": the last product pages this browser opened, newest first. Local to the device
// (nothing is sent anywhere); the home page reads it after load, so prerendered HTML never depends on it.
import { useSyncExternalStore } from 'react';

const KEY = 'un_recently_viewed';
const MAX = 8;

export const getRecentlyViewed = () => {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(0, MAX) : [];
  } catch { return []; }
};

export const rememberViewed = (productId) => {
  if (!productId) return;
  try {
    const next = [String(productId), ...getRecentlyViewed().filter((x) => x !== String(productId))].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* private mode / storage full: the strip just stays empty */ }
};

const noop = () => () => {};
const raw = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
/** The ids for render: [] on the server and during hydration (so prerendered HTML never depends on this device), real after. */
export const useRecentlyViewed = () => {
  const text = useSyncExternalStore(noop, raw, () => '');
  try { const list = JSON.parse(text || '[]'); return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(0, MAX) : []; } catch { return []; }
};
