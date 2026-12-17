import { createContext, lazy, Suspense, useContext } from 'react';
import { useSiteCampaign } from '../../../hooks/useSiteCampaign';
import './christmasOffers.css';

/**
 * The cart's offer boxes in the Christmas look of the home page box. Only the
 * wrapper and the little red picture cards live here: what the boxes say and
 * what their buttons do stays in PromotionBannerList / GiftClaimList.
 */


// The home box's Santa-train scene. Lazy, so the big artwork file only loads when a cart actually shows one of these boxes;
// the placeholder has the scene's exact proportions (688 x 242), so nothing jumps when it arrives.
const HeroScene = lazy(() => import('./campaign/ChristmasCampaign').then((m) => ({ default: m.HeroScene })));

// Inside a <ChristmasOfferStack> a ChristmasOfferBox is only a section of the one big box (no second scene).
const InStack = createContext(false);

/** `label` is the small line under the scene: what this particular box is about. */
export const ChristmasOfferBox = ({ label, children, className = '' }) => {
  const inStack = useContext(InStack);
  if (inStack) {
    return (
      <div className="xmo-sect">
        {label && <p className="xmo-label">{label}</p>}
        {children}
      </div>
    );
  }
  return (
    <section className={`xmo ${className}`} aria-label="Christmas offers">
      <Suspense fallback={<div className="xmo-scene-ph" aria-hidden="true" />}>
        <HeroScene />
      </Suspense>
      <div className="xmo-body">
        {label && <p className="xmo-label">{label}</p>}
        {children}
      </div>
    </section>
  );
};

/** The cart's one main box: the Santa-train scene once, and every offer (applied or still to finish) as a section inside it. */
export const ChristmasOfferStack = ({ children, className = '' }) => (
  <section className={`xmo ${className}`} aria-label="Christmas offers">
    <Suspense fallback={<div className="xmo-scene-ph" aria-hidden="true" />}>
      <HeroScene />
    </Suspense>
    <div className="xmo-body xmo-stack">
      <InStack.Provider value>{children}</InStack.Provider>
    </div>
  </section>
);

// a wrapped parcel for a gift with no photo (a mystery gift must stay a surprise)
const Parcel = () => (
  <svg className="xmo-parcel" viewBox="0 0 64 56" aria-hidden="true">
    <rect x="9" y="24" width="46" height="29" rx="3" fill="#fdf1e3" />
    <rect x="6" y="17" width="52" height="10" rx="2.5" fill="#fff8ee" />
    <path d="M28.5 17h7v36h-7z" fill="#e7b058" />
    <path d="M32 17c-3-9-15-10-15-3.5 0 4 8 4.5 15 3.5Zm0 0c3-9 15-10 15-3.5 0 4-8 4.5-15 3.5Z" fill="#e7b058" stroke="#b98336" strokeWidth="1" strokeLinejoin="round" />
  </svg>
);

/** A red card holding just the picture (the name is its accessible label). Renders as a radio when `on` is given. `parcel`: draw a gift box when there is no photo. */
export const OfferCard = ({ title, image, on, onClick, as = 'button', parcel = false }) => {
  const radio = on !== undefined;
  const Tag = as;
  return (
    <Tag
      {...(as === 'button' ? { type: 'button' } : {})}
      {...(radio ? { role: 'radio', 'aria-checked': on } : {})}
      onClick={onClick}
      className="xmo-card"
      aria-label={title}
    >
      {image ? <img src={image} alt="" loading="lazy" draggable={false} /> : parcel && <Parcel />}
    </Tag>
  );
};

/** The little gift box on the slim free-gift line. */
export const GiftIcon = () => (
  <svg viewBox="0 0 64 56" aria-hidden="true">
    <rect x="9" y="24" width="46" height="29" rx="3" fill="#92071a" />
    <rect x="6" y="17" width="52" height="10" rx="2.5" fill="#a3182b" />
    <path d="M28.5 17h7v36h-7z" fill="#e7b058" />
    <path d="M32 17c-3-9-15-10-15-3.5 0 4 8 4.5 15 3.5Zm0 0c3-9 15-10 15-3.5 0 4-8 4.5-15 3.5Z" fill="#e7b058" />
  </svg>
);

// snow and stars for the cart drawer: fixed positions (no randomness, so a re-render never reshuffles them)
const FALL = [
  { l: 6, s: 4, f: 9, d: 0, x: 10 }, { l: 14, s: 3, f: 12, d: 3.5, x: -8 }, { l: 22, s: 5, f: 10, d: 6, x: 12 },
  { l: 31, s: 3, f: 13, d: 1.5, x: -10 }, { l: 39, s: 4, f: 9.5, d: 7.5, x: 9 }, { l: 47, s: 3, f: 12.5, d: 4.5, x: -12 },
  { l: 55, s: 5, f: 10.5, d: 2, x: 11 }, { l: 63, s: 3, f: 13.5, d: 8.5, x: -9 }, { l: 71, s: 4, f: 9, d: 5, x: 10 },
  { l: 79, s: 3, f: 12, d: 0.8, x: -11 }, { l: 86, s: 5, f: 11, d: 6.8, x: 8 }, { l: 93, s: 4, f: 10, d: 3, x: -9 },
];
const STARS = [
  { l: 10, s: 11, f: 14, d: 1, x: 14 }, { l: 28, s: 9, f: 16, d: 8, x: -12 }, { l: 46, s: 12, f: 15, d: 4, x: 10 },
  { l: 64, s: 9, f: 17, d: 11, x: -14 }, { l: 82, s: 11, f: 14.5, d: 6, x: 12 },
];

/** Snow and falling gold stars over the cart drawer's panel. Christmas campaign with the Falling snow switch on only. */
export const CartFall = () => {
  const { themeKey, can } = useSiteCampaign();
  if (themeKey !== 'christmas' || !can('snow')) return null;
  return (
    <div className="xmo-fall" aria-hidden="true">
      {FALL.map((f, i) => (
        <span key={`f${i}`} className="xmo-fall-item" style={{ left: `${f.l}%`, animationDuration: `${f.f}s`, animationDelay: `-${f.d}s` }}>
          <i className="xmo-flake" style={{ width: f.s, height: f.s, '--xmo-x': `${f.x}px` }} />
        </span>
      ))}
      {STARS.map((f, i) => (
        <span key={`s${i}`} className="xmo-fall-item" style={{ left: `${f.l}%`, animationDuration: `${f.f}s`, animationDelay: `-${f.d}s` }}>
          <svg className="xmo-star" viewBox="-10 -10 20 20" width={f.s} height={f.s} style={{ '--xmo-x': `${f.x}px` }}>
            <path d="M0-9 2.3-2.3 9 0 2.3 2.3 0 9-2.3 2.3-9 0-2.3-2.3Z" fill="#f0b94d" stroke="#c98a1c" strokeWidth=".8" strokeLinejoin="round" />
          </svg>
        </span>
      ))}
    </div>
  );
};
