import { useCallback } from 'react';
import { useSiteCampaign } from '../../../hooks/useSiteCampaign';
import { afterPageLoad } from './afterLoad';

/*
 * Bridge to the supplied <xmas-magic> effects (/public/christmas/christmas.js):
 * snow, shooting stars, gift confetti and the bell. The script has no public
 * "play at x,y" call, so an effect is played the documented way — an
 * <xmas-magic> element's play() — on a throw-away invisible one placed where
 * the effect should start. christmas.js itself is never edited.
 */
const SCRIPT = '/christmas/christmas.js';
const GARLAND_SCRIPT = '/christmas-garland/garland.js';
const pending = {};
const dead = new Set(); // one try only: a script that cannot load simply means no effects

// Loads a supplied script once, as a classic script (they find their images through document.currentScript),
// and resolves when its custom element exists.
const loadScript = (src, element) => {
  if (dead.has(src) || typeof document === 'undefined') return Promise.reject(new Error(`${src} unavailable`));
  // (a tag that was removed from the page is added again, so a cached promise never hides a missing script)
  if (!pending[src] || !document.querySelector(`script[src="${src}"]`)) {
    pending[src] = new Promise((resolve, reject) => {
      let tag = document.querySelector(`script[src="${src}"]`);
      if (!tag) {
        tag = document.createElement('script');
        tag.src = src;
        tag.onerror = () => { dead.add(src); delete pending[src]; reject(new Error(`${src} did not load`)); };
        document.body.appendChild(tag);
      }
      customElements.whenDefined(element).then(resolve);
    });
  }
  return pending[src];
};

/** christmas.js: <xmas-tree>, <xmas-santa>, <xmas-magic>. */
// `now`: the shopper just tapped something, so it must not wait for the page to finish loading
export const loadXmas = ({ now = false } = {}) => (now ? loadScript(SCRIPT, 'xmas-magic') : afterPageLoad().then(() => loadScript(SCRIPT, 'xmas-magic')));
/** garland.js: <xmas-garland>. */
export const loadGarland = () => afterPageLoad().then(() => loadScript(GARLAND_SCRIPT, 'xmas-garland'));

// Santa's sleigh across the screen, once. <xmas-santa> normally repeats on a timer, so this one is told to start
// at once (delay 0), never come back (every is far off) and is taken away when its flight is over. It is lifted
// above the cart drawer (z 9999), which would otherwise hide it.
const SANTA_FLIGHT_SECONDS = 7;
// `topPercent`: how far down the screen the sleigh flies (percent of the height); the default is high up
export const flySanta = async (seconds = SANTA_FLIGHT_SECONDS, topPercent = 12) => {
  try { await loadXmas({ now: true }); } catch { return false; }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false; // <xmas-santa> itself stays on the ground then
  if (document.querySelector('xmas-santa[data-once]')) return false; // one sleigh in the air at a time
  const el = document.createElement('xmas-santa');
  el.setAttribute('data-once', '');
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('delay', '0');
  el.setAttribute('every', '99999');
  el.setAttribute('duration', String(seconds));
  el.setAttribute('top', String(topPercent));
  el.style.cssText = '--xmas-santa-z:10001;--xmas-santa-size:190px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), (seconds + 3) * 1000);
  return true;
};

// Santa and snow, then `go`: the checkout opens as the sleigh leaves. Where the flight cannot run (reduced motion,
// script not loaded) `go` happens at once, so a shopper is never held up by decoration.
const CHECKOUT_FLIGHT_SECONDS = 2.6;
const FLIGHT_START_WAIT_MS = 1200; // the effect script (a small file) is not up by then: skip the flight, never keep a buyer waiting
// `button`: the checkout button that was tapped. The sleigh flies just above it and the button gets stars, snow and a glow.
export const santaThen = async (go, button) => {
  const rect = button?.isConnected ? button.getBoundingClientRect() : null;
  const topPercent = rect ? Math.min(90, Math.max(5, ((rect.top - 40) / window.innerHeight) * 100)) : 12;
  const flew = await Promise.race([flySanta(CHECKOUT_FLIGHT_SECONDS, topPercent), new Promise((r) => setTimeout(() => r(false), FLIGHT_START_WAIT_MS))]);
  if (!flew) { go(); return; }
  const at = rect ? { x: rect.left + rect.width / 2, y: rect.top } : { x: window.innerWidth / 2, y: 70 };
  playXmas('snow', at);
  if (rect) {
    button.classList.add('xm-btn-glow');
    setTimeout(() => playXmas('stars', at), 700); // as the sleigh passes over the button
    setTimeout(() => playXmas('stars', { x: rect.left + rect.width * 0.8, y: rect.top + rect.height / 2 }), 1100);
    setTimeout(() => button.classList.remove('xm-btn-glow'), CHECKOUT_FLIGHT_SECONDS * 1000);
  }
  setTimeout(go, CHECKOUT_FLIGHT_SECONDS * 1000 + 100);
};

/** @param {'snow'|'stars'|'gift'|'bell'|'santa'} type @param {{x:number,y:number}} point viewport pixels */
export const playXmas = async (type, point) => {
  if (type === 'santa') { await flySanta(); return; }
  try { await loadXmas({ now: true }); } catch { return; }
  const el = document.createElement('xmas-magic');
  el.setAttribute('type', type);
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `position:fixed;left:${point.x - 1}px;top:${point.y - 1}px;width:2px;height:2px;opacity:0;pointer-events:none;--xmas-magic-size:2px`;
  document.body.appendChild(el);
  try { el.play(); } finally { setTimeout(() => el.remove(), 60); }
};

// where an effect starts: the clicked element's centre, else the upper middle of the screen
const pointOf = (from) => {
  const el = from?.currentTarget || from?.target;
  if (el?.getBoundingClientRect) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight * 0.3 };
};

/**
 * `celebrate(['gift', 'bell'], clickEvent)` — plays those effects, a beat apart,
 * from the clicked button. A no-op unless a Christmas campaign is live here with
 * the Gift decorations switch on, so it is safe to call from any claim button;
 * checkout and payment pages are excluded by the campaign hook itself.
 */
export function useChristmasEffects() {
  const { can, themeKey } = useSiteCampaign();
  const on = themeKey === 'christmas' && can('gifts');
  const celebrate = useCallback((types, from) => {
    if (!on) return;
    const point = pointOf(from); // read now: React reuses the event object
    types.forEach((type, i) => setTimeout(() => playXmas(type, point), i * 200));
  }, [on]);
  return { celebrate, enabled: on };
}
