import { useEffect } from 'react';
import { useSiteCampaign } from '../../../hooks/useSiteCampaign';
import './christmas.css';
import { loadXmas, loadGarland } from './xmasEffects';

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
 * The corner tree: the supplied <xmas-tree> web component from
 * /public/christmas. Its script must load as a classic <script src> (it finds
 * its images through document.currentScript), and it is added here rather than
 * in index.html so it only loads while the campaign shows it and the
 * server-rendered HTML stays untouched.
 * ---------------------------------------------------------------- */
/* ---------------------------------------------------------------- *
 * The hanging garland: the supplied <xmas-garland> web component
 * (/public/christmas-garland: garland.js + assets) — stars, a moon, glass
 * balls, bells and glowing bulbs on threads under a pine branch. Loaded as a
 * classic script only while a campaign shows it (never in index.html, so the
 * server-rendered HTML is untouched). `overlay` makes it take no space: it
 * hangs over the top of the page like the string it replaces, so turning it
 * on or off never moves anything.
 * ---------------------------------------------------------------- */
const Garland = ({ right = false }) => {
  useEffect(() => {
    loadGarland().catch(() => console.warn('Christmas garland script did not load'));
  }, []);
  // right: hangs only from the right part of the page (see christmas.css), so text on the left stays clear
  return <xmas-garland overlay="" aria-hidden="true" class={right ? 'xm-garland-right' : undefined} />;
};

const TREE_AWAY_PX = 80; // scrolled further than this: the tree is gone

export const CornerTree = () => {
  useEffect(() => {
    loadXmas().catch(() => console.warn('Christmas tree script did not load'));
    // moves the help button to the left while the tree has the right corner
    const root = document.documentElement;
    root.classList.add('xm-tree-on');
    // the tree only stands at the top of the page: scroll down and it slides
    // off to the right, scroll back up and it returns
    let frame = 0;
    const sync = () => {
      frame = 0;
      root.classList.toggle('xm-tree-away', window.scrollY > TREE_AWAY_PX);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(sync); };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      root.classList.remove('xm-tree-on', 'xm-tree-away');
    };
  }, []);
  return <xmas-tree corner="" aria-hidden="true" />;
};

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
  const { can, themeKey, page } = useSiteCampaign();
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
      {gifts && <CornerTree />}
      {(garland || accent) && (
        <div className="relative h-0 z-40 pointer-events-none select-none" aria-hidden="true">
          {/* tall enough for the cord plus the longest thread on it, so
              nothing is clipped; it is a zero-height anchor, so the page
              never moves */}
          <div className="absolute top-0 inset-x-0">
            {accent && (
              <div
                className="absolute top-0 inset-x-0 h-px"
                style={{ background: `linear-gradient(90deg, transparent, ${BULB}80, transparent)` }}
              />
            )}
            {garland && <Garland right={page !== 'home'} />}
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
  const holly = can('holly');
  const gifts = can('gifts');

  if (!holly && !gifts) return null;

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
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
