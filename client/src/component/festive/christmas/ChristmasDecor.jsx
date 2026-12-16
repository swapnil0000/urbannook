import { useEffect, useId } from 'react';
import { useSiteCampaign } from '../../../hooks/useSiteCampaign';
import './christmas.css';

/**
 * Christmas decorations for the festive layer.
 *
 * Four pieces, one per admin switch — snow, garlands, holly, gifts. Each one
 * is an absolutely positioned, pointer-events:none overlay that adds no layout
 * height, so switching any of them on or off never moves the page. Nothing
 * here is rendered unless useSiteCampaign().can(<that switch>) says yes, which
 * already covers: campaign live by the server's clock, this page type enabled,
 * phone switches, and checkout/payment always excluded.
 *
 * Christmas colours (pine, warm bulb, berry, ribbon gold) are local constants
 * and local CSS — the site's own brand tokens are never touched.
 */

/* Saturated Christmas colours — fir green, pillar-box red, warm bulb gold.
 * They are deliberately vivid: a festive layer that reads as "muted brand
 * green" looks faded next to the product photography. Still local constants
 * and local CSS; no brand token or :root variable is touched. */
const PINE_DARK = '#0b3b20';
const PINE = '#15803c';
const PINE_LIGHT = '#2fb257';
const PINE_TIP = '#5fd47a';
const BERRY = '#e01226';
const BERRY_HI = '#ff4a3d';
const BERRY_DARK = '#9c0a18';
const BULB = '#fff3c4';
const BULB_GLOW = '#ffb020';
const GOLD = '#f5c542';
const GOLD_HI = '#ffeaa0';
const CREAM = '#fdf6ea';
const SNOW = '#ffffff';

/* ---------------------------------------------------------------- *
 * The hanging string: stars and a moon on threads under the header.
 *
 * There is deliberately NO pine swag. A sagging rope of green needles
 * with ties along it reads as a toran, which is the wrong festival —
 * and on a dark page it just looked like a strip of grass. What says
 * Christmas here is what hangs: gold stars, a crescent moon, glass
 * baubles and brass bells on fine threads, each swaying on its own
 * rhythm and glowing against the dark header.
 * ---------------------------------------------------------------- */
const STAR_PATH =
  'M12 1.2 14.95 8.9 23.2 9.3 16.8 14.6 18.9 22.6 12 18 5.1 22.6 7.2 14.6 0.8 9.3 9.05 8.9Z';

/** One gold (or icy) star on a thread, glowing and twinkling. */
export const HangingStar = ({ className = '', size = 20, length = 14, delay = 0, tone = 'gold' }) => {
  const uid = useId().replace(/[:]/g, '');
  const warm = tone !== 'cream';
  return (
    <span className={`xm-hang block ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <span className="mx-auto block w-px" style={{ height: length, background: 'rgba(255,255,255,0.3)' }} />
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        className={`xm-twinkle-star mx-auto block ${warm ? '' : 'xm-cool'}`}
        style={{ animationDelay: `${delay}s` }}
        fill="none"
      >
        <defs>
          <radialGradient id={`xmst${uid}`} cx="38%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#fffdf2" />
            <stop offset="45%" stopColor={warm ? GOLD_HI : SNOW} />
            <stop offset="100%" stopColor={warm ? GOLD : '#c6dcee'} />
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="11.5" fill={warm ? BULB_GLOW : '#cfe4f5'} opacity="0.22" />
        <path
          d={STAR_PATH}
          fill={`url(#xmst${uid})`}
          stroke={warm ? GOLD : '#b9cfe2'}
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

/** A crescent moon on a thread — the piece the whole string hangs around. */
export const HangingMoon = ({ className = '', size = 30, length = 12, delay = 0 }) => {
  const uid = useId().replace(/[:]/g, '');
  return (
    <span className={`xm-hang block ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <span className="mx-auto block w-px" style={{ height: length, background: 'rgba(255,255,255,0.3)' }} />
      <svg
        viewBox="0 0 28 28"
        width={size}
        height={size}
        className="xm-twinkle-star mx-auto block"
        style={{ animationDelay: `${delay}s`, animationDuration: '5.2s' }}
        fill="none"
      >
        <defs>
          <radialGradient id={`xmmn${uid}`} cx="32%" cy="26%" r="76%">
            <stop offset="0%" stopColor="#fffdf2" />
            <stop offset="48%" stopColor={GOLD_HI} />
            <stop offset="100%" stopColor={GOLD} />
          </radialGradient>
        </defs>
        <circle cx="14" cy="14" r="13.5" fill={BULB_GLOW} opacity="0.2" />
        <path
          d="M18 2A12 12 0 1 0 18 26A10.6 12 0 1 1 18 2Z"
          fill={`url(#xmmn${uid})`}
          stroke={GOLD}
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};

/* Fairy-light bulbs: the small pieces that fill the gaps between the stars.
 * Christmas string lights, so green and red glass alternating — never the
 * warm-amber-only row that reads as a Diwali light string. */
const LIGHT_TONES = {
  green: { glass: PINE_LIGHT, deep: PINE, glow: 'rgba(79, 214, 128, 0.9)' },
  red: { glass: BERRY_HI, deep: BERRY, glow: 'rgba(255, 92, 74, 0.9)' },
};

/** One bulb on a short thread: brass cap, coloured glass, its own blink. */
export const HangingLight = ({ className = '', size = 13, length = 6, delay = 0, tone = 'green' }) => {
  const uid = useId().replace(/[:]/g, '');
  const t = LIGHT_TONES[tone] || LIGHT_TONES.green;
  return (
    <span className={`xm-hang block ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <span className="mx-auto block w-px" style={{ height: length, background: 'rgba(255,255,255,0.3)' }} />
      <svg
        viewBox="0 0 12 18"
        width={size}
        height={Math.round(size * 1.5)}
        className="xm-bulb mx-auto block"
        style={{ animationDelay: `${delay}s`, '--xm-bulb-glow': t.glow }}
        fill="none"
      >
        <defs>
          <radialGradient id={`xmbl${uid}`} cx="34%" cy="28%" r="78%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
            <stop offset="42%" stopColor={t.glass} />
            <stop offset="100%" stopColor={t.deep} />
          </radialGradient>
        </defs>
        {/* brass cap */}
        <rect x="4.1" y="0.4" width="3.8" height="3.4" rx="0.8" fill="#c9a24a" />
        <rect x="4.1" y="2" width="3.8" height="0.7" fill="#9d7d33" />
        {/* glass */}
        <path
          d="M6 3.5c2.9 0 4.4 2.5 4.4 5.7 0 3.6-2 6.4-4.4 6.4S1.6 12.8 1.6 9.2C1.6 6 3.1 3.5 6 3.5Z"
          fill={`url(#xmbl${uid})`}
        />
        <ellipse cx="4.5" cy="7.4" rx="0.85" ry="1.5" fill="#ffffff" opacity="0.45" />
      </svg>
    </span>
  );
};

/* The bulbs sit between the bigger pieces, strictly alternating green and red.
 * They all show at every width — they are small enough that twelve of them read
 * as a light string even on a 375px header, and dropping every other one on a
 * phone would have left it with a row of green bulbs only. */
const STRING_LIGHTS = [
  { l: 8.5, tone: 'green', d: -0.1 },
  { l: 16, tone: 'red', d: -1.2 },
  { l: 23.5, tone: 'green', d: -0.6 },
  { l: 31, tone: 'red', d: -1.7 },
  { l: 38.5, tone: 'green', d: -0.3 },
  { l: 46, tone: 'red', d: -2.1 },
  { l: 54, tone: 'green', d: -0.9 },
  { l: 61.5, tone: 'red', d: -1.5 },
  { l: 69, tone: 'green', d: -0.4 },
  { l: 76.5, tone: 'red', d: -2.3 },
  { l: 84, tone: 'green', d: -1 },
  { l: 91.5, tone: 'red', d: -0.7 },
];

/* What hangs where, left to right across the string.
 * `at` is how early it appears: 'all' is on every screen, 'sm' from 640px,
 * 'lg' from 1024px — so a phone gets a few stars and the moon with short
 * threads, and the denser pieces only come in where there is width for them. */
const STRING_ITEMS = [
  { l: 5, k: 'star', s: 17, tone: 'gold', len: 9, d: -0.4, at: 'sm' },
  { l: 12, k: 'star', s: 12, tone: 'cream', len: 20, d: -1.9, at: 'lg' },
  { l: 20, k: 'star', s: 20, tone: 'gold', len: 11, d: -2.4, at: 'all' },
  { l: 27, k: 'bauble', s: 17, tone: 'berry', len: 15, d: -0.9, at: 'sm' },
  { l: 35, k: 'bell', s: 19, tone: 'gold', len: 12, d: -1.2, at: 'lg' },
  { l: 42, k: 'star', s: 14, tone: 'cream', len: 22, d: -0.2, at: 'sm' },
  { l: 50, k: 'moon', s: 28, len: 10, d: -1.6, at: 'all' },
  { l: 58, k: 'star', s: 14, tone: 'gold', len: 22, d: -2.8, at: 'sm' },
  { l: 65, k: 'bell', s: 19, tone: 'silver', len: 12, d: -0.7, at: 'lg' },
  { l: 73, k: 'bauble', s: 17, tone: 'gold', len: 15, d: -2.2, at: 'sm' },
  { l: 80, k: 'star', s: 20, tone: 'gold', len: 11, d: -1.4, at: 'all' },
  { l: 88, k: 'star', s: 12, tone: 'cream', len: 20, d: -0.5, at: 'lg' },
  { l: 95, k: 'star', s: 17, tone: 'gold', len: 9, d: -1.1, at: 'sm' },
];

const VIS = { all: '', sm: 'hidden sm:block', lg: 'hidden lg:block' };

const stringPiece = (it) => {
  if (it.k === 'moon') return <HangingMoon size={it.s} length={it.len} delay={it.d} />;
  if (it.k === 'bauble') return <Bauble size={it.s} tone={it.tone} length={it.len} delay={it.d} />;
  if (it.k === 'bell') return <Bell size={it.s} tone={it.tone} length={it.len} delay={it.d} />;
  return <HangingStar size={it.s} tone={it.tone} length={it.len} delay={it.d} />;
};

/**
 * The full-width string. Fills its parent, which is always a fixed-height,
 * overflow-hidden, zero-layout overlay — so turning it on or off moves nothing.
 * `compact` is the version for a section header: the moon and two stars only.
 */
export const StarString = ({ className = '', compact = false }) => {
  const items = compact ? STRING_ITEMS.filter((it) => it.at === 'all') : STRING_ITEMS;
  const lights = STRING_LIGHTS;
  return (
    <div className={`xm-garland absolute inset-x-0 top-0 ${className}`} aria-hidden="true">
      {/* the cord everything hangs from */}
      <span className="xm-cord absolute inset-x-0 top-[4px] block h-px" />
      {/* bulbs first, so a star always wins the overlap */}
      {lights.map((it) => (
        <span
          key={`light-${it.l}`}
          className="absolute top-[4px] -translate-x-1/2"
          style={{ left: `${it.l}%` }}
        >
          <HangingLight tone={it.tone} delay={it.d} size={compact ? 10 : 13} length={compact ? 4 : 6} />
        </span>
      ))}
      {items.map((it) => (
        <span
          key={`${it.k}-${it.l}`}
          className={`absolute top-[4px] -translate-x-1/2 ${VIS[it.at]}`}
          style={{ left: `${it.l}%` }}
        >
          {stringPiece(compact ? { ...it, s: Math.round(it.s * 0.8), len: Math.min(it.len, 8) } : it)}
        </span>
      ))}
    </div>
  );
};

/* ---------------------------------------------------------------- *
 * Holly: two serrated leaves and three berries.
 * ---------------------------------------------------------------- */
const LEAF =
  'M1 8L5 3.4L8 6L12 1.4L15 5L19 1.4L22 5.4L26 2L29 6.4L36 8L29 9.6L26 14L22 10.6L19 14.6L15 11L12 14.6L8 10L5 12.6Z';

/** One holly leaf: spiked edges, a mid vein and a soft highlight. */
const Leaf = ({ fill, transform }) => (
  <g transform={transform}>
    <path d={LEAF} fill={fill} stroke={PINE_DARK} strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M3.5 8H32" stroke={PINE_DARK} strokeWidth="0.8" strokeOpacity="0.55" strokeLinecap="round" />
    <path d="M7 6.6C13 5.2 21 4.8 27 5.8" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.1" strokeLinecap="round" />
  </g>
);

/**
 * A holly sprig: two spiked leaves and a berry cluster. Drawn large enough in
 * its own viewBox that it still reads at 30px.
 */
export const HollySprig = ({ className = '', size = 34, flip = false }) => (
  <svg
    viewBox="0 0 48 34"
    width={size}
    height={(size * 34) / 48}
    className={className}
    style={flip ? { transform: 'scaleX(-1)' } : undefined}
    fill="none"
    aria-hidden="true"
  >
    <Leaf fill={PINE} transform="translate(8 4) rotate(-14 0 8)" />
    <Leaf fill={PINE_LIGHT} transform="translate(9 15) rotate(13 0 8)" />
    <circle cx="7.6" cy="13.2" r="3.4" fill={BERRY} stroke={PINE_DARK} strokeWidth="0.5" />
    <circle cx="13.4" cy="11.4" r="2.9" fill={BERRY_HI} stroke={PINE_DARK} strokeWidth="0.5" />
    <circle cx="12" cy="17.4" r="2.7" fill={BERRY} stroke={PINE_DARK} strokeWidth="0.5" />
    <circle cx="6.6" cy="12.1" r="0.9" fill={CREAM} opacity="0.7" />
    <circle cx="12.6" cy="10.4" r="0.8" fill={CREAM} opacity="0.6" />
  </svg>
);

/* ---------------------------------------------------------------- *
 * Gift box: wrapped parcel with a ribbon and a small bow.
 * ---------------------------------------------------------------- */
const GIFT_TONES = {
  berry: { box: '#e8192c', lid: '#b50f1f', ribbon: GOLD },
  pine: { box: '#17803c', lid: '#0f5529', ribbon: GOLD },
  cream: { box: CREAM, lid: '#e6d7bd', ribbon: BERRY },
};

export const GiftBox = ({ className = '', size = 46, tone = 'berry', style }) => {
  const c = GIFT_TONES[tone] || GIFT_TONES.berry;
  return (
    <svg viewBox="0 0 44 42" width={size} height={(size * 42) / 44} className={className} style={style} fill="none" aria-hidden="true">
      {/* body */}
      <rect x="5" y="14" width="34" height="26" rx="2" fill={c.box} stroke={PINE_DARK} strokeWidth="0.9" />
      {/* lid */}
      <rect x="2.5" y="9" width="39" height="7.5" rx="2" fill={c.lid} stroke={PINE_DARK} strokeWidth="0.9" />
      {/* ribbon */}
      <rect x="19" y="14" width="6" height="26" fill={c.ribbon} opacity="0.95" />
      <rect x="2.5" y="9" width="39" height="7.5" rx="2" fill="none" />
      <rect x="19" y="9" width="6" height="7.5" fill={c.ribbon} opacity="0.95" />
      {/* bow */}
      <path d="M22 9C18.5 3.5 13 2.5 12.5 6.2 12.1 9.1 17.6 9.6 22 9Z" fill={c.ribbon} stroke={PINE_DARK} strokeWidth="0.7" />
      <path d="M22 9C25.5 3.5 31 2.5 31.5 6.2 31.9 9.1 26.4 9.6 22 9Z" fill={c.ribbon} stroke={PINE_DARK} strokeWidth="0.7" />
      <circle cx="22" cy="8.4" r="2" fill={c.ribbon} stroke={PINE_DARK} strokeWidth="0.7" />
      {/* a soft highlight so it does not read flat */}
      <path d="M7 16.5h10v22H7z" fill="#fff" opacity="0.07" />
    </svg>
  );
};

/* ---------------------------------------------------------------- *
 * A glass bauble hanging from a short thread, swaying gently.
 * The sphere is a radial gradient with a specular highlight and a
 * bounce light, so it reads as blown glass rather than a flat disc.
 * ---------------------------------------------------------------- */
const BAUBLE_TONES = {
  berry: { base: BERRY_HI, dark: BERRY_DARK },
  gold: { base: GOLD_HI, dark: '#c08a16' },
  pine: { base: PINE_LIGHT, dark: PINE_DARK },
  cream: { base: SNOW, dark: '#c4d6e6' },
};

export const Bauble = ({ className = '', size = 16, tone = 'berry', length = 14, delay = 0 }) => {
  const uid = useId().replace(/[:]/g, '');
  const c = BAUBLE_TONES[tone] || BAUBLE_TONES.berry;
  return (
    <span className={`xm-hang block ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <span className="mx-auto block w-px" style={{ height: length, background: 'rgba(255,255,255,0.35)' }} />
      <svg viewBox="0 0 20 26" width={size} height={(size * 26) / 20} className="mx-auto block" fill="none">
        <defs>
          <radialGradient id={`xmb${uid}`} cx="34%" cy="27%" r="76%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="26%" stopColor={c.base} />
            <stop offset="100%" stopColor={c.dark} />
          </radialGradient>
        </defs>
        {/* cap loop + collar */}
        <circle cx="10" cy="3.4" r="2" stroke={GOLD} strokeWidth="1" />
        <rect x="8.2" y="4.6" width="3.6" height="2.8" rx="0.8" fill={GOLD} stroke={PINE_DARK} strokeWidth="0.5" />
        {/* glass sphere */}
        <circle cx="10" cy="15.4" r="8.2" fill={`url(#xmb${uid})`} stroke={PINE_DARK} strokeWidth="0.55" />
        {/* specular highlight + a dim bounce light on the far side */}
        <ellipse cx="7" cy="11.7" rx="2.4" ry="1.5" fill="#fff" opacity="0.62" transform="rotate(-34 7 11.7)" />
        <circle cx="13" cy="19.4" r="1.2" fill="#fff" opacity="0.2" />
        <path d="M2.2 16.6c3.4 1.3 12.2 1.3 15.6 0" stroke={GOLD} strokeWidth="0.9" strokeOpacity="0.8" fill="none" />
      </svg>
    </span>
  );
};

/* ---------------------------------------------------------------- *
 * A brass sleigh bell on a ribbon tie, rocking on its own rhythm.
 * ---------------------------------------------------------------- */
export const Bell = ({ className = '', size = 20, length = 12, delay = 0, tone = 'gold' }) => {
  const uid = useId().replace(/[:]/g, '');
  const base = tone === 'silver' ? '#e9e4d8' : GOLD;
  const dark = tone === 'silver' ? '#948e84' : '#a9873c';
  return (
    <span className={`xm-ring block ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <span className="mx-auto block w-px" style={{ height: length, background: 'rgba(255,255,255,0.35)' }} />
      <svg viewBox="0 0 24 28" width={size} height={(size * 28) / 24} className="mx-auto block" fill="none">
        <defs>
          <linearGradient id={`xml${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={dark} />
            <stop offset="34%" stopColor={base} />
            <stop offset="58%" stopColor="#fff6dd" />
            <stop offset="100%" stopColor={dark} />
          </linearGradient>
        </defs>
        {/* hanging loop */}
        <circle cx="12" cy="3.2" r="1.7" stroke={GOLD} strokeWidth="1" />
        {/* body: dome and flared skirt */}
        <path
          d="M12 6c-3.7 0-6.1 3-6.3 6.8-.1 2.4-.7 4.2-1.7 5.4-.5.6-.1 1.5.7 1.5h14.6c.8 0 1.2-.9.7-1.5-1-1.2-1.6-3-1.7-5.4C18.1 9 15.7 6 12 6Z"
          fill={`url(#xml${uid})`}
          stroke={PINE_DARK}
          strokeWidth="0.65"
          strokeLinejoin="round"
        />
        <path d="M7.6 13c.3-2.6 1.6-4.5 3.6-5.3" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
        {/* rim and clapper */}
        <rect x="4.2" y="19.2" width="15.6" height="2.3" rx="1.15" fill={base} stroke={PINE_DARK} strokeWidth="0.55" />
        <circle cx="12" cy="24.1" r="2.1" fill={base} stroke={PINE_DARK} strokeWidth="0.55" />
        <ellipse cx="11.2" cy="23.4" rx="0.7" ry="0.5" fill="#fff" opacity="0.5" />
        {/* ribbon tie at the top */}
        <path d="M12 5.4c-2-1.7-4.2-1.9-4.4-.3-.2 1.4 2.4 2 4.4.3Z" fill={BERRY} stroke={PINE_DARK} strokeWidth="0.5" />
        <path d="M12 5.4c2-1.7 4.2-1.9 4.4-.3.2 1.4-2.4 2-4.4.3Z" fill={BERRY_HI} stroke={PINE_DARK} strokeWidth="0.5" />
        <circle cx="12" cy="5.1" r="1.1" fill={BERRY} stroke={PINE_DARK} strokeWidth="0.45" />
      </svg>
    </span>
  );
};

/* ---------------------------------------------------------------- *
 * Premium wrapped parcel — the piece the corner stack is built from.
 * Bigger and more finished than the small GiftBox above: gradient
 * paper, a gold ribbon with its own highlight, a tied bow with tails
 * and a contact shadow, so a pile of them reads as a gift display
 * rather than flat clip-art.
 * ---------------------------------------------------------------- */
const GIFT_SKINS = {
  berry: { a: '#e8192c', b: '#9c0a18', lidA: '#ff3a37', lidB: '#b50f1f', ribbon: GOLD, ribbonHi: GOLD_HI },
  pine: { a: '#17803c', b: '#0b3b20', lidA: '#23a04d', lidB: '#0f5529', ribbon: GOLD, ribbonHi: GOLD_HI },
  cream: { a: '#fdf6ea', b: '#d9c9ad', lidA: '#ffffff', lidB: '#e6d7bd', ribbon: BERRY, ribbonHi: BERRY_HI },
  gold: { a: '#ffd44f', b: '#c08a16', lidA: '#ffe492', lidB: '#d09a1c', ribbon: BERRY, ribbonHi: BERRY_HI },
};

export const PremiumGift = ({ width = 120, tone = 'berry', dots = false, tilt = 0, className = '', style }) => {
  const uid = useId().replace(/[:]/g, '');
  const c = GIFT_SKINS[tone] || GIFT_SKINS.berry;
  return (
    <svg
      viewBox="0 0 100 96"
      width={width}
      height={(width * 96) / 100}
      className={className}
      style={tilt ? { ...style, transform: `rotate(${tilt}deg)` } : style}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`xmg${uid}`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor={c.b} />
          <stop offset="42%" stopColor={c.a} />
          <stop offset="100%" stopColor={c.b} />
        </linearGradient>
        <linearGradient id={`xmgl${uid}`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor={c.lidB} />
          <stop offset="46%" stopColor={c.lidA} />
          <stop offset="100%" stopColor={c.lidB} />
        </linearGradient>
      </defs>
      {/* contact shadow on the floor */}
      <ellipse cx="50" cy="92" rx="43" ry="4" fill="#000" opacity="0.22" />
      {/* box */}
      <rect x="11" y="30" width="78" height="61" rx="2.5" fill={`url(#xmg${uid})`} stroke={PINE_DARK} strokeWidth="0.9" />
      {dots && (
        <g opacity="0.22">
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((k) => (
              <circle key={`${r}-${k}`} cx={18 + k * 21} cy={40 + r * 18} r="2.1" fill={CREAM} />
            )),
          )}
        </g>
      )}
      {/* lid */}
      <rect x="6" y="18" width="88" height="14" rx="2.5" fill={`url(#xmgl${uid})`} stroke={PINE_DARK} strokeWidth="0.9" />
      {/* ribbon down the box and across the lid */}
      <rect x="42" y="30" width="16" height="61" fill={c.ribbon} />
      <rect x="42" y="30" width="4.5" height="61" fill={c.ribbonHi} opacity="0.55" />
      <rect x="42" y="18" width="16" height="14" fill={c.ribbon} />
      <rect x="42" y="18" width="4.5" height="14" fill={c.ribbonHi} opacity="0.55" />
      {/* bow: two loops, two tails, a knot */}
      <path d="M50 18C38 4 20 4.5 20.5 11.5 21 17.5 38 19.5 50 18Z" fill={c.ribbon} stroke={PINE_DARK} strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M50 18C62 4 80 4.5 79.5 11.5 79 17.5 62 19.5 50 18Z" fill={c.ribbon} stroke={PINE_DARK} strokeWidth="0.8" strokeLinejoin="round" />
      <path d="M26 9.5C31 8 39 9.5 44 13.5" stroke={c.ribbonHi} strokeWidth="1.6" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M74 9.5C69 8 61 9.5 56 13.5" stroke={c.ribbonHi} strokeWidth="1.6" strokeOpacity="0.6" strokeLinecap="round" />
      <path d="M46 18.5 39 28M54 18.5 61 28" stroke={c.ribbon} strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="50" cy="17" rx="6.4" ry="4.8" fill={c.ribbon} stroke={PINE_DARK} strokeWidth="0.8" />
      <ellipse cx="48" cy="15.6" rx="2.4" ry="1.5" fill={c.ribbonHi} opacity="0.65" />
      {/* paper sheen */}
      <path d="M15 33h15v55H15z" fill="#fff" opacity="0.07" />
      <path d="M70 33h8v55h-8z" fill="#000" opacity="0.08" />
    </svg>
  );
};

/* ---------------------------------------------------------------- *
 * The tree: four snow-tipped tiers, a lit star, warm bulbs that
 * twinkle in two groups and glass baubles. Drawn as one SVG so it
 * scales to any corner size and costs no network request.
 * ---------------------------------------------------------------- */
// bottom edge of a tier: a shallow double scallop, so branches read as
// branches rather than as a plain triangle
const tierPath = (apexY, bottomY, left, right) =>
  `M60 ${apexY} L${right} ${bottomY} Q${(right + 60) / 2} ${bottomY - 9} 60 ${bottomY - 3} Q${(left + 60) / 2} ${bottomY - 9} ${left} ${bottomY} Z`;
const tierEdge = (bottomY, left, right) =>
  `M${left} ${bottomY} Q${(left + 60) / 2} ${bottomY - 9} 60 ${bottomY - 3} Q${(right + 60) / 2} ${bottomY - 9} ${right} ${bottomY}`;

const TIERS = [
  { apexY: 12, bottomY: 58, left: 38, right: 82 },
  { apexY: 40, bottomY: 98, left: 28, right: 92 },
  { apexY: 76, bottomY: 140, left: 19, right: 101 },
  { apexY: 112, bottomY: 184, left: 10, right: 110 },
];

const TREE_BULBS_A = [
  [46, 54], [74, 54], [36, 94], [70, 92], [26, 136], [60, 133], [95, 136], [18, 180], [52, 177], [88, 178],
];
const TREE_BULBS_B = [
  [60, 52], [50, 92], [86, 94], [42, 134], [78, 134], [34, 178], [70, 177], [104, 180],
];
const TREE_BAUBLES = [
  [50, 70, 4.4, 'berry'], [72, 76, 4, 'gold'], [36, 110, 4.6, 'berry'], [80, 112, 4.2, 'berry'],
  [60, 120, 3.8, 'gold'], [28, 152, 4.8, 'berry'], [92, 150, 4.4, 'gold'], [62, 158, 4.6, 'berry'],
];

export const ChristmasTree = ({ className = '' }) => {
  const uid = useId().replace(/[:]/g, '');
  return (
    <svg viewBox="0 0 120 202" className={`xm-tree ${className}`} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`xmt${uid}`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor={PINE_DARK} />
          <stop offset="38%" stopColor={PINE} />
          <stop offset="68%" stopColor={PINE_LIGHT} />
          <stop offset="100%" stopColor={PINE_DARK} />
        </linearGradient>
        <radialGradient id={`xms${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="55%" stopColor={GOLD_HI} />
          <stop offset="100%" stopColor={GOLD} />
        </radialGradient>
      </defs>

      {/* snow the tree stands in */}
      <ellipse cx="60" cy="195" rx="50" ry="7.5" fill={SNOW} opacity="0.92" />
      {/* trunk */}
      <rect x="53" y="180" width="14" height="15" rx="2" fill="#6b3f1f" />

      {/* tiers, back to front */}
      {TIERS.map((t, i) => (
        <g key={i}>
          <path d={tierPath(t.apexY, t.bottomY, t.left, t.right)} fill={`url(#xmt${uid})`} />
          {/* bright needles catching the light down the right side */}
          <path
            d={`M60 ${t.apexY} L${t.right} ${t.bottomY}`}
            stroke={PINE_TIP}
            strokeWidth="1.6"
            strokeOpacity="0.55"
            strokeLinecap="round"
          />
          {/* snow sitting on the branch edge */}
          <path d={tierEdge(t.bottomY, t.left, t.right)} stroke={SNOW} strokeWidth="3.4" strokeLinecap="round" opacity="0.95" />
        </g>
      ))}

      {/* gold tinsel */}
      <path d="M34 86Q60 100 88 88" stroke={GOLD} strokeWidth="2" strokeOpacity="0.85" strokeDasharray="5 4" strokeLinecap="round" />
      <path d="M24 128Q60 144 98 130" stroke={GOLD} strokeWidth="2.2" strokeOpacity="0.85" strokeDasharray="5 4" strokeLinecap="round" />
      <path d="M16 172Q60 188 106 174" stroke={GOLD} strokeWidth="2.4" strokeOpacity="0.85" strokeDasharray="5 4" strokeLinecap="round" />

      {/* baubles */}
      {TREE_BAUBLES.map(([x, y, r, tone], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={tone === 'gold' ? GOLD : BERRY} stroke={PINE_DARK} strokeWidth="0.5" />
          <circle cx={x - r * 0.34} cy={y - r * 0.36} r={r * 0.3} fill="#fff" opacity="0.75" />
        </g>
      ))}

      {/* warm bulbs, twinkling in two groups */}
      <g className="xm-tree-lights">
        {TREE_BULBS_A.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="6" fill={BULB_GLOW} opacity="0.4" />
            <circle cx={x} cy={y} r="2.4" fill={BULB} />
          </g>
        ))}
      </g>
      <g className="xm-tree-lights xm-l-b">
        {TREE_BULBS_B.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="6" fill={BULB_GLOW} opacity="0.4" />
            <circle cx={x} cy={y} r="2.4" fill={BULB} />
          </g>
        ))}
      </g>

      {/* star */}
      <g className="xm-star">
        <circle cx="60" cy="12" r="15" fill={BULB_GLOW} opacity="0.3" />
        <path
          d="M60 0 63.4 8.6 72.4 8.8 65.3 14.3 67.8 23 60 17.9 52.2 23 54.7 14.3 47.6 8.8 56.6 8.6Z"
          fill={`url(#xms${uid})`}
          stroke={GOLD}
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
        <path d="M60 23v7M48 12h-8M72 12h8" stroke={GOLD_HI} strokeWidth="1.4" strokeOpacity="0.7" strokeLinecap="round" />
      </g>
    </svg>
  );
};

/* ---------------------------------------------------------------- *
 * The corner gift display: a pile of parcels in the bottom-right,
 * rising about a third of the viewport and a quarter of its width.
 * Fixed, click-through, aria-hidden and clipped at the bottom, so the
 * front row is only half seen — the way a stack under a tree reads.
 * It sits BELOW the page's own floating controls (help bubble, sticky
 * buy bar) so it never hides anything the shopper needs.
 * ---------------------------------------------------------------- */
export const GiftStack = () => (
  <div className="xm-stack" aria-hidden="true">
    <span className="xm-stack-glow" />
    {/* the tree, standing behind the pile */}
    <ChristmasTree className="absolute right-[6%] bottom-[11%] w-[56%] h-auto" />
    {/* back row, slightly dimmer so the pile has depth */}
    <PremiumGift className="absolute right-[52%] bottom-[11%] w-[28%] h-auto opacity-90" tone="gold" tilt={6} dots />
    {/* a bauble and a bell resting on the pile */}
    <Bauble className="absolute right-[34%] bottom-[17%]" size={26} tone="berry" length={0} delay={-2.2} />
    <Bell className="absolute right-[72%] bottom-[14%]" size={26} length={0} delay={-1.1} />
    {/* front row, clipped by the container's bottom edge */}
    <PremiumGift className="absolute right-[2%] -bottom-[5%] w-[46%] h-auto" tone="berry" />
    <PremiumGift className="absolute right-[38%] -bottom-[2%] w-[36%] h-auto" tone="cream" tilt={-4} />
    <PremiumGift className="absolute right-[68%] -bottom-[6%] w-[30%] h-auto opacity-95" tone="pine" tilt={5} />
  </div>
);

/* ---------------------------------------------------------------- *
 * Falling snow.
 * ---------------------------------------------------------------- */
// Deterministic "random" so the field is identical on every render and on the
// server — no hydration mismatch, no reshuffle when React re-renders.
const rnd = (i, k) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const makeFlakes = (n) =>
  Array.from({ length: n }, (_, i) => {
    const size = 2 + rnd(i, 1) * 3.2;
    return {
      left: ((i + rnd(i, 2) * 0.9) / n) * 100,
      size,
      fall: 11 + rnd(i, 3) * 11, // s
      drift: 3.5 + rnd(i, 4) * 3.5, // s
      delay: -rnd(i, 5) * 22, // already mid-flight on mount
      opacity: 0.3 + rnd(i, 6) * 0.42,
      soft: size > 4,
    };
  });

const FLAKES_DESKTOP = makeFlakes(26);
const FLAKES_PHONE = makeFlakes(12);

/**
 * Small, translucent flakes drifting down the whole viewport. Pure CSS
 * transform animation (no JS loop, no canvas, no resize listener), click- and
 * scroll-through, hidden under prefers-reduced-motion.
 */
export const SnowFall = () => (
  <>
    <div className="xm-snow hidden sm:block" aria-hidden="true">
      {FLAKES_DESKTOP.map((f, i) => (
        <span
          key={i}
          className="xm-flake"
          style={{ left: `${f.left}%`, animationDuration: `${f.fall}s`, animationDelay: `${f.delay}s` }}
        >
          <i
            className={f.soft ? 'xm-soft' : undefined}
            style={{ width: f.size, height: f.size, opacity: f.opacity, animationDuration: `${f.drift}s` }}
          />
        </span>
      ))}
    </div>
    <div className="xm-snow sm:hidden" aria-hidden="true">
      {FLAKES_PHONE.map((f, i) => (
        <span
          key={i}
          className="xm-flake"
          style={{ left: `${f.left}%`, animationDuration: `${f.fall + 4}s`, animationDelay: `${f.delay}s` }}
        >
          <i
            className={f.soft ? 'xm-soft' : undefined}
            style={{ width: Math.min(f.size, 3.6), height: Math.min(f.size, 3.6), opacity: f.opacity * 0.85, animationDuration: `${f.drift}s` }}
          />
        </span>
      ))}
    </div>
  </>
);

/* ---------------------------------------------------------------- *
 * The page-wide Christmas layer: snow + the swag under the header.
 * Mounted once by FestiveEffects, directly under <NewHeader/>.
 * ---------------------------------------------------------------- */
export const ChristmasPageDecor = () => {
  const { can, themeKey } = useSiteCampaign();
  // `headerAccent` and `sectionAccents` are SHARED switches — Diwali has them
  // too — so both have to be checked against the theme as well, or a Diwali
  // campaign would pull Christmas pieces onto the page.
  const isChristmas = themeKey === 'christmas';
  const snow = can('snow', { heavy: true }); // continuous motion → off on phones unless the admin allows it
  const garland = can('baubles');
  const accent = isChristmas && can('headerAccent');
  const gifts = can('gifts');
  const trim = isChristmas && can('sectionAccents');

  /* The card trim (berry-red resting edge, green/red candy ribbon chasing the
     border on hover) is CSS only — see `.xm-trim` in christmas.css. It is put
     on <html> from here rather than on every card component, so no card's
     markup changes and the server-rendered HTML is byte-for-byte what it was:
     the class only ever appears after hydration, and it comes straight back
     off when the campaign ends, this page type is excluded or the admin turns
     the Section accents switch off. */
  useEffect(() => {
    if (!trim || typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    root.classList.add('xm-trim');
    return () => root.classList.remove('xm-trim');
  }, [trim]);

  if (!snow && !garland && !accent && !gifts) return null;

  return (
    <>
      {snow && <SnowFall />}
      {gifts && <GiftStack />}
      {(garland || accent) && (
        <div className="relative h-0 z-40 pointer-events-none select-none" aria-hidden="true">
          {/* tall enough for the cord plus the longest thread on it, so
              nothing is clipped; it is a zero-height anchor, so the page
              never moves */}
          <div className="absolute top-0 inset-x-0 overflow-hidden h-[52px] sm:h-[80px]">
            {accent && (
              <div
                className="absolute top-0 inset-x-0 h-px"
                style={{ background: `linear-gradient(90deg, transparent, ${BULB}80, transparent)` }}
              />
            )}
            {garland && <StarString className="h-full" />}
          </div>
        </div>
      )}
    </>
  );
};

/* ---------------------------------------------------------------- *
 * Christmas framing for ONE section — the layer SectionDecor renders
 * for a Christmas campaign. Sits behind the section's content
 * (content is `relative z-10`), so it can never cover text or buttons.
 * ---------------------------------------------------------------- */
export const ChristmasSectionDecor = () => {
  const { can } = useSiteCampaign();
  const garland = can('baubles');
  const holly = can('holly');
  const gifts = can('gifts');

  if (!garland && !holly && !gifts) return null;

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {garland && (
        <div className="absolute top-0 inset-x-0 h-[34px] sm:h-[40px] overflow-hidden">
          <StarString className="h-full" compact />
        </div>
      )}
      {holly && (
        <>
          <HollySprig className="absolute left-[8px] top-[40px] sm:left-[20px] sm:top-[50px] opacity-95" size={42} />
          <HollySprig className="absolute right-[8px] top-[40px] sm:right-[20px] sm:top-[50px] opacity-95" size={42} flip />
        </>
      )}
      {gifts && (
        <>
          <GiftBox className="absolute left-[6px] bottom-[6px] sm:left-[26px] sm:bottom-[14px] opacity-95" size={52} tone="berry" />
          <GiftBox
            className="absolute left-[46px] bottom-0 sm:left-[76px] opacity-90"
            size={34}
            tone="pine"
            style={{ transform: 'rotate(-6deg)' }}
          />
          <GiftBox className="absolute right-[6px] bottom-[6px] sm:right-[26px] sm:bottom-[14px] opacity-95" size={52} tone="cream" />
          <GiftBox
            className="hidden sm:block absolute right-[72px] bottom-0 opacity-90"
            size={32}
            tone="berry"
            style={{ transform: 'rotate(7deg)' }}
          />
        </>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- *
 * The holly seam divider — the Christmas face of the existing
 * festive divider slot on the home page. A zero-height anchor with
 * the artwork centred on the boundary, exactly like the rangoli one,
 * so the page never shifts when the campaign goes on or off.
 * ---------------------------------------------------------------- */
export const HollyDivider = ({ className = '' }) => {
  const { can } = useSiteCampaign();
  if (!can('holly')) return null;
  return (
    <div className={`relative h-0 z-20 pointer-events-none select-none ${className}`} aria-hidden="true">
      <div className="absolute left-0 right-0 top-0 -translate-y-1/2 flex items-center justify-center gap-3 px-6">
        <span
          className="hidden sm:block flex-1 max-w-[260px] h-px"
          style={{ background: `repeating-linear-gradient(90deg, ${PINE_LIGHT} 0 3px, transparent 3px 9px)` }}
        />
        {/* no backing chip: the seam sits on the page's own background, and
            green leaves with red berries read cleanly on it */}
        <span className="shrink-0 flex items-center">
          <HollySprig size={46} />
        </span>
        <span
          className="hidden sm:block flex-1 max-w-[260px] h-px"
          style={{ background: `repeating-linear-gradient(90deg, ${PINE_LIGHT} 0 3px, transparent 3px 9px)` }}
        />
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- *
 * Small corner accents for the campaign-only panels (collection sale
 * banner, PDP deal box). One piece each — enough to read as Christmas
 * without crowding the panel.
 * ---------------------------------------------------------------- */
export const ChristmasPanelAccent = ({ corner = 'right' }) => {
  const { can } = useSiteCampaign();
  const holly = can('holly');
  const gifts = can('gifts');
  if (!holly && !gifts) return null;
  const side = corner === 'left' ? 'left-1' : 'right-1';
  return (
    <span className={`absolute ${side} -top-1 z-0 pointer-events-none select-none opacity-90`} aria-hidden="true">
      {holly ? <HollySprig size={30} flip={corner === 'left'} /> : <GiftBox size={28} tone="berry" />}
    </span>
  );
};

/** Exposed for tests: the number of flakes each breakpoint renders. */
export const FLAKE_COUNTS = { desktop: FLAKES_DESKTOP.length, phone: FLAKES_PHONE.length };

export default ChristmasPageDecor;
