/* eslint-disable */
// Supplied design component, copied as delivered. Only the screen wrapper was split into
// <ChristmasBox> and <SantaSearchBar>. Load it with React.lazy: the artwork is ~400 KB.
import { useEffect, useId, useRef, useState } from "react";
import { SANTA_FACE } from "../santaFace";

/**
 * "Christmas is calling" festive campaign screen.
 *
 * Layout values are measured from the 738 x 1600 reference screenshot and
 * divided by 738 / 390. The artwork lives at the bottom of this file:
 *   - FIGURES / LETTERING: SVG path data (train passengers, trees, headings)
 *   - IMG: the inlined Santa picture the search bar uses
 */

/* ------------------------------------------------------------------ data */

/* ------------------------------------- the two pieces the storefront uses */

/** The "Christmas is calling" box (the Santa-train scene + one card per live offer). */
export function ChristmasBox({ cards = [], onSanta }) {
  return (
    <div className="xmas xm-box mx-auto w-full max-w-[520px] px-2 py-[16px] md:max-w-[960px] md:px-[13px] text-[#0b0c10] antialiased">
      <style>{CSS}</style>
      <section
        aria-label="Christmas is calling"
        className="overflow-hidden rounded-b-[15.5px] rounded-t-[12.7px] bg-[#f1d8ba]"
      >
        <HeroScene />
        {cards.length > 0 && <CategoryGrid cards={cards} onSanta={onSanta} />}
      </section>
    </div>
  );
}

/** lucide-react's Search icon, inlined so the storefront needs no new package. */
function Search(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m21 21-4.34-4.34" />
      <circle cx="11" cy="11" r="8" />
    </svg>
  );
}

/** The search bar with Santa. It does not search by itself: tapping it opens the site's search. */
export function SantaSearchBar({ onSearch, onSanta }) {
  return (
    // the site's own colours: the header's ink, the page's paper for the pill, the Christmas crimson for the accents
    <div className="xmas border-b border-white/10 bg-ink pb-[10px] pt-1 antialiased">
      <style>{CSS}</style>
      <div className="mx-auto max-w-[520px]">
        <div className="mx-[13px] flex h-[46.2px] items-center rounded-[12px] border border-[#d9cfbd] bg-paper focus-within:ring-2 focus-within:ring-[#b3303f]/40 pl-[11.7px] pr-[4.5px] shadow-[0_1px_6px_rgba(0,0,0,0.25)]">
          <button type="button" onClick={onSearch} aria-label="Search products" aria-haspopup="dialog" className="flex h-full min-w-0 flex-1 items-center text-left outline-none">
            <Search className="mt-[0.5px] size-[22px] shrink-0 text-[#7a6f64]" strokeWidth={1.5} aria-hidden="true" />
            <span className="ml-[8.8px] min-w-0 flex-1 truncate pb-[1.5px] text-[16.4px] font-[420] tracking-[0.02em] text-[#7a6f64]">
              Search ″Katana″
            </span>
          </button>
          <span className="h-[20px] w-px bg-[#d9cfbd]" />
          <button
            type="button"
            onClick={onSanta}
            className="ml-[10.5px] flex h-[37.6px] w-[102.5px] items-center rounded-[11px] border border-[#d9a9a3] bg-[#f7e8d3] pl-[1.5px] text-left"
          >
            <img src={IMG.santa} alt="" className="mt-[1.1px] h-[33.3px] w-[32.8px] rounded-[8px]" />
            <span className="ml-[4px] mt-[2.4px] text-[12px] font-[630] leading-[13.8px] tracking-[0.01em] text-[#b3303f]">
              Santa
              <br />
              Offers
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------- campaign: hero */

/** One SVG in reference-pixel coordinates (x 25-713, y 444-686). */
export function HeroScene() {
  // the train only runs while the scene is on screen (an SVG animation runs on the main thread)
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver((e) => el.classList.toggle("xm-paused", !e[e.length - 1].isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      viewBox="25 444.9 688 242"
      className="block h-auto w-full"
      role="img"
      aria-label="Christmas is calling: Santa drives a festive train with a snowman, a reindeer, an elf and presents"
    >
      <defs>
        {/* here, not in the box's CSS string, so the train also drives in the cart's copy of the scene */}
        <style>{`
          @keyframes xm-train-drive { from { transform: translateX(600px); } to { transform: translateX(-560px); } }
          @keyframes xm-train-bob { 0%, 100% { transform: translateY(0); } 25% { transform: translateY(-0.9px); } 50% { transform: translateY(0.3px); } 75% { transform: translateY(-0.6px); } }
          .xm-train { animation: xm-train-drive 17s linear infinite; }
          .xm-train-bob { animation: xm-train-bob 0.5s ease-in-out infinite; }
          .xm-paused .xm-train, .xm-paused .xm-train-bob { animation-play-state: paused; }
          @media (prefers-reduced-motion: reduce) { .xm-train, .xm-train-bob { animation: none; } }
        `}</style>
        <linearGradient id="xmas-cream" x1="0" x2="3936" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset=".031" stopColor="#f4c9a4" />
          <stop offset=".043" stopColor="#fde0c4" />
          <stop offset=".1" stopColor="#fadbbf" />
          <stop offset=".2" stopColor="#fde5d0" />
          <stop offset=".37" stopColor="#fcdfc9" />
          <stop offset=".5" stopColor="#fee7d2" />
          <stop offset="1" stopColor="#fee7d2" />
        </linearGradient>
        <linearGradient id="xmas-snow" x1="0" x2="0" y1="600" y2="673" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffefc" />
          <stop offset=".55" stopColor="#fffdf7" />
          <stop offset="1" stopColor="#fffbea" />
        </linearGradient>
        <linearGradient id="xmas-boiler" x1="0" x2="0" y1="600" y2="645" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1a7050" />
          <stop offset=".5" stopColor="#0f6a50" />
          <stop offset="1" stopColor="#025c54" />
        </linearGradient>
        <filter id="xmas-soft" x="-5%" y="-40%" width="110%" height="180%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id="xmas-lift" x="-5%" y="-10%" width="110%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.2" floodColor="#3d0009" floodOpacity=".55" />
        </filter>
        <g id="xmas-wheel">
          <circle r="10.6" fill="#8d7a7c" opacity=".35" />
          <circle r="10" fill="#5b2a1c" />
          <circle r="8.2" fill="none" stroke="#f6bd90" strokeWidth="1.9" />
          <circle r="7.3" fill="#8a0712" />
          <path d="M0-7.3V7.3M-7.3 0H7.3M-5.2-5.2 5.2 5.2M5.2-5.2-5.2 5.2" stroke="#e0736b" strokeWidth="1.1" />
          <circle r="2.1" fill="#f9c690" />
        </g>
        <g id="xmas-flake">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <path key={angle} transform={`rotate(${angle})`} d="M0-2.2V-12M-2.2-11 0-8.6 2.2-11M-3.4-8.4 0-5.4 3.4-8.4M-1.9-3.3 0-5.4 1.9-3.3" />
          ))}
          <circle r="2.2" />
        </g>
        <g id="xmas-holly">
          <path d="M-2-2c-3-4-7-4-9-3 1 2 0 3 1 5 3 1 6 1 8 0zM-2 1c-4-1-7 2-9 5 3 1 5 1 7 0 2-1 3-3 2-5zM2-2c0-4 4-6 8-7 0 2-1 3 0 5-2 2-5 3-8 2zM2 0c3-2 6 0 8 1-1 1-3 1-3 3-3 0-5-2-5-4zM-1 2c3 0 5 2 5 5-1 0-1 2-3 4-2-2-5-4-4-6z" fill="#2f7a22" />
          <path d="m-10-4 8 3M-9 5l7-4M9-8 2-1M8 2 2 0M1 9V2" stroke="#1d5a17" strokeWidth=".6" />
          <circle cx="-2" cy="1.2" r="2.3" fill="#c9180f" />
          <circle cx="2" cy="1" r="2.2" fill="#b8130d" />
          <circle cx="0" cy="-2" r="2.4" fill="#e02b1c" />
        </g>
      </defs>

      <path d={`M19 440V600.5h6c50 0 100 5 140 12h113v8c60-4 120 2 180-7s100-9 130-8c50 2 90 6 125 15.5l6 1.2V440z`} fill="#92071a" />

      {/* heading: gradient coordinates are in traced-path units (8 per reference pixel) */}
      <g fill="url(#xmas-cream)" filter="url(#xmas-lift)">
        <Traced art={LETTERING.title} />
      </g>
      <g fill="none" stroke="#f3c9ab" strokeWidth=".95" strokeLinecap="round">
        <use href="#xmas-flake" x="102.5" y="499" />
        <use href="#xmas-flake" x="635.5" y="499" />
      </g>

      {/* rolling hills */}
      <g fill="none" stroke="#4a030c" strokeOpacity=".5" strokeWidth="4" filter="url(#xmas-soft)">
        <path d={HILL_BACK} />
        <path d={HILL_FRONT} />
      </g>
      <path d={`${HILL_BACK}V673H19z`} fill="#fdeedb" />
      <path d={`${HILL_FRONT}V674H19V626l81 11q24 6 40 11l20-10 118-20z`} fill="url(#xmas-snow)" />
      <path d="M19 625.5l81 11q24 6 40 11M141 647l19-10" fill="none" stroke="#d9cdb8" strokeOpacity=".8" strokeWidth="2" filter="url(#xmas-soft)" />
      <path d="M500 627q60 6 103 25 30 13 46 20" fill="none" stroke="#cfcbc6" strokeOpacity=".7" strokeWidth="2" />
      <rect x="20" y="673" width="698" height="13" fill="#f1d8ba" />

      <Traced art={FIGURES.treesL} />
      <Traced art={FIGURES.treesR} />

      {/* the train drives left, out of the picture, and comes back in from the right, forever */}
      <g className="xm-train">
      <g className="xm-train-bob">
      <Engine />
      <Coupling x={291} />
      <Coupling x={399.5} />
      <Coupling x={509} />
      <Carriage x={0} garland load={<Traced art={FIGURES.snowman} />}>
        <use href="#xmas-holly" x="347" y="662" />
      </Carriage>
      <Carriage x={109} flip load={<Traced art={FIGURES.elf} />}>
        <Bow />
      </Carriage>
      <Carriage x={218.3} garland load={<Traced art={FIGURES.gifts} />}>
        <use href="#xmas-holly" x="346" y="661" />
      </Carriage>
      </g>
      </g>
    </svg>
  );
}

const HILL_BACK = "M19 597.5h6c50 0 100 5 140 12h113";
const HILL_FRONT = "M278 617.5c60-4 120 2 180-7s100-9 130-8c50 2 90 6 125 15.5l6 1.2";

function Engine() {
  return (
    <g transform="translate(0 -.4)">
      <path d="M224 600h12v46h-12z" fill="#560711" />
      <path d="M234 617h44v28h-44z" fill="#05614f" />
      <Traced art={FIGURES.cab} />
      <path d="M244.5 623.5h23l3.5 3.5v8.5l-3.5 3.5h-23l-3.5-3.5v-8.5z" fill="#03604c" stroke="#c9d18a" strokeWidth="1.6" />

      {/* boiler */}
      <path d="M161 600h62c9 13 9 32 0 45h-60c-8-3-13-13-13-22.5S154 605 161 600z" fill="url(#xmas-boiler)" />
      <path d="M157 604c7 12 8 27 3.5 39.5M163 601c6.5 13 7 30 1.5 43.5" fill="none" stroke="#62a37c" strokeWidth=".9" />
      <ellipse cx="154" cy="622.8" rx="5.4" ry="10.7" fill="#f9c96a" />
      <path d="M174 631.5h37l12-12.5h6" fill="none" stroke="#ecdf98" strokeWidth="3" />
      <path d="M182.5 600c8 13 8 32 0 45" fill="none" stroke="#f0d680" strokeWidth="4" />
      <path d="M223.5 600c9 13 9 32 0 45" fill="none" stroke="#f5d384" strokeWidth="4.6" />
      <path d="M162.5 600c3-4 9-4 14-3 8-2.5 20-1 25-.5 6-.5 11 1 13 3.5-2 1.5-5 .8-7 1.5-4 1.5-8 1.5-11 .5-3-2-6-.8-9-.4-4 .5-7-1-10-1-5 1.5-10 0-15-.6z" fill="#f3f0f8" />

      {/* chimney */}
      <path d="M183 592.5h9.5v4.5H183zM181.5 583h13l-2 7.5h-9.5z" fill="#0c6a4f" />
      <path d="M181.5 579.5h12.5l1.5 4h-15.5z" fill="#f6ca76" />
      <path d="M182 590h11v3h-11z" fill="#f6f8f7" />
      <circle cx="187.5" cy="587.5" r="1.4" fill="#e4f5ee" />
      <circle cx="187.5" cy="594.8" r="1.3" fill="#e4f5ee" />

      {/* chassis and cowcatcher */}
      <path d="M160 645h123v7h-7v5.5H163z" fill="#14142b" />
      <path d="M157 645h11l-4 23.5h-35z" fill="#18101c" />
      <path d="M156.5 645.5 129 667.5M160.5 645.5 144 667.5M163.5 645.5l-11 22M166.5 645.5l-6.5 22" stroke="#f2d888" strokeWidth="2.5" />

      <use href="#xmas-wheel" x="175" y="665.5" />
      <use href="#xmas-wheel" x="198.5" y="665.5" />
      <use href="#xmas-holly" x="209" y="667" />
      <use href="#xmas-wheel" transform="translate(230.3 661) scale(1.6)" />
      <use href="#xmas-wheel" transform="translate(268 661) scale(1.6)" />
    </g>
  );
}

const GARLAND = [
  [307, 624.5], [311, 627.3], [315.7, 630], [321.3, 632], [327.5, 632.6], [333.6, 632], [339.5, 630.2], [344.3, 627.6],
  [348.2, 624.6], [352.2, 627.9], [356.7, 630.5], [362.8, 632.3], [369, 632.8], [375, 632.2], [381, 630.3], [385.8, 628], [389.2, 625],
];

/** Drawn at the first carriage's position; `x` shifts it along the track. */
function Carriage({ x, garland, flip, load, children }) {
  return (
    <>
      {load}
      <g transform={`translate(${x} ${flip || x > 200 ? -0.5 : 0})`}>
        <rect x="298.5" y="620" width="93" height="38.5" rx="4" fill="#9aa8a2" opacity=".5" filter="url(#xmas-soft)" />
        <rect x="299" y="616" width="92.5" height="42" rx="4" fill="#014d42" />
        <g transform={flip ? "translate(690) scale(-1 1)" : undefined}>
          <path d="M296 618c-1-6 2-10.5 6-10.5h84c5 0 9 4 8.5 11l-3 .5h-92z" fill="#fffefb" />
          <path
            d="M299.5 620v-3.5q2-3 5-2l2.5 1.5 3.5 1.5q7 0 10-2 9-2 17 0l4 2 3-1.5h4q4-3.5 8-3l3.5 2.5q2-3 5-2.5l6 2.5 4-1 2 .5q5-3 10-1.5 3 2 4 6z"
            fill="#e7b058" stroke="#b98336" strokeWidth=".5"
          />
          <path d="M309 613h3l-1.5 5zM339.5 613h4l-1.5 5.5zM359 612h3.5l-1.5 5.5zM376 612h3l-1.5 4.5z" fill="#fffefb" />
          <circle cx="303" cy="618.5" r="3.8" fill="#e8b05c" />
          <circle cx="387.5" cy="618.5" r="3.8" fill="#e8b05c" />
        </g>
        <path d="M309.5 627h71.5v3h4.5v17q-4.5 0-4.5 4h-71.5q0-4-4-4v-17h4z" fill="none" stroke="#e2dd9b" strokeWidth="2" />
        {garland && (
          <g transform={x > 200 ? "translate(-3.2)" : undefined}>
            <path d="M307 624.5Q328 640 348 624.5 369 641 389 625" fill="none" stroke="#0d4a1c" strokeWidth="2" />
            {GARLAND.map(([cx, cy]) => (
              <circle key={cx} cx={cx} cy={cy} r="1.45" fill="#edf3ae" />
            ))}
          </g>
        )}
        <use href="#xmas-wheel" x="323.7" y="665.5" />
        <use href="#xmas-wheel" x="369.5" y="665.5" />
        {children}
      </g>
    </>
  );
}

function Coupling({ x }) {
  return (
    <g transform={`translate(${x} 651)`}>
      <path d="M-9-1.5H9v3H-9z" fill="#e3c27c" />
      <circle r="3.9" fill="#f0cd7c" />
      <circle r="1.6" fill="#cf9a3c" />
    </g>
  );
}

function Bow() {
  return (
    <g transform="translate(346 667)" strokeLinejoin="round">
      <path d="M-2 1-11 11l5-1 2 5L0 3l5 12 1.5-5L12 11 3 1z" fill="#c5090d" stroke="#f3b184" strokeWidth=".8" />
      <path d="M-1-1c-3-6-9-9-12-7-2 4-2 7 0 11 5 1 10-1 12-3zM1-1c3-6 9-9 12-7 2 4 2 7 0 11-5 1-10-1-12-3z" fill="#cf0b10" stroke="#f3b184" strokeWidth=".8" />
      <path d="M-12.5 0q6-3 11 0M12.5 0q-6-3-11 0" fill="none" stroke="#f3a37c" strokeWidth="1.3" />
      <rect x="-2.3" y="-2.5" width="4.6" height="5" rx="1.5" fill="#a5060b" />
    </g>
  );
}

/** Renders path data that was traced at k times the reference scale. */
function Traced({ art }) {
  const clipId = useId();
  return (
    <g transform={`translate(${art.x} ${art.y}) scale(${1 / art.k})`} clipPath={art.clip && `url(#${clipId})`}>
      {art.clip && (
        <clipPath id={clipId}>
          <path d={art.clip} clipRule="evenodd" />
        </clipPath>
      )}
      {art.p.map(([fill, d], i) => (
        <path key={i} d={d} fill={fill || undefined} />
      ))}
    </g>
  );
}

/* -------------------------------------------------- campaign: categories */

// A Santa tile (his picture only) that fills an empty place of the grid when there are too few offers to fill it
const FILLERS = [{ key: "xm-gifts", title: ["Santa", "Gifts"], image: SANTA_FACE }];

function CategoryGrid({ cards, onSanta }) {
  // two rows that swipe sideways on a phone, one centred row on a computer
  const ref = useRef(null);
  const [fillers, setFillers] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => {
      const wide = window.matchMedia("(min-width: 768px)").matches;
      const cell = wide ? 124 : Math.min(124, (el.clientWidth - 24 - 26) / 3);
      const columns = Math.max(1, Math.floor((el.clientWidth - (wide ? 34 : 24) + 13) / (cell + 13) + 0.001));
      const rows = wide ? 1 : 2;
      const lastRowGap = cards.length % rows ? rows - (cards.length % rows) : 0; // an odd count leaves a hole in the second row
      setFillers(Math.max(0, Math.min(FILLERS.length, Math.max(columns * rows - cards.length, lastRowGap))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cards.length]);
  return (
    <div ref={ref} className="no-scrollbar grid auto-cols-[min(calc((100%_-_26px)/3),124px)] grid-flow-col grid-rows-2 gap-x-[13px] gap-y-[14px] overflow-x-auto px-3 pb-[16px] md:px-[17px] pt-[2px] overscroll-x-contain md:auto-cols-[124px] md:grid-rows-1 md:[justify-content:safe_center]">
      {cards.map((category) => (
        <CategoryCard key={category.key || category.title.join(" ")} {...category} />
      ))}
      {FILLERS.slice(0, fillers).map((tile) => (
        <CategoryCard key={tile.key} title={tile.title} image={tile.image} onClick={onSanta} />
      ))}
    </div>
  );
}

/** The name sits above the red card, centred; the card holds only the picture. */
function CategoryCard({ title, image, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex min-w-0 flex-col items-center text-center">
      <span className="mb-[6px] flex h-[30px] w-full flex-col items-center justify-center overflow-hidden text-[12px] font-[650] leading-[14px] tracking-[-0.01em] text-[#4a0b14]">
        <span className="block w-full truncate">{title[0]}</span>
        <span className="block w-full truncate">{title[1]}</span>
      </span>
      <span className="card relative block aspect-square w-full overflow-hidden rounded-[16px]">
        {image && <Photo src={image} />}
      </span>
    </button>
  );
}

/** Decorative: the card title already names the category. `src` is a URL. */
function Photo({ src }) {
  return <img src={src} alt="" draggable={false} className="absolute inset-[5px] h-[calc(100%-10px)] w-[calc(100%-10px)] rounded-[11px] bg-white object-cover" />;
}

/* ---------------------------------------------------------------- styles */

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Figtree:wght@300..900&family=Quicksand:wght@600..700&display=swap");
.xmas { font-family: "Figtree", system-ui, -apple-system, sans-serif; }
.xmas .sponsor-label { font-family: "Quicksand", "Figtree", sans-serif; font-weight: 650; padding-top: 0.3px; }
.xmas .no-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
.xmas .no-scrollbar::-webkit-scrollbar { display: none; }
.xmas .card { background:
    radial-gradient(52% 64% at 51% 84%, rgba(170, 20, 50, 0.55), rgba(170, 20, 50, 0.3) 45%, rgba(170, 20, 50, 0) 100%),
    linear-gradient(180deg, #760016 0%, #760016 22%, #7d031a 42%, #84051c 62%, #88071e 100%); }
.xmas .card::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  box-shadow: inset 0 0 1.6px 0.5px rgba(246, 206, 190, 0.55), inset 0 2.2px 2.4px -0.4px rgba(246, 206, 190, 0.6);
}
.xmas input[type="search"]::-webkit-search-cancel-button { display: none; }
/* index.css squares every rounded-* class site-wide; this design keeps its own corners */
.xmas.xmas [class~="rounded-t-[12.7px]"] { border-radius: 12.7px 12.7px 15.5px 15.5px !important; }
.xmas.xmas [class~="rounded-[16px]"] { border-radius: 16px !important; }
.xmas.xmas [class~="rounded-[12px]"] { border-radius: 12px !important; }
.xmas.xmas [class~="rounded-[11px]"] { border-radius: 11px !important; }
.xmas.xmas [class~="rounded-[8px]"] { border-radius: 8px !important; }
.xmas.xmas [class~="rounded-[2.5px]"] { border-radius: 2.5px !important; }
`;

/* --------------------------------------------------------------- artwork */

const FIGURES = {
  treesL: {
    x: 25, y: 574, k: 5,
    clip: "M0,89c0,11,0,22,0,33c8,0,17-1,24,2c-1,7-6,5-7,11c0,3,1,5,1,8c0,4-2,6-2,9c0,3,2,8,1,10c-2,7-12,6-17,5c0,62,0,124,0,186c3,0,6-2,9-2c9,2,16,10,25,10c6,0,15-3,20-6c1-1,3-3,4-3c2,0,5,2,7,2c5,3,15,3,22,3c7,0,10-5,18-4c12,0,24,5,37,4c11,0,15-6,27-5c8,0,13,5,20,8c4,2,11,3,16,4c5,1,21-4,26-7c2-1,4-3,6-3c5-1,12-1,16-1c6,2,8,6,15,5c4-1,6-4,9-5c5-2,24,9,36,2c2-1,3-4,4-5c6-8,2-9-1-17c-2-4-9-13-8-18c1-6,18-9,9-18c-3-3-6-4-10-5c-3-10,5-7,6-13c1-5-3-5-4-8c-2-5,5-8,4-14c-1-10-10-4-13-11c0,0,0,0,0,0c-2-5,0-11-2-17c-1-5-8-11-8-15c-1-5,3-9,2-14c-1-4-6-4-7-8c-1-4,2-5,4-8c0-2,0-3-1-5c-1-1-3-3-5-4c-4-2-10,1-13-3c-11-11,0-22-19-28c1-10,9-5,14-9c2-2,2-5,5-6c7-1,26,4,19-12c-1-2-2-3-3-4c-1-1,0-5-1-6c-1-1-4-1-5-2c-5-3-8-7-13-9c-7-3-14-3-20-8c3-18-1-11-9-19c-1,0-5-9-5-10c-7-16,3-26-13-42c-2-2-3-5-5-6c-3-1-9,1-12,1c-6-1-4-3-14-3c0,0,0,1,0,1c-4,0-11,0-15,3c-4,4-1,9-2,14c-1,3-5,9-7,11c-2,2-4,2-6,4c-1,3-1,6-3,8c-1,1-4,3-4,4c-1,3,2,5,0,8c-1,3-5,2-6,4c-2,2,0,7-3,9c-1,1-5,1-6,2c-3,2-1,7-3,9c-5,6-7-4-9,12c-1,1-1,1-1,2c0,0,0,1,0,1c-6-1-7-4-11-6c-3-1-17-1-20,1c-3,1-3,3-4,6c-1,1-3,1-5,3c-1,3-1,5,0,7c9,16,54-3,54,12c0,6-6,7-11,9c0,7,3,26-4,30c-2,1-6-1-9,1c-4,2-4,9-7,11c-1,1-5,0-7,1c-3,1-4,5-7,6c0,0-1,0-1,0c-17-1-7-10-6-19c0-4-3-7-4-11c-1-3,0-5-3-7c-3-4-7-3-10-6c-2-1-3-5-4-7c0,0-1-3-2-3c-2-1-7,1-10,1c-5,0-9-1-14-1c0-8,6-4,10-7c2-2,1-7,5-8c6-1,23,8,23-6c0-4-7-12-10-16c-4-5-9,3-14,4c-2,0-18,0-19,0c-2-1-4-5-6-5c-7-1-10,2-16,3c-4,1-8-4-12-5Z",
    p: [
      ["#175415", "M291,285c5,11,32,52,30,60c-1,5-7,11-11,12c-11,2-23,0-33-5c-8,10-22,9-26-4c-2,0-4,0-7,0c0,0-2,0-2,0c-2,1-3,4-4,6c-5,6-19,9-26,10c-27,3-40-17-45-17c-7,0-12,9-19,10c-8,1-21,1-29,0c-7-2-10-4-19-3c-9,1-14,5-24,3c-4,0-8-3-8-7c-3,0-6,0-9,0c-5,16-46,15-47-2c-1,0-3,0-4,0c-1,4-4,7-8,7c0-38,0-77,0-115c18,0,10-8,13-18c1-3,4-4,5-6c1-3,0-3,3-5c0-1,0-3,0-4c-3-1-7-1-10-2c1-4,1-7,2-11c-5-2-9-3-7-9c12,2,17-5,20-15c4,1,8,4,11,4c5,0,8-3,14-3c1,3,2,5,2,8c7,2,14,8,17,9c5,1,8-4,14-2c-1,9-8,5-7,16c3,0,8,4,8,7c0,1-2,3-2,4c-7,0-7-6-14-5c-1,10,3,10,3,15c0,5-3,7-3,11c0,4,8,14,12,13c3-1,6-4,8-6c3,2,7,3,10,1c1,0,17-24,19-27c1-1,2-4,2-6c-6-1-12-1-16-4c-2-1-2-4-1-6c1-6,5-2,8-1c2,1,9,0,12,0c1-3,11-12,13-6c1,1,0,5,0,7c2,1,5,2,8,2c3-1,5-4,8-7c10-10,12-15,1-26c6-8,13-23-3-24c-2,3-10,18-14,8c-2-6,15-15,14-28c-5-1-8-3-13-4c-8-2-16-1-24-3c-8-2-18,1-26-1c-1,0-2-1-3-2c-6-8,3-9,5-14c0-1,1-4,2-5c3-3,18-2,21-1c4,1,8,7,12,7c0,0,0,0,1-3c-1-1-1-2-1-4c1-6,4-7,10-8c1-8,1-11,10-12c1-7,0-10,8-10c-1-4-3-11,2-14c1,0,3-1,3-1c1-2,0-7,2-9c4-4,6-1,9-9c1,0,2,0,3,0c-1-10-3-19,10-22c2,0,5,0,7,0c2-1,5-2,8-1c2,1,3,3,5,3c6,0,10-1,16,0c2,10,6,4,9,10c7,13,3,28,7,38c1,2,3,2,4,4c1,1,1,5,2,6c0,0,0,1,0,1c5,5,14-2,9,18c4,2,8,6,13,6c1,0,4,0,5,0c2,1,3,4,11,6c0,2,1,3,1,5c2,0,5,1,7,1c2,5,5,10,6,14c1,21-43,4-53,7c1,4,3,10,6,12c-1,1-1,2-2,3c-3,0-6-1-9-1c0-1,0-1,0-2c-1,0-2,0-3,0c3,6,3,13,6,19c1,3,5,6,6,8c3,8-8,12,2,20c7,5,11,3,18,4c4,1,5,4,10,5c5,0,8-4,13-4c3,13-6,15-16,17c0,7,3,8,6,13c1,2,1,5,3,6c1,2,5,2,6,5c2,6-3,10-8,6c-2-2-2-5-4-7c-5-6-16-11-23-12c0,1-1,2-1,3c-1,0-1,0-2,0c-4,18,9,17,12,27c0,1,0,2-1,2c-14,10-3,13-3,22c4,1,11,6,13,6c7,0,7-7,15-7c2,0,5,3,8,4c5,2,11,2,16,2c0-1,1-2,1-3c2,0,4-1,6-1c1,1,1,3,2,4c-7,10-12,12-24,7Z"],
      ["#49983b", "M230,139c3,6,3,13,6,19c1,3,5,6,6,8c3,8-8,12,2,20c7,5,11,3,18,4c4,1,5,4,10,5c5,0,8-4,13-4c3,14-8,17-19,17c-5,0-9,1-14,0c-7-2-9-7-16-7c-1,3-3,7-4,10c-8,0-7,4-13,6c-3,1-6,0-9,0c-12-1-16-3-22-14c-4,2-5,4-8,7c-9,10-20,11-32,7c-6-2-8-6-7-11c1,0,3-1,4-1c1-16,29-17,8-37c6-8,13-23-3-24c-2,3-10,18-14,8c-2-6,15-15,14-28c-5-1-8-3-13-4c-8-2-16-1-24-3c-8-2-18,1-26-1c-1,0-2-1-3-2c-6-8,3-9,5-14c0-1,1-4,2-5c3-3,18-2,21-1c4,1,8,7,12,7c0,0,0,0,1-3c-1-1-1-2-1-4c1-6,4-7,10-8c1-8,1-11,10-12c1-7,0-10,8-10c-1-4-3-11,2-14c1,0,3-1,3-1c1-2,0-7,2-9c4-4,6-1,9-9c1,0,2,0,3,0c-1-10-3-19,10-22c2,0,5,0,7,0c2-1,5-2,8-1c2,1,3,3,5,3c6,0,10-1,16,0c2,10,6,4,9,10c7,13,3,28,7,38c1,2,3,2,4,4c1,1,1,5,2,6c0,0,0,1,0,1c5,5,14-2,9,18c10,6,10,6,15,6c1,0,2,0,3,0c0,1,1,1,1,2c3,3,6,3,10,4c0,2,1,3,1,5c2,0,5,1,7,1c2,5,5,10,6,14c1,21-43,4-53,7c1,4,3,10,6,12c-1,1-1,2-2,3c-3,0-6-1-9-1c0-1,0-1,0-2c-1,0-2,0-3,0Z"],
      ["#144712", "M291,285c5,11,32,52,30,60c-1,5-7,11-11,12c-11,2-23,0-33-5c-8,10-22,9-26-4c-2,0-4,0-7,0c0,0-2,0-2,0c-2,1-3,4-4,6c-5,6-19,9-26,10c-27,3-40-17-45-17c-7,0-12,9-19,10c-8,1-21,1-29,0c-7-2-10-4-19-3c-9,1-14,5-24,3c-4,0-8-3-8-7c-3,0-6,0-9,0c-5,16-46,15-47-2c-1,0-3,0-4,0c-1,4-4,7-8,7c0-16,0-33,0-49c4,0,4,4,10,4c7,0,14-14,20-4c1,2,2,4,2,6c6,0,14,1,20-1c5-2,8-8,12-8c6,0,14,13,21,7c1-1,3-11,3-13c4-1,11-2,13-5c-1,0-3,0-4,0c-5-15,22-29,22-9c1,0,1,0,2,0c1,2,1,5,3,7c6,5,24,2,30-1c7-3,8-14,17-8c4,2,4,5,4,9c17,3,20,9,38,0c5-2,5-11,11-10c4,0,8,7,10,10c5,0,10-1,15-1c7,0,5,2,13,0c0-2,0-3,0-5c-1,0-2-1-3-1c2-2,3-3,5-5c0,0,1,0,1,1c4,2,8-4,11-6c1-1,4-1,5-1c4,1,4,3,7,4c4,2,13,2,18,2c0-1,1-2,1-3c2,0,4-1,6-1c1,1,1,3,2,4c-7,10-12,12-24,7Z"],
      ["#367b30", "M125,239c3-1,6-1,9-2c3,4,4,8,9,10c2-3,2-6,2-10c-2,0-5,0-8-1c-5-3-4-11,1-14c6,5,6,5,7,7c5-1,9-3,15-2c2,1,4,4,6,4c5,0,7-5,11-5c1,0,4,1,4,3c7,14-14,7-15,20c9,1,19-14,23,0c2-1,4-1,6-2c0-7,1-10-6-12c0-1,1-3,1-4c1,0,3-1,4-1c3,8,17,10,24,11c0,1,0,3,0,4c-4,0-8,1-12,1c5,10,10-1,16,12c21-2,17,1,25,18c1,3,3,3,4,6c4,1,7,1,11,2c0,2,1,3,1,5c-2,1-5,3-8,3c-3,0-4-1-6-2c-4-1-10,3-15,1c-4-1-5-9-9-10c0,0-1,0-1,0c-1,0-3,0-4,1c-2,1-3,5-5,7c-4,5-16,8-23,7c-5-1-11-5-17-6c-1-2-1-6-2-8c0,0-7-2-8-2c-4,1-8,9-13,11c-9,4-31,7-31-8c-4,0-6-6-6-10c-11,3-18,7-18,19c1,0,3,0,4,0c-2,6-7,5-13,5c-2,33-17,3-27,7c-3,1-4,6-7,7c-8,5-26,5-26-8c-3,0-6,1-8,2c-2,1-4,3-6,5c-4,2-12,2-12-4c-1,0-1,0-2,0c0-15,0-30,0-45c31-4-8,17,7,26c2,1,2,1,4,0c0-15,7-6,7-21c1,0,13,0,15,0c1,0,2,2,3,2c2,0,5-1,7-1c4,6-2,10,0,17c6-1,5-10,12-7c0,2,0,5,0,7c2,0,4,0,6,0c0-4-1-8-1-12c6-3,13-2,19-5c3-2,3-5,5-7c2-2,5-2,7-3c6-5,3-10,16-6c3-5,3-5,4-7c3,0,5,0,8,0c0-1,1-3,1-4c-7-5-2-12,3-17c6,5,4,9,2,16Z"],
      ["#f1f8e5", "M6,186c0,5,3,6,7,8c0,4,0,8-2,11c5,0,12,0,10,7c-1,0-1,0-2,0c-1,6-3,6-5,10c-2,7,3,11-3,17c-4,3-6,2-11,1c0-43,0-86,0-129c7,0,48,0,51,3c2,2,1,6-1,7c-3,3-9,4-13,5c0,0,0,0,1,3c5,0,24-2,26,0c3,2,3,8,5,10c4,4,10,1,13,8c1,3,5,13,5,15c0,12-13,17,8,19c4-7,5-7,13-7c3-10,5-14,16-11c1-4,3-9,3-13c0-13-6-18,10-22c0-3,0-6,0-9c37,10-8,25,1,34c1,1,6,1,7,0c4-4,0-9,9-9c4,0,4,1,6,4c4,6-1,12-4,18c-1,0-1,1-2,2c10,9,10,18-1,27c-3,3-6,3-8,7c-8-1-9-2-10-10c-7-1-8,3-12,6c-5,4-14-1-19-1c-1,6-1,6-1,8c6,1,11,3,17,4c-2,7-18,34-24,35c-2,0-6-1-8-2c-2,2-4,5-7,6c-4,1-14-10-13-14c0-4,3-6,3-10c0-2-9-20,1-17c4,1,6,3,8,6c1-1,3-1,4-2c-1-3-2-5-3-8c-1,0-1,0-4-1c0-1,0-1-1-7c4-3,7-4,8-9c-5,0-7,3-12,3c-2,0-17-9-19-10c-2-3-2-5-2-8c-5,1-7,2-11,4c-2,1-10-4-14-4c-1,10-9,19-20,15Z"],
      ["#235f1f", "M177,326c-4,0-11,2-15,0c0-9,14-12,21-10c4,1,6,2,10,2c8,1,17,0,24,2c5,2,10,6,15,8c5-5,6-6,13-7c3-8-3-8-9-8c0,1-2,6-2,6c-3,2-12,1-11-4c2-6,11-3,14-12c5,1,16,6,17,11c0,2-1,7-2,9c9,0,18,0,27,1c2-10,6-6,7-13c0-3-1-4,2-5c2,0,5,0,6,1c3,3,17,33,3,28c-8-3,1-14-8-17c-3,7-7,9,1,13c-1,5-1,5-2,7c6,1,8,1,8,8c-2,1-3,1-5,2c-2-2-3-3-5-4c-8-2-15,5-23,4c-4-1-6-6-9-8c-5-3-11,0-15-1c-6-1-5-6-12-5c0,2,0,4,0,6c2,1,5,1,7,2c0,2,0,5-1,6c-2,3-16,6-19,5c-2,0-4-1-6-1c-4-1-5,4-13,2c0-1-1-3-1-4c1,0,1,0,7-1c0-1-1-3-1-4c-3-1-5-1-8-2c0,2,1,4,1,6c-6,4-14-2-15-9c4-1,6-1,10,0c0-1,0-1,0-2c-5-2-10-1-15,0c-3,1-6,0-9,2c-8,3-14,9-23,10c-5,0-9-2-14-3c-7-1-6,1-14-2c-4-2-10-1-14-3c0-2,1-3,1-5c-1,0-3,0-4,0c0,2,1,5,0,6c-4,7-21,7-26,2c-4-5-1-7-9-9c1-7,6-6,6-18c5-2,8,0,11,4c10-1,6-8,7-14c1-3,2-7,3-11c4-1,11-2,13-5c4,1,8,4,12,5c2,1,6,3,2,5c-2,2-14-1-18-1c0,2,0,5,0,7c5,3,9,0,15,2c2,0,3,1,5,2c12,5,18,6,30,3c1-6,4-21,11-7c5,0,7-1,11-5c2,1,3,1,5,2c-1,13-19,7-19,13c1,12,16,21,22,8Zm-76,9c3,3,10,4,14,2c-2-8-8-4-14-2Z"],
      ["#f8f9f3", "M196,93c-2,0-5,0-7,0c-3,9-21,18-30,22c-4,1-13,2-17,0c-16-9,3-25,11-32c3-4,6-8,8-12c8-14,12-34,22-45c5-4,10-6,17-6c3,1,5,2,7,4c5,7,15,33,19,42c2,5,5,10,9,15c6,8,24,22,14,33c-3,4-4,3-8,2c-5-2-7-3-11-7c-2-3-5-6-7-9c-2-2-2-7-5-8c-3-1-17,15-22,1Z"],
      ["#7e0619", "M152,64c-1-4-3-11,2-14c1,0,3-1,3-1c1-2,0-7,2-9c4-4,6-1,9-9c1,0,2,0,3,0c-1-10-3-19,10-22c2,0,5,0,7,0c2-1,5-2,8-1c2,1,3,3,5,3c6,0,10-1,16,0c2,10,6,4,9,10c7,13,3,28,7,38c1,2,3,2,4,4c1,1,1,5,2,6c0,0,0,1,0,1c5,5,14-2,9,18c10,6,10,6,15,6c1,0,2,0,3,0c0,1,1,1,1,2c3,3,6,3,10,4c0,2,1,3,1,5c2,0,5,1,7,1c2,6,7,12,5,18c-3,12-43,4-51-1c2-8,10-5,12-13c2-10-10-19-16-27c-4-6-9-12-11-19c-3-7-15-37-19-40c-2-3-5-3-9-3c-15-3-26,33-32,45c-7,12-23,28-26,36c-3,8,5,8,1,17c-6,0-51-2-53-3c-3-2-3-5-3-8c0-3,0-3,3-5c4-2,2-5,5-8c3-3,18-2,21-1c4,1,8,7,12,7c0,0,0,0,1-3c-1-1-1-2-1-4c1-6,4-7,10-8c1-8,1-11,10-12c1-7,0-10,8-10Z"],
      ["#47943a", "M0,240c17,2,10-10,13-18c1-3,4-4,5-6c2-3,0-3,3-5c0-1,0-3,0-4c-3-1-7-1-10-2c1-4,1-7,2-11c-5-2-9-3-7-9c12,3,17-5,20-15c4,1,8,4,11,4c5,0,8-3,14-3c1,3,2,5,2,8c7,2,14,8,17,9c5,1,8-4,14-2c-1,9-8,5-7,16c3,0,8,4,8,7c0,1-2,3-2,4c-7,0-7-6-14-5c-1,9,4,13,3,17c0,4-5,7-3,12c3,8,19,9,8,20c-3,3-7,4-10,3c-7-1-11-6-15-11c-14,7-20,17-33,3c-1-1-3-4-5-4c-4-1-9,4-14,4c0-4,0-8,0-12Z"],
      ["#f8faf4", "M6,186c0,5,3,6,7,8c0,4,0,8-2,11c5,0,12,0,10,7c-1,0-1,0-2,0c-1,6-3,6-5,10c-2,7,3,11-3,17c-4,3-6,2-11,1c0-43,0-86,0-129c7,0,48,0,51,3c2,2,1,6-1,7c-3,3-9,4-13,5c0,0,0,0,1,3c5,0,24-2,26,0c5,3,5,13,5,17c0,5,2,19-3,22c-2,1-6,1-8,1c-3,1-5,2-7,3c-3,1-6,0-8,1c-2,0-2,2-3,2c-2,1-10-4-14-4c-1,10-9,19-20,15Z"],
      ["#175515", "M116,302c0-1-1-3-1-4c-6-2-10-4-16-5c0,0-2-1-2-1c-8-9,22-32,22-9c1,0,1,0,2,0c1,2,1,5,3,7c6,5,24,2,30-1c7-3,8-14,17-8c4,2,4,5,4,9c6,1,12,3,18,6c0,3,0,5,0,8c17,0,17,0,25-1c1-2,2-7,4-8c2-1,7-2,9-1c2,0,3,1,4,3c7,16-7,12-10,16c-1,1-1,3-1,4c4,2,6,2,10,2c1-2,1-5,2-6c2-2,8,0,9,1c8,8-6,8-8,11c-4,3-5,5-10,2c-3-2-6-5-9-6c-8-2-16-1-24-2c-10,0-28-7-32,7c5,0,10,0,15,0c-4,13-22,6-23-6c-1-13,19-1,19-15c-6-3-7,4-13,4c-4,0-3-5-10-6c0,3,0,9-2,12c-1,2-4,2-6,2c-13,3-18-3-30-6c-6-2-10,1-16-3c0-1,0-6,1-7c2-2,16,1,19,1Z"],
      ["#276622", "M230,139c4,5,2,10-5,10c0-1,0-3,0-4c-7-4-11-1-19-3c-6-2-10-7-17-7c0,1-1,3-1,4c2,1,3,2,5,3c0,1-1,3-1,4c-2,0-3,0-5,0c-1-2-1-3-2-5c-7,3-18,4-25,0c0-2,0-4,0-6c-9,1-9-3-10-11c-4-1-7-2-11-4c0-1,1-5,2-5c5-2,12,1,19-1c5-3,22-15,26-15c0-1,2-7,3-7c9-2,11,13,25,0c2-1,3-1,4-1c0,0,1,0,1,1c6,2,4,9,7,13c1,2,6,4,8,6c1,1,1,1,1,2c0,1,0,1,0,1c2,0,4,1,6,1c1,4,0,5-2,8c0,0,0,0,3,1c-1,2-1,3-4,3c1,4,3,10,6,12c-1,1-1,2-2,3c-3,0-6-1-9-1c0-1,0-1,0-2c-1,0-2,0-3,0Z"],
      ["#134811", "M68,318c0,12-6,13-6,18c10,2,15,15-3,14c-5,16-46,15-47-2c-1,0-3,0-4,0c-1,4-4,7-8,7c0-16,0-33,0-49c4,0,4,4,10,4c7,0,14-14,20-4c1,2,2,4,2,6c6,0,14,1,20-1c5-2,8-8,12-8c9,0,10,11,21,7c5,7-6,19-9,9c-3,0-5-1-8-1Z"],
      ["#f7f8f1", "M283,238c0-3,0-5,0-8c-8-4-14-13-15-22c8-3,14-3,18-12c3,0,5,0,6,3c2,4-1,9-1,12c0,9,6,11,8,18c2,6,1,13,2,20c16,1,15,6,10,18c-3,5,1,9-6,11c-12,3-19-6-29-5c-1,2-2,4-3,5c-1,1-3,2-4,2c-6,1-6-2-10-5c-5-3-9-5-10-13c0-6,9-9,8-13c-2-8-17-11-12-24c1-3,2-5,4-6c7-2,20,7,25,12c1,2,3,6,4,7c1,1,4,0,5,0Z"],
      ["#144513", "M291,285c4,10,15,23-4,22c0,2,0,7-1,8c-1,1-3,1-4,2c-1,1-1,6-3,7c-2,2-24,0-27-1c0-3,2-8,1-10c-2-5-12-8-16-10c-2-2-3-7-5-8c-2-1-8,0-11,0c0,2-1,8-3,9c-3,2-15,3-19,3c-2-1-5-2-6-3c-8-9,15-12,20-14c0,0,2-1,2-1c3-3,2-7,7-9c0,0,2,0,2,0c4,0,8,7,10,10c5,0,10-1,15-1c7,0,5,2,13,0c0-2,0-3,0-5c-1,0-2-1-3-1c2-2,3-3,5-5c0,0,1,0,1,0c5,3,8-3,11-5c5-4,10,3,14,3c5,1,11,1,16,2c0-1,1-2,1-3c1,0,1,0,6-1c0,1,0,1,2,4c-7,10-12,12-24,7Z"],
      ["#296923", "M55,277c-1,0-4,0-5,1c-2,1-3,11-8,6c-1-1-1-1-1-2c1-6,4-8,2-14c-6,1-7,0-12-1c-1,0-4,1-5,1c-3,0-4-2-7-2c1,11-1,6-6,12c-1,1-1,7-1,9c-1,0-1,0-5,2c-13-11,4-15,4-28c-4,0-7,0-11,0c0-3,0-6,0-9c3-1,12-5,14-5c12,1,4,23,37,1c6,5,18,18,26,8c2-2,1-6,3-8c2-2,6-4,9-7c17,11,23-35,32-21c5-1,7-4,10-7c4,2,5,5,8,7c-1,3-1,3-4,5c0,3,1,6,1,9c8,3,14,4,7,14c-5-2-7-5-9-10c-3,0-6,1-9,1c1-5,3-11-2-15c-5,5-9,11-2,16c-1,2-1,3-2,5c-3,0-5-1-8-1c-1,4-2,6-5,8c-9-4-10,1-15,5c-2,2-5,2-7,4c-3,3-3,5-7,7c-5,3-10,1-15,3c-6,2,8,14-7,14c-1-3-1-5,0-8Z"],
      ["#f7f8f2", "M137,119c37,10-8,25,1,34c1,1,6,1,7,0c4-4,0-9,9-9c4,0,4,1,6,4c4,6-1,12-4,18c-1,0-1,1-2,2c10,9,10,18-1,27c-3,3-6,3-8,7c-8-1-9-2-10-10c-8-1-17,13-16-7c-3,0-6,0-9,0c0,1,0,1,0,2c-2,0-3-1-5-1c0-1,0-1-2-7c11-4,2-22,21-16c1-4,3-9,3-13c0-13-6-18,10-22c0-3,0-6,0-9Z"],
      ["#f0eae3", "M0,181c0-23,0-47,0-70c7,0,48,0,51,3c2,2,1,6-1,7c-3,3-9,4-13,5c4,12-4,24-6,36c-2,1-5,1-7,2c0,1,0,1,0,2c-14,4-3,11-24,15Z"],
      ["#407838", "M22,211c0-1-1-3-1-4c-3-1-7-1-10-2c1-4,1-7,2-11c-5-2-9-3-7-9c12,3,17-5,20-15c4,1,8,4,11,4c5,0,8-3,14-3c1,3,2,5,2,8c7,2,14,8,17,9c5,1,8-4,14-2c-1,9-8,5-7,16c3,0,8,4,8,7c0,1-2,3-2,4c-6,0-5-4-10-5c-5-1-5,3-10,3c-7,0-9-5-13-6c-7-2-10,3-16,5c-4,1-7-2-12,1Z"],
      ["#f5f6ef", "M230,139c1,0,2,0,3,0c0,1,0,1,0,2c3,0,6,0,9,0c0-5-3-9-4-14c1-1,3-2,4-3c9,4,17,1,24,5c0,0,1,0,1,0c0,1,0,4,0,5c-1,3-6,3-8,4c-4,0-6,3-9,3c2,5,12,5,15,13c1,4-2,8-1,11c1,4,5,3,5,8c5,0,13,0,17,2c12,6-5,21-13,21c-4,0-6-3-9-4c-5-3-11,0-17-4c-16-9-2-11-6-22c-1-3-5-5-6-9c-3-5-3-12-5-18Z"],
      ["#2b6d25", "M194,230c-3,1-4,2-5,5c1,0,5,1,6,2c5,6-3,21-9,7c-7,1-14,8-20,5c1-17,20-3,14-22c-1,0-1,0-2,0c1-10,16-13,16-2c15,0,35,9,41-11c3,0,5,0,8,0c0,0,0,0,1,2c-3,3-5,5-9,7c1,5,2,14,5,18c2,2,6,5,6,9c0,3-2,4-2,7c2,0,5,0,7,0c-2,8,3,9,3,16c15,3,10,11-3,10c-2-3-4-5-6-8c0-1-7-17-7-17c-5,0-11,0-16,1c-3-5-3-5-3-7c-5,0-13,1-13-6c3-2,8-2,12-2c0-1,0-1,0-2c-7-2-23-3-24-12Z"],
      ["#195616", "M116,302c0-1-1-3-1-4c-6-2-10-4-16-5c0,0-2-1-2-1c-8-9,22-32,22-9c1,0,1,0,2,0c1,2,1,5,3,7c6,5,26,2,32-2c3-2,5-7,8-8c10-4,12,8,9,14c-3,0-14,0-16,2c-1,1-2,6-2,7c-2,0-3,0-5,0c0,3,0,9-2,12c-1,2-4,2-6,2c-13,3-18-3-30-6c-6-2-10,1-16-3c0-1,0-6,1-7c2-2,16,1,19,1Z"],
      ["#66ab45", "M239,123c0,0,0,0,3,1c0,0,0,0-2,3c-3-1-2-1-4-3c-1-1-8-1-9,0c-5,4,2,9-9,9c-5,0-10,0-14-1c-4-2-10-10-14-7c-2,1-3,4-5,6c-8,4-17,4-22-3c-1-1-2-3-2-5c1-3,22-8,25-11c2-2,2-7,3-9c7-1,9,0,13,5c6-2,18-3,21-7c2,1,3,1,3,4c4,1,9,5,9,9c1,0,1,0,6,1c1,4,0,5-2,8Z"],
      ["#56050a", "M0,88c4,1,5,1,6,5c9,0,23-9,27,3c6-3,10,0,16-1c6-1,13-7,18-4c2,2,5,6,7,8c4,4,5,6,4,11c-1,2-2,5-4,6c-5,1-64-4-74-5c0-8,0-15,0-23Z"],
      ["#f1ede5", "M200,21c3,0,5,1,7,3c6,7,16,36,20,45c1,1,1,1,1,2c0,0,1,1,1,1c0,1,1,1,1,2c0,0,1,1,1,1c6,10,29,28,18,40c-2,2-3,2-5,2c-4-1-7-2-10-4c-8-8-16-18-17-29c-1,0-1,0-2,0c-3-10-5-7-8-14c-2-4-4-18-2-21c2-2,4-3,6-4c-1-7-3-5-5-10c0-1,0-3,0-4c-1-4-4-7-6-10Z"],
      ["#164913", "M101,335c6-3,12-6,14,2c-4,2-11,1-14-2Zm88,6c-3,0-7-1-10-1c1,5,5,8,9,11c0,1,0,1,0,2c-2,4-5,5-9,3c-4-2-8-9-12-9c-1,0-2,1-3,1c-6,2-8,7-15,9c-8,1-22,1-30,0c-4-1-6-3-10-3c-3,0-6-1-9,0c-3,1-6,2-8,3c-9,2-29,3-22-11c5,0,5,1,9,2c2,1,14-2,15-4c4-5-4-8,7-8c-1,2-1,4-2,6c4,0,9,1,13,2c2,1,4,3,6,3c2,1,5-1,7-1c8,0,13,4,20,2c8-2,12-6,18-9c4-2,7-1,10-2c5-1,9-2,14,1c1,0,2,2,2,3Z"],
      ["#245f1f", "M44,341c5-2,9-4,14-2c0,11-9,7-15,14c-5-1-5-4-5-9c-6-1-10-15-15-11c-2,1-2,3-1,5c3,6,11,1,14,11c-1,1-3,3-4,4c-9-4-20-8-17-20c1-6,4-6,9-6c0-1-1-3-1-4c-11-3-11,7-13,15c-1,0-3,1-4,1c-3-4-1-3-1-7c-1-3-4-5-4-7c1-8,21-11,28-10c1,3,2,6,3,9c1-1,4-3,5-3c1,0,22-2,24-2c2,8,0,7-6,11c-1,0-1,3-2,4c-3,4-7-1-9,7Z"],
      ["#56040a", "M139,119c-16-1-32-2-48-2c-4,0-7-1-8-6c-2-7,2-5,5-9c1-2,2-5,3-7c3-3,19-2,22-1c3,2,6,6,9,7c3,1,6-6,10-5c7,2,4,7,5,11c1,2,4,5,4,7c0,1-2,4-2,5Z"],
      ["#1e4e1c", "M243,215c-6,0-13,0-10-9c5-14,10-2,18,1c5,2,10,1,15,0c2,4,11,20,14,21c4,2,7,11,1,11c-2,0-4,0-5-1c-2-2-2-5-4-7c-5-6-16-11-23-12c0,1-1,2-1,3c-1,0-1,0-2,0c-4,18,9,17,11,26c2,5-8,11-13,10c-2-5,2-7,1-10c-1-2-5-6-7-8c-1-3-1-6-2-9c-1-2-2-4-2-6c1-4,7-5,9-10Z"],
      ["#f0f8e3", "M6,186c0,5,3,6,7,8c0,4,0,8-2,11c5,0,12,0,10,7c-1,0-1,0-2,0c-1,6-3,6-5,10c-2,7,3,11-3,17c-4,3-6,2-11,1c0-20,0-39,0-59c3-1,12-4,14-6c1-2,1-5,3-7c1-1,3-2,4-2c11,0,1,25-15,20Z"],
      ["#175515", "M284,282c-1,4-2,8-3,12c6,2,8,16,5,21c-1,1-3,1-4,2c-1,1-1,6-3,7c-3,2-11,0-15,0c-4,0-8,1-12-1c3-16-5-11-5-17c1,0,1,0,8-1c0-2,0-6,2-7c2-2,10-3,13-6c4-3,9-10,14-10Z"],
      ["#43833a", "M161,135c0,2-1,4-1,6c7,1,6,2,8,8c4,9,1,10,1,19c0,4,3,10,3,15c0,2-4,5-5,7c-1,3-1,6-2,9c-1,2-9,7-11,8c-1,0-8-2-9-2c1-16,29-17,8-37c6-8,13-23-3-24c-2,4-3,9-8,10c-2,1-3,1-4,0c-6-5,9-18,12-23c4,2,7,3,11,4Z"],
      ["#5c9055", "M39,291c-3,0-6-1-9-1c-2,6-9,4-15,7c-5,2-8,9-15,9c0-15,0-30,0-45c31-4-8,17,7,26c1,1,2,1,4,0c0-15,7-6,7-21c0,0,15,0,15,0c1,0,3,2,3,3c-2,2-1,13-1,16c1,1,3,1,4,2c0,1,0,3,0,4Z"],
      ["#175215", "M19,266c1,11-1,6-6,12c-1,1-1,7-1,9c-2,1-3,1-5,2c-13-11,4-15,4-28c-4,0-7,0-11,0c0-3,0-6,0-9c2-1,14-5,14-5c4,1,5,4,8,7c9,9,21,0,29-6c16,16,7,14-8,17c0,7-20,1-24,1Z"],
      ["#3c7d35", "M160,123c0-1,0-2,0-3c-12-1-5,8-21,0c0-1,1-5,2-5c5-2,12,1,19-1c5-3,22-15,26-15c0-1,2-7,3-7c6-1,8,5,15,5c1,0,4,0,5,0c3-1,11-12,13-1c1,2,2,6,0,8c-3,3-15,4-20,5c-4-5-7-6-13-6c0,3,0,8-2,10c-3,2-23,9-27,10Z"],
      ["#144612", "M2,323c2,6,8,14-2,14c0-10,0-21,0-31c4,0,4,4,10,4c7,0,14-14,20-4c1,2,2,4,2,6c8,0,21,2,26-5c7-11,20,2,10,8c-5,3-13,6-19,7c-4,0-8-1-12,0c-1,1-2,2-3,3c-5-2-4-5-5-9c-12-2-17,3-27,7Z"],
      ["#256020", "M55,277c-1,0-4,0-5,1c-3,2-3,11-8,6c-1-1-1-3-1-5c2-7,3-6,2-14c7-3,7-3,11-3c1,0,2,0,3,0c2-2,2-2,3-5c22,9,13-10,26-12c2-1,4,0,6,1c2,3,5,8,0,10c-2,2-6,3-8,5c-5,5-6,9-15,10c-2,0-5-1-7,0c-6,2,8,14-7,14c-1-3-1-5,0-8Z"],
      ["#174814", "M317,350c-2-5-2-8-8-8c0,2-1,4-1,6c-12,4-11-4-14-8c-1-1-5-2-6-2c0-2,1-5,1-7c-2-1-3-2-5-3c1-4,2-9,5-10c8-4,4,14,8,16c1,0,4,0,5,0c4-12-15-21-4-32c6,5,24,36,23,43c0,3-2,4-4,5Z"],
      ["#f1f8e4", "M284,237c0-1,0-6-1-7c-1-1-4-2-5-3c-5-5-9-12-10-19c8-3,14-3,18-12c3,0,5,0,6,3c1,1,1,1,1,2c0,5-3,8-2,14c3,12,10,9,9,26c-5,3-7-5-16-4Z"],
      ["#65a945", "M19,189c-3,2-5,4-8,5c-2-2-4-3-6-5c0-1,1-3,1-4c8,2,11-1,17-6c9,8,13,0,20,1c5,1,6,4,9,6c3,3,10,5,14,6c-1,5-4,11-10,9c-4-1-5-8-10-8c-5,0-4,7-9,7c-8,2-18-2-18-11Z"],
      ["#790417", "M33,96c6-3,10,0,16-1c11-1,13-10,22,1c2,2,4,4,4,7c-11,1-42,2-52,0c-2,0-3-2-4-2c-2,0-6,2-8,1c-2-1-4-6-5-8c4-2,19-6,23-4c2,1,3,4,4,6Z"],
      ["#54060a", "M252,109c2,2,5,7,7,8c3,2,44-5,29,10c-4,5-13,3-19,3c-10,0-21-2-30-7c2-7,9-7,13-14Z"],
      ["#f7f8f2", "M0,111c6,0,49,0,51,3c7,8-13,14-19,10c-1,0-2,2-3,2c-2,0-7-2-9-2c-7-2-14,0-20-2c0-4,0-7,0-11Z"],
      ["#124410", "M277,352c-5,9-23,5-18-3c1-2,12-4,15-4c16-5,9,0,18,2c2,0,3-1,5-1c3,0,6,2,10,2c1-2,1-4,2-6c7-1,12,7,7,12c-8,8-31,2-39-2Z"],
      ["#f0efe3", "M285,263c-5,1-11,4-16,2c0-11,20-13,23-5c0,1,0,5,0,6c-1,0-3,1-4,1c0,1,0,1,3,7c2,0,3-1,5-1c2-9-2-18,10-17c0-2-2-5,0-7c12,4,8,10,5,18c-2,3,0,6-3,9c-5,6-20,1-25-3c2-4,2-6,2-10Z"],
      ["#377530", "M285,191c2,9-5,19-15,17c-4-1-5-4-7-6c-5-3-11-2-16-4c-4-1-10-7-15-9c0-2,0-3,0-5c2-1,4-2,6-3c5,4,11,9,18,9c2,0,5,0,7,1c4,1,5,4,9,4c5,0,8-4,13-4Z"],
      ["#175415", "M44,341c0-1,0-4,1-5c2-2,5-2,7-3c4-2,2-5,8-6c1-3,0-7,0-9c1-2,9-5,12-10c5,2,8,3,13,2c5,7-6,19-9,9c-3,0-5-1-8-1c0,12-6,13-6,18c10,2,15,15-3,14c0,1-1,2-1,3c-1,0-1,0-2,0c-3-6-2-7,2-11c0,0,0,0-1-3c-4,1-9,1-13,2Z"],
      ["#114510", "M189,341c-3,0-7-1-10-1c1,5,5,8,9,11c0,0,0,1,0,1c-5,15-15-4-21-5c-6,0-28,23-28,2c10-2,45-23,50-8Z"],
      ["#0b3f0c", "M130,302c0-2,1-8,3-9c2-1,15-1,19-3c5-2,9-10,13-11c2,0,7,2,8,4c1,1,2,4,2,6c0,8-13,4-18,7c0,0-2,7-2,7c-9,2-16,3-25-1Z"],
      ["#0b3f0c", "M221,295c0,2-1,8-3,9c-3,2-25,6-26-2c-2-11,17-8,23-13c3-3,2-8,8-9c0,0,1,0,1,0c3,0,7,5,8,7c2,2,2,4,1,6c-2,2-9,2-12,2Z"],
      ["#f0f7e2", "M137,119c31,8,5,18,0,29c0,1,1,6,1,8c-3,0-7-1-10-2c-3-6-3-13-2-20c3-4,6-5,11-6c0-3,0-6,0-9Z"],
      ["#43843a", "M192,287c6-1,17-10,22-4c1,1,1,3,0,5c-2,5-18,9-23,8c-3-1-5-2-7-3c-3-2-7-1-9-4c-3-2-5-23,4-17c3,2,4,5,6,7c2,3,5,5,7,8Z"],
      ["#2a6c25", "M188,128c2,5,2,6,0,11c2,1,3,2,5,3c0,1-1,3-1,4c-2,0-3,0-5,0c-1-2-1-3-2-5c-7,3-18,4-25,0c0-2,0-4,0-6c-8,1-10-3-10-10c0-2,1-4,3-5c7-5,11,9,15,12c1,1,1,1,1,1c3,1,11-1,14-2c2-1,3-2,5-3Z"],
      ["#2a6b24", "M22,211c0-1-1-3-1-4c-3-1-7-1-10-2c0-6-1-16,8-16c1,3,3,6,5,8c3,2,12,4,15,2c1-1,4-7,5-7c4-1,12,4,9,9c-2,5-7,3-11,5c-3,1-5,3-8,4c-4,1-6-2-12,1Z"],
      ["#44853b", "M68,210c1,5,4,10,4,14c0,4-2,4-3,7c-3,7,7,13,11,17c0,1-1,2-1,3c-3,0-8,1-11,0c-15-5-9-29-7-40c3-1,3-1,7-1Z"],
      ["#f2f8e6", "M153,168c21,17,0,22-8,34c-9-1-13-6-6-13c1-1,1-5,2-7c4-5,11-3,12-14Z"],
      ["#e2eed2", "M291,285c3,0,3,0,15,2c2,10,14,3,13,16c0,7-7,8-12,12c-5-7-16-21-16-30Z"],
      ["#175015", "M227,358c7-5,6-8,7-16c-5-1-8,0-8-5c0-10,11,1,14,1c4,1,9,0,13,0c2,5,5,3,7,7c2,3-3,8,2,10c3,1,6,1,9,2c-6,6-18-2-20-9c-2,0-8-1-9,0c-5,3-5,13-15,10Z"],
      ["#175115", "M243,212c5,2,7,5,5,10c-1,0-1,0-2,0c-4,18,9,17,11,26c2,5-8,11-13,10c-2-5,2-7,1-10c-1-2-5-6-7-8c-1-3-1-6-2-9c-1-2-2-4-2-6c2-6,9-4,9-13Z"],
      ["#f3fbe9", "M263,271c-1-3-4-8-2-11c5,0,7,0,9,5c5-1,10-2,15-2c1,2,1,3,2,5c-4,4-6,6-11,5c-2,4-6,9-11,7c-2-1-4-4-6-5c-1-1-3-1-4-2c-6-4-7-13-3-18c2-2,4-4,6-4c0,3,0,6-1,9c0,2-2,3-2,4c-2,5,4,7,8,7Z"],
      ["#790417", "M88,104c1-2,1-6,3-8c2-2,6-3,8-3c14-1,19,4,28,13c0,0-1,3-1,3c-2,2-34-3-38-5Z"],
      ["#2c6926", "M202,109c-5-6-18-6-17-10c1-7,5-8,11-6c0,0,2,3,2,3c1,1,9,2,11,1c3-1,5-7,9-6c6,2,7,12,2,14c-6,2-12,2-18,4Z"],
      ["#44853b", "M232,184c1-3,2-4,5-5c-2-6-11-8-12-12c-1-3,2-6-1-9c-2-3-7-3-7-7c5-2,10-3,15-6c2,3,2,3,2,7c1,5,4,10,8,14c0,6-1,11-4,16c-3,1-3,1-6,2Z"],
      ["#0b3f0c", "M2,323c2,6,8,14-2,14c0-10,0-21,0-31c4,0,4,4,10,4c8,0,14-15,21-2c1,2,2,6-1,7c-2,1-8,0-11,0c-6,2-12,6-17,8Z"],
      ["#e1ecd2", "M250,141c0,2,2,7,1,8c-3,7-13-3-8-10c-2-3-7-8-5-12c2-5,12,0,16,0c2,1,12,0,13,2c3,6-4,8-8,9c-4,0-6,3-9,3Z"],
      ["#44853b", "M43,305c2-2,18-13,21-13c3,0,5,4,8,5c4,2,12-1,9,7c-4,10-12-1-17-1c-6,0-9,12-16,10c-2-1-5-6-5-8Z"],
      ["#4c763e", "M123,198c1-3,2-4,4-5c4-2,9-4,9,2c0,2-2,12-5,13c-1,1-5,0-7,0c-4,0-20,3-22-5c-1-5,2-9,7-7c1,0,1,2,2,2c3,1,9,0,12,0Z"],
      ["#2c7026", "M55,277c-1,0-4,0-5,1c-3,2-3,11-8,6c-1-1-1-3-1-5c2-7,3-6,2-14c6-3,16-6,19,3c1,2-1,7-1,9c0,2,1,5,1,7c0,1-6,1-7,1c-1-3-1-5,0-8Z"],
      ["#f1f4e4", "M282,174c18,4,0,27-15,20c0-5,4-5,5-9c-1,0-3-1-4-1c0-2,1-5,1-7c7-2,7,3,14,1c0-1-1-3-1-4Z"],
      ["#44853b", "M152,285c0,2-1,5-2,6c-4,5-30,3-29-6c0-3,2-5,5-6c1,0,3,0,5,1c1,1,2,3,4,3c7,2,8-9,17,2Z"],
      ["#164813", "M232,292c2-2,7-2,10-2c8-2,12-1,14,8c0,2,1,6,0,7c-2,5-22,2-24-13Z"],
      ["#538348", "M166,146c-5-1-11-1-16-2c-2,4-3,9-8,10c-2,1-3,1-4,0c-6-5,9-18,12-23c4,2,7,3,11,4c0,2-1,4-1,6c2,1,4,1,6,2c0,1,0,2,0,3Z"],
      ["#961125", "M211,10c1,0,1,0,6,1c2,10,5,4,9,9c5,9,5,19,6,29c-8,3-5-5-7-9c-1-2-3-3-4-5c-3-4-3-10-3-14c-8-3-7-3-7-11Z"],
      ["#144e12", "M9,338c2-9,2-20,14-16c0,2,1,3,1,5c-2,0-5,1-7,1c-3,8,1,20-9,20c-1,4-4,7-8,7c0-6,0-12,0-18c4,0,6,0,9,1Z"],
      ["#175715", "M288,338c0-2,1-5,1-7c-2-1-3-2-5-3c1-4,2-8,5-11c1,0,5,2,5,3c2,6-3,21,12,12c2,2,2,3,2,6c0,4,1,5-3,7c-12,6-6-3-13-6c-1,0-3-1-4-1Z"],
      ["#286722", "M199,130c4,1,25,2,19,11c-1,1-5,2-7,2c-6,0-10-3-15-6c-1-1-4-2-6-3c-9-8,9-16,9-4Z"],
      ["#32742b", "M51,171c7,15-4,10-9,10c-5,1-17,6-18-2c0-3,0-9,4-9c3,1,6,4,9,4c5,0,8-3,14-3Z"],
      ["#144912", "M135,198c2,1,2,1,10,4c0,1,0,2,0,3c-9,3,0,14-14,9c-2,3-6,8-10,6c-1,0-2-2-3-3c0-2,0-3,1-5c3-9,7-2,12-5c1-1,3-7,4-9Z"],
      ["#2c7026", "M86,245c1-1,1-3,2-4c9,5,12,0,17-7c6,5,11,3,16,6c-1,2-1,3-2,5c-3,0-5-1-8-1c-1,4-2,6-5,8c-4-2-7,0-10-1c-4-1-5-5-9-6c0,0-1,0-1,0Z"],
      ["#164813", "M107,294c-3-1-7-1-10-2c-6-17,26-29,21-7c-1,0-1,0-9,1c-1,3-1,5-2,8Z"],
      ["#175715", "M205,325c0,1,0,3,0,4c-1,0-2,1-3,1c0,1,1,3,1,4c7,1,12,0,12,9c-8,3-12-3-18-6c-2-1-6-1-7-3c-2-1-2-3-2-6c0-1,0-2,1-3c3-1,12,0,16,0Z"],
      ["#0b3f0c", "M307,348c1-2,1-4,2-6c3,0,6-1,7,3c7,13-19,17-24,10c-1-1-1-5-1-7c6-3,10,0,16,0Z"],
      ["#f1fbe4", "M145,164c1-3,1-4,3-7c-4-4-3-9,1-12c2-1,4-1,6-1c11,1,5,23-2,23c-2,0-6-2-8-3Z"],
      ["#f0eae3", "M69,140c17,1,6,8,7,18c1,4,4,5,4,9c-5,2-9,4-14,1c4-9,1-19,3-28Z"],
    ],
  },
  treesR: {
    x: 628, y: 574, k: 5,
    clip: "M21,243c0,2,0,5-2,7c-12,16,13,12,9,21c-3,9-22,28-13,38c1,1,1,1,2,2c2,1,3,1,5,2c1,0,3,0,4,0c2-1,5-2,7-2c6,0,12,2,18,1c4-1,5-4,9-4c10,1,19,10,28,10c11,0,19-8,29-9c7,0,13,6,20,5c5-1,7-6,12-5c2,0,4,1,6,2c5,5-3,13-6,19c-4,7,1,17,9,19c5,2,7,0,11,0c3,0,5,1,7,1c8-2,18-11,24-12c7-1,12,12,21,12c12,1,22-7,26-7c17,2,29,15,47,13c12-1,28-13,35-13c6,0,13,7,19,8c6,1,7-4,12-5c10-1,16,6,33,3c4-1,10-7,10-11c1-8-11-24-15-32c-2-4-4-10-7-14c-1-2-2-2-3-4c-2-13,17-6,18-17c0-1-2-3-2-4c-1-3-1-5-3-7c-10-11-12,3-19,6c-1,1-5,0-6,0c-6,0-7,3-11,5c-4,1-16-4-17-7c-1-4,1-8,5-8c3,0,3,4,8,3c4-1,8-5,12-6c1,0,4,0,5,0c2-1,8-7,8-10c0-2-3-4-5-6c-2-3-2-7-4-11c-3-5-12-11-13-16c-1-3,2-7,4-9c8-8,15,1,25-3c9-4,0-17-1-22c-3-14-1-4-6-11c-1-2-1-5-3-7c-6-6-11-2-17-6c5-21-15-12-21-22c-1-2-1-5,0-7c0-6,8-9,8-20c0-7,0-13-4-19c-1-2-3-3-4-5c-1-3,2-5,0-9c-4-6-6-2-7-11c-4-2-10-4-13-8c-2-4-1-8-1-11c-1-4-4-6-5-9c-1-3,0-6,0-10c-1-4-4-4-6-7c-1-1-1-4-2-5c-2-2-10-3-12-4c-10-2-11-3-21,2c-10,5-16,13-18,24c-3,1-8,2-10,5c-3,4,2,10,0,15c-3,7-6,5-10,10c-2,3,0,6-1,8c-1,2-5,3-7,5c-5,7-7,16-8,25c-1,8,10,4,7,14c-12,3-6,8-6,17c-2,1-6,2-8,4c-3,4-2,19-9,21c-9,3-19,3-28-1c-3-1-3-3-7-3c-4,0-9,5-13,0c-5-6,3-11,0-17c-2-7-10-11-13-18c-1-3,1-7,0-11c-2-4-5-5-7-8c0-2,0-4,0-5c-1-2-4-3-4-6c0-2,2-4,0-7c-1-2-4-3-6-5c-2-2-2-5-4-7c-4-5-12-9-20-8c-4,1-5,5-8,8c-3,2-8,2-11,4c0,4,1,13,0,16c0,1-2,1-2,2c-5,7-6,18-11,25c-2,2-4,3-6,5c-2,3-2,6-5,9c-2,3-6,2-8,4c-3,3-4,13-2,16c3,5,15,3,21,10c-1,1-3,6-3,7c1,7,11,9,5,24c-4,11-11-3-15-4c-2-1-6,1-8,1c-1,1-4,2-5,3c-1,1,0,4,0,5c0,3-2,6-1,9c2,4,8,4,9,9c0,0,0,2,0,2c0,3-11,15-13,18c-3,2-2,7-4,9c-2,2-5,2-8,2Z",
    p: [
      ["#1c5819", "M349,200c1,2,3,4,3,7c1,0,1,0,2,0c3,10,12,14,16,24c-1,0-1,0-2,0c0,1,0,1,0,2c-2-1-4-1-6-2c0-1,0-1,0-2c-16-4-6-18-33-16c-1,7,2,17,6,22c2,3,5,3,6,6c0,1,1,2,1,2c-1,3-6,7-9,8c1,5,7,12,7,16c3,1,7,3,10,4c5,1,9-6,14-7c9,0,24,17,29,0c11,14-7,16-17,16c0,2-1,5,0,6c1,1,4,4,6,6c4,6,6,13,10,19c5,9,17,22,9,33c-2,2-4,5-6,5c-5,2-18,2-23,0c-2-1-7-5-9-5c-4,0-6,8-15,7c0,0,0,0,0,0c-6,0-15-5-15-12c-10,1-6,1-11,7c-2,2-6,5-9,6c-14,7-37,6-50-3c-3-2-9-9-11-10c-4-1-13,9-18,11c-10,2-28,1-27-13c-3,0-5-1-8-1c-5,13-39,20-48,10c-8-9-1-23,6-30c1-1,3-1,3-2c4-8-6-10-11-10c-9,23-24,2-31,1c0,0-3,1-3,1c-1,0-2,4-4,5c-4,4-14,7-20,7c-18,0-21-13-32-14c-1,7-8,12-15,8c-3-2-1-4-7-6c-6,14-29,8-25-8c2-7,6-11,10-16c3-4,5-10,8-15c-5-8-15,3-14-14c13,4,15,0,25,1c3,0,7,4,10,3c4-2,8-6,11-9c-1-3-5-5-6-7c-3-6,10-14,9-23c-19-7-15,16-28,11c3-11,4-7,9-14c2-3,1-5,4-8c-5,0-10,0-14-2c0-2,0-4,0-6c9-3,24,1,29-10c2-4,0-9,2-13c4-5,9-8,10-15c-7,3-12-2-12-9c-7,2-14,1-20-1c-7-3-5-16,0-20c3-2,6-1,9-4c0,0,12-18,12-19c1-3,10-20,10-22c1-4-1-13,0-15c0-1,2-2,3-2c3-2,7-2,9-4c3-1,3-4,5-6c0,0,1,0,1,0c3-1,7,0,10,0c14,3,10,7,17,15c2,2,6,2,7,5c1,2-1,6-2,8c8,5,2,12,12,16c0,3-1,7-1,10c0,5,8,10,10,13c2,2,2,4,3,6c0,1,2,1,2,2c0,1-3,11-2,18c3,0,7,0,10,0c0-1,0-1,0-2c9,1,13,6,23,6c34,0,12-26,32-25c-1-4-3-8-3-12c0-6,9-6,11-10c14,1,33-7,44-17c2-2,3-7,6-7c5-1,10,6,17,5c6-1,7-7,15-5c0,3,1,7,1,10c9,3,14,17,23,14c5-1,7-11,5-16c-2-6-14-15-18-21c-9-13-13-28-21-42c-2-4-3-8-6-12c-2-2-5-5-9-5c-17-1-27,38-35,50c-5,8-11,13-17,20c-2,3-4,9-8,9c0,5,0,9,0,14c-9-2-7-5-5-12c1-2-1-6,0-9c1-2,3-2,4-4c1-2,2-6,3-9c1,0,1,0,7-1c-3-19,7-7,11-20c1-5-3-7-2-11c0-2,1-5,2-6c2-2,8-4,11-5c-1-4,2-12,5-15c15-10,18-15,37-8c2,0,6,0,8,2c2,2,2,5,3,7c1,2,4,1,5,4c2,4,0,9,1,12c1,4,4,5,5,9c0,3-1,7,0,10c5,11,14,0,14,17c12,1,5,8,7,14c2,2,5,3,6,6c2,4,2,26-1,29c-1,1-4,2-6,2c3,26,9,9,22,23c3,4-2,8,0,12c5,0,15-1,18,5c1,2,0,5,1,6c1,2,5,2,6,5c1,3,0,6,1,8c0,1,3,1,3,2c4,6,3,17-4,20c-4,2-11-1-15-1c-6,0-12,4-18,2Z"],
      ["#2c6c27", "M349,200c1,2,3,4,3,7c1,0,1,0,2,0c3,10,12,14,16,24c-1,0-1,0-2,0c0,1,0,1,0,2c-2-1-4-1-6-2c0-1,0-1,0-2c-2-1-20-15-21-17c-1-2,0-8,1-10c-9,1-18-10-22-9c0,0-10,14-18,17c-1,1-5,0-6,0c-15,1-20-11-25-12c-12,0-17,23-38,12c-3-2-8-4-9-6c-3-2-4-5-7-7c-5,6-8,2-12,6c-3,2-2,5-4,7c-1,1-3,3-5,4c-4,5-8,12-11,17c-1,3-3,8-6,10c0,1-5,3-6,2c-8-6-11-24-21-27c0-3,0-5,0-8c-23-12-13,7-26,8c-15,1-18-10-22-10c-3,0-10,10-20,9c-13,0-12-19-22-8c-2,2-3,4-2,8c-12,4-14,17-23,14c3-11,4-7,9-14c2-3,1-5,4-8c-5,0-10,0-14-2c0-2,0-4,0-6c9-3,24,1,29-10c2-4,0-9,2-13c4-5,9-8,10-15c-7,3-12-2-12-9c-7,2-14,1-20-1c-7-3-5-16,0-20c3-2,6-1,9-4c0,0,12-18,12-19c1-3,10-20,10-22c1-4-1-13,0-15c0-1,2-2,3-2c3-2,7-2,9-4c3-1,3-4,5-6c0,0,1,0,1,0c3-1,7,0,10,0c14,3,10,7,17,15c2,2,6,2,7,5c1,2-1,6-2,8c8,5,2,12,12,16c0,3-1,7-1,10c0,5,8,10,10,13c2,2,2,4,3,6c0,1,2,1,2,2c0,1-3,11-2,18c3,0,7,0,10,0c0-1,0-1,0-2c9,1,13,6,23,6c34,0,12-26,32-25c-1-4-3-8-3-12c0-6,9-6,11-10c14,1,33-7,44-17c2-2,3-7,6-7c5-1,10,6,17,5c6-1,7-7,15-5c0,3,1,7,1,10c9,3,14,17,23,14c5-1,7-11,5-16c-2-6-14-15-18-21c-9-13-13-28-21-42c-2-4-3-8-6-12c-2-2-5-5-9-5c-17-1-27,38-35,50c-5,8-11,13-17,20c-2,3-4,9-8,9c0,5,0,9,0,14c-9-2-7-5-5-12c1-2-1-6,0-9c1-2,3-2,4-4c1-2,2-6,3-9c1,0,1,0,7-1c-3-19,7-7,11-20c1-5-3-7-2-11c0-2,1-5,2-6c2-2,8-4,11-5c-1-4,2-12,5-15c15-10,18-15,37-8c2,0,6,0,8,2c2,2,2,5,3,7c1,2,4,1,5,4c2,4,0,9,1,12c1,4,4,5,5,9c0,3-1,7,0,10c5,11,14,0,14,17c12,1,5,8,7,14c2,2,5,3,6,6c2,4,2,26-1,29c-1,1-4,2-6,2c3,26,9,9,22,23c3,4-2,8,0,12c5,0,15-1,18,5c1,2,0,5,1,6c1,2,5,2,6,5c1,3,0,6,1,8c0,1,3,1,3,2c4,6,3,17-4,20c-4,2-11-1-15-1c-6,0-12,4-18,2Z"],
      ["#2e742a", "M224,223c5-3,15-1,21-1c2,0,3-1,5-2c1,0,6,2,8,2c1-3,3-9,6-10c7-2,12,1,18,4c3,2,9,2,12,3c7,0,14-5,20-2c7,3,5,12,9,17c2,2,4,1,5,4c1,4,1,9,1,13c-3,1-5,3-8,4c0,1,0,3,0,4c12,5,6,17,27,17c0,2,0,3,0,5c-9,3-28,8-36-1c-1-2-3-6-4-7c-1,0-4,0-5,0c-3,13-12,15-24,15c-4,0-6,2-10,0c-7-3-13-15-21-15c-5,0-6,17-33,12c-4-1-11-3-11-8c-1,0-1,0-2,0c-2-4-3-7-4-11c-4-1-8,1-11,3c-2,2-6,24-13,11c-2-3-2-6-2-9c-3,0-10,3-12,1c-5-5,4-11,5-16c-23-3-6,10-18,12c-2,0-3-1-5-1c-2,0-4,2-6,2c-7-1-11-9-16-10c-2,0-14,10-22,11c-7,2-9-8-16-9c-9-2-13,7-27,6c-2-4-4-6-7-9c6-2,10-6,14-10c-1-3-5-5-6-7c-3-6,10-14,9-23c-1-1-4-1-5-2c-4-4,2-13,6-14c6-1,7,6,9,9c9,11,25-5,28-5c4-1,8,8,14,9c0,0,2,0,2,0c2,0,11,0,13-2c2-2,1-6,4-8c8-7,17,1,16,10c0,0,0,1,0,1c9,1,18,25,21,26c1,1,5,0,6,0c2-5,16-31,20-32c1-1,7,2,8,3c9-9,20-9,19,6c-1,0-1,0-2,0c0,1,0,3,0,4Z"],
      ["#2c6d28", "M50,207c-5,0-10,0-14-2c0-2,0-4,0-6c9-3,24,1,29-10c2-4,0-9,2-13c4-5,9-8,10-15c-10,4-14-7-11-15c-12-9-6-13,1-22c10-12,19-41,25-47c8-8,19,9,22,16c3,8,7,16,12,23c4,7,13,11,14,20c2,11-6,7-10,13c-2,2,0,10,3,11c3,1,6,1,9,2c9,0,46,7,51,6c4-1,6-4,9-6c4-4,25-23,28-24c3-2,7-1,10,0c12,4-1,19-3,27c24,3-1,27-15,29c-2-3-3-5-3-9c-12,4-20,11-32,3c-3,14,8,12,18,12c-2,3-2,7-4,10c-1,2-4,3-6,6c-5,6-10,14-13,22c-1,2-6,7-9,5c-8-6-11-24-21-27c0-3,0-5,0-8c-23-12-13,7-26,8c-15,1-18-10-22-10c-3,0-10,10-20,9c-13,0-12-19-22-8c-2,2-3,4-2,8c-12,4-14,17-23,14c3-11,4-7,9-14c2-3,1-5,4-8Z"],
      ["#1a5518", "M16,253c12,4,22-1,28,2c7,2,9,12,16,12c8,0,15-10,24-7c6,2,6,10,14,9c8-1,17-11,22-11c6,0,10,10,16,10c2,0,5-2,8-2c2,0,4,2,6,0c2-3-1-20,15-10c-1,5-3,5-5,9c-1,2,1,6,0,8c-2,2-4,2-6,3c0,1,0,1,0,2c0,0,0,1,1,1c0,1,0,1,1,2c3,1,24,14,14,16c-1,0-2,0-3,0c-5-1-3-9-11-9c0,3,1,5,1,8c9,2,19,14,13,23c-1,2-6,4-7,6c-1,2,0,4,0,6c-1,2-7,5-3,8c1,0,3,1,4,1c3,0,4-2,7-4c3-1,7,0,10-1c6-1,18-11,18,1c0,2-1,3-2,4c-9,9-39,17-47,4c-11-14,11-26,10-34c0-6-6-6-11-6c-9,23-24,2-31,1c0,0-3,1-3,1c-1,1-2,4-4,5c-4,4-14,7-20,7c-18,0-21-13-32-14c-1,7-8,12-15,8c-3-2-1-4-7-6c-6,14-29,8-25-8c2-7,6-11,10-16c3-4,5-10,8-15c-5-8-15,3-14-14Z"],
      ["#499838", "M349,200c1,2,3,4,3,7c1,0,1,0,2,0c3,10,12,14,16,24c-1,0-1,0-2,0c0,1,0,1,0,2c-1,0-1,0-6-2c0-1,0-1,0-2c-2-1-20-15-21-17c-1-2,0-8,1-10c-9,1-18-10-22-9c-1,0-10,14-18,17c-1,0-2,0-3,0c-19,2-22-11-28-12c-10,0-15,17-31,14c-6-1-10-5-16-7c0-2,1-5,1-7c5-2,10,0,15,0c0-8,6-5,9-10c1-2,1-6,2-7c1-1,4-2,6-3c-1-4-4-6-5-10c-4-9-2-19,8-21c0-1,0-3-1-4c0-1-4-1-5-2c-4-2-6-7-11-9c0-1,1-3,1-4c8,1,12,7,22,5c6-2,7-8,14-6c0,1,0,3,0,4c8,0,24-2,26,9c12-1,7-7,12-8c2,0,7,2,8,4c12,9,21,22,33,31c3,1,6,3,7,5c4,5,4,16-4,16c2,3,3,6,3,10c-5,1-11,4-16,2Z"],
      ["#1c441a", "M393,264c11,14-7,16-17,16c-1,7,3,8,7,14c3,5,6,12,9,17c6,11,18,23,8,34c-6,7-15,6-23,5c-5-1-10-6-14-6c-4,0-11,14-21,5c-1-1-1-2-1-3c1-5,4-5,8-5c8,1,6-8,12-9c4-1,5,2,8,4c3,1,9,0,13,0c0,1,1,3,1,4c3,0,6,1,9,1c0-3-3-18-4-20c-1-1-3-1-4-3c-2-2-2-4-3-7c-1-2-3-3-4-5c-1-2-1-4-2-6c-1-1-2-2-3-3c-1-1,0-5-1-6c-1-1-3-1-4-2c-2-1-3-5-4-7c-6,2-7,3-8,9c-4,0-11-1-14,1c-3,1-4,5-7,6c-5,1-20-7-23-11c-16,6-15,12-35,11c-4,0-9,0-13-1c-5-2-5-9-10-10c-6-1-35,23-35,5c-11,1-19,1-22-11c-7,1-10,7-15,0c3-4,2-9,4-10c1-2,4-4,6-5c10-4,10,4,11,11c4,0,4,4,8,6c5,2,18,2,24,1c10-2,8-13,15-12c9,1,12,11,20,15c6,3,25-1,30-6c2-2,3-6,4-9c8-1,7,4,11,9c6,7,26,2,33,0c0-2,1-3,1-5c-5,1-14-1-18-5c-1-2-2-5-4-7c-1-3-7-6-6-9c1-2,7-3,9-4c0-4,0-9-2-13c0,0,0,0,0,0c-1-2-4-2-5-4c-3-4-3-11-6-15c-2-2-7-2-9-2c-4,1-7,3-11,3c-9-1-13-5-21-7c-4-1-9,0-13,0c-1,2-1,8-3,9c-4,3-4,0-6-1c0,0-1,0-1,0c-10,2-18,2-28,2c0-1,0-3,0-4c1,0,1,0,2,0c0-6-4-15-12-11c-4,2-5,9-10,5c-2-1-3-2-3-3c0-2,0-5,1-7c3-4,11-2,15-7c2,2,5,4,7,6c0,1,1,2,1,3c1,2,12,5,15,6c2,0,7,1,10,0c4-1,27-24,27-8c4,2,7,5,12,6c21,6,27-16,30-17c3-1,16,9,23,10c0,3-1,7-1,10c-10,1-10,1-12,1c-1,7,2,17,6,22c2,3,5,3,6,6c0,1,1,2,1,2c-1,3-6,7-9,8c1,5,7,12,7,16c3,1,7,3,10,4c5,1,9-6,14-7c9,0,24,17,29,0Z"],
      ["#f5faf2", "M136,168c0-2-1-4-1-6c15-4,45,8,58,6c9-1,29-27,37-30c3-2,7-1,10,0c2,0,6,3,6,5c1,4-8,17-9,22c24,3-1,27-15,29c-2-3-3-5-3-9c-12,4-20,11-32,3c-3,14,8,12,18,12c-2,3-2,7-4,10c-1,2-4,3-6,6c-5,6-10,14-13,22c-1,2-6,7-9,5c-8-6-11-24-21-27c-1-17,10-2,12-15c-6-1-9,2-13,1c-3-1-5-3-7-3c0,0-3,0-3,0c-1,1-3,4-4,5c-9-1-25-16-10-21c-1-9-7-12-8-16c-1-3,4-4,6-4c4,0,7,3,11,5Z"],
      ["#f8fbf6", "M304,85c-7,1-11,7-18,6c-5,0-8-6-13-5c-2,0-7,8-11,10c-7,5-32,19-40,13c-1-1-2-5-3-6c0-2-1-7,0-9c2-6,18-20,23-26c11-15,14-35,23-47c3-4,9-9,15-9c4,1,9,4,12,8c9,12,13,30,20,44c5,8,11,16,17,23c2,2,4,4,6,6c0,0,0,0,0,0c4,11-4,26-19,11c-6-6-12-9-12-19Z"],
      ["#7d091a", "M220,106c-8-2-8-5-5-12c1-2-1-6,0-9c1-2,3-2,4-4c1-2,2-7,3-9c1,0,1,0,7-1c-3-19,7-7,11-20c1-5-3-7-2-11c0-2,1-5,2-6c2-2,8-4,11-5c-1-4,2-12,5-15c15-10,18-15,37-8c2,0,6,0,8,2c2,2,2,5,3,7c1,2,4,1,5,4c2,4,0,9,1,12c1,4,4,5,5,9c0,3-1,7,0,10c5,11,14,0,14,17c12,1,5,8,7,14c2,2,5,3,6,6c2,4,2,26-1,29c-1,1-4,2-6,2c3,26,9,9,22,23c3,4-2,8,0,12c5,0,15-1,18,5c1,2,0,5,1,6c1,2,5,2,6,5c1,3,0,6,1,8c0,1,3,1,3,2c1,1,1,5,2,7c0,1,1,6,0,8c-3,8-16,7-22,3c-8-5-4-10,2-13c0-3,0-11-2-13c-1-1-9-5-11-6c-11-9-19-21-30-30c-1-1-5-3-6-4c-1-1,0-5,0-6c2,0,3-1,5-1c0-2,0-4,0-6c-1,0-1,0-2,0c-5-12,16-2,12-24c-1-4-16-19-19-24c-4-5-6-10-8-15c-4-9-7-17-12-25c-2-4-2-8-5-11c-10-12-22-3-27,8c-6,10-9,22-15,33c-6,9-12,15-19,22c-3,3-5,10-9,10c0,5,0,9,0,14Z"],
      ["#620810", "M215,131c-1-4-3-8-3-12c0-6,9-6,11-10c2,0,5,1,7,1c0,3,1,8,2,10c2,2,3,1,3,4c-1,0-1,0-6,2c2,6,2,12-3,16c-10,8-19,20-31,25c-2,2-5,2-8,2c-5,0-55-8-56-9c-1-2-4-8-3-11c3-4,9-4,11-8c1-2,1-6,0-8c-2-5-9-11-12-15c-6-7-11-17-15-26c-2-6-9-18-17-15c-6,2-19,36-24,44c-7,10-18,15-4,25c0,1-1,6-2,6c-4,3-24,0-25-6c-2-16,10-14,14-20c2-2,3-6,5-8c1-3,4-5,6-8c4-7,7-15,11-22c3-6-2-12,0-17c1-3,8-4,11-5c7-3,5-13,24-4c7,3,6,7,10,12c2,2,6,2,7,5c1,2-1,6-2,8c8,5,2,12,12,16c0,3-1,7-1,10c0,5,8,10,10,13c2,2,2,4,3,6c0,1,2,1,2,2c0,1-3,11-2,18c3,0,7,0,10,0c0-1,0-1,0-2c9,1,13,6,23,6c34,0,12-26,32-25Z"],
      ["#3f8239", "M282,262c5-2,10-3,16-2c6,0,26,8,18,16c-1,1-2,2-2,2c-4,0-4-6-11-5c-3,13-12,15-24,15c-4,0-6,2-10,0c-7-3-13-15-21-15c-5,0-6,17-33,12c-4-1-11-3-11-8c-1,0-1,0-2,0c-2-4-3-7-4-11c-17-3-12,18-20,17c-6-1-11-11,3-15c8-1-3-9-2-13c1-3,4-4,5-6c2-3,3-6,5-9c2-5,7-9,10-13c1,0,3,1,4,1c-3,16-13,13-13,29c1,0,2,1,3,1c5-18,7-12,13-23c1,0,3,1,4,1c1,7,8,15,16,12c2-1,3-2,5-3c8-2,15,1,17,9c5-1,6-4,10-4c2,6,0,9-6,11c0,1,0,1,1,5c6,1,7-2,9-6c2,0,10,2,12,1c4-2,2-5,8-4c1,3,1,3,0,5Z"],
      ["#2c7128", "M140,235c-2,0-4,0-6,0c0,3,1,7,0,9c-1,3-11,12-14,8c-1-1-2-5-2-7c-14,1-14,1-19,6c-3,0-3,0-5-1c0-1,0-1-1-5c7-2,8-3,8-10c-15,1-16,18-18,18c-4,1-6-3-10-2c-5,1-8,6-12,6c0,1,0,1,0,2c-1,0-1,0-6,1c0,1-1,2-1,3c-3-2-5-2-5-6c5-1,9-5,13-9c-1-3-5-5-6-7c-3-6,10-14,9-23c-1-1-4-1-5-2c-4-4,2-13,6-14c6-1,7,6,9,9c9,11,25-5,28-5c4-1,8,8,14,9c0,0,2,0,2,0c2,0,11,0,13-2c2-2,1-6,4-8c8-7,17,1,16,10c0,0,0,1,0,1c4,0,17,16,16,20c0,1-5,4-6,5c-8-3-4-11-14-13c-1,5,1,8,4,12c1,2,1,2,4,4c0,1,0,3,0,4c-6-1-6-4-11-4c0,3-1,6-1,9c-1,0-3,0-4,0c-2-7-2-11,0-18Z"],
      ["#f8fcf6", "M82,127c-3,5-7,10-9,16c0,0-1,3-1,3c-2,2-6,0-8-1c-2-1-5-5-5-8c1-7,13-18,17-25c4-8,11-32,16-36c2-1,5-1,7,0c5,0,10,7,13,12c5,9,8,19,14,28c4,6,10,9,13,16c2,3,2,6,1,9c-4,14-26-2-31-7c-2-1-5-6-6-6c-2-1-10,3-21-1Z"],
      ["#1e5a1b", "M54,280c7-2,14-7,20-8c15-3,8,8,24,7c7-1,12-6,19-6c2,10,11,8,10,19c5,0,10-2,15,1c2-4,3-8,8-8c2,5,0,8-3,12c-10,16-25-1-27-1c-4-1-6,4-9,6c-2,1-5,2-8,3c-1,1-2,3-3,3c-6,2-5-5-2-8c2-1,4-2,6-3c0-2,0-4,0-6c-4,1-20,12-22,15c-5-2-16-11-19-10c-4,1-6,5-11,6c-5,1-8-1-10,5c-4-1-4-2-7-3c-3-1-10-1-13-1c-1-2-1-3-2-5c2-2,4-4,7-5c0-2,0-5,0-7c7,0,9-13,10-19c2,0,3,0,5,0c1,4,1,6,0,10c5-1,8-1,10-6c1,0,1,0,2,0c1,3,1,6,0,9Z"],
      ["#489738", "M137,205c-7,5-2,11-14,11c-12,0-16-10-19-10c-5,0-10,12-23,9c-8-3-8-9-14-13c1-6,7-7,12-7c0-5-6-9-5-12c1-3,6-5,7-8c0-2,0-4,0-6c0-1,1-2,1-3c2-2,7-1,10-2c4-2,6-8,12-4c2,1,2,2,2,4c13,1,21,4,21,19c-2,1-3,1-5,2c0,3,0,10,2,12c1,1,4,1,5,2c3,2,4,4,8,6Zm0-2c1-1,3-5,4-5c3-1,7,2,9,3c5,1,8-3,15,0c-1,2-1,4-2,6c-16,3-6,1-18-2c-3-1-5-1-8-2Z"],
      ["#266121", "M259,323c-11,4-20,13-30,17c-11,5-11-5-16-8c-2-2-5-2-7-4c-2-2-1-7-3-9c-1-2-7-3-9-3c1-7,4-3,8-7c1-1,1-3,2-4c2-3,13-3,15,0c2,3,2,11,2,15c6-1,6-4,11-5c7,0,14-1,21,0c3,0,5,2,8,2c3,1,14,0,16-2c1-1,2-4,2-5c3,1,3,1,4,5c5,1,11,4,16,4c3-12,10-3,16-2c5,0,15-5,14,5c0,1-1,2-2,2c-2,1-14-2-23,1c3,6,17,2,18,5c0,1,0,4,0,5c-6,3-29,24-29,4c-6-3-12-5-18-8c4-4,19-3,23,2c1,1,2,4,3,5c2,2,5,0,7-1c-1-4-4-4-8-6c0-1,0-2,0-3c-10,1-14-8-24-4c-4,1-7,4-11,6c4,8,10,8,18,10c0,1,0,1,1,5c-11,4-20-2-25-11c0-1-2-3-2-3c0-1,2-6,2-8Z"],
      ["#3c8036", "M156,248c-1-9-11-9-8-20c14,2,5,6,10,11c1,1,4,1,5,2c1,1,1,5,3,7c3,2,10,4,10,8c1,4-4,6-5,8c-2,4,0,10-8,9c-3-1-5-5-4-8c1-4,5-4,6-9c-23-3-6,10-18,12c-2,0-3-1-5-1c-2,0-4,2-6,2c-7-1-11-9-16-10c-2,0-14,10-22,11c-7,2-9-8-16-9c-9-2-13,7-27,6c-2-7-1-7,6-8c0-4,10-9,13-9c5,0,5,3,10,1c0-8,8-20,17-16c0,7,0,9-7,10c0,1,0,3,0,4c1,0,4,1,5,1c5-1,7-7,19-6c1,3,2,5,3,8c20-2,5-21,20-17c-2,7-2,11,0,18c1,0,1,0,2,0c0-1,0-1,2-9c1,0,3-1,4-1c2,3,3,4,7,5Z"],
      ["#1b441a", "M54,271c-4,3-7,5-12,6c0-3,0-6,0-9c-1,0-1,0-5-1c1,9-3,11-6,19c-1,0-3,0-4,0c0,2,1,5,1,7c-1,1-1,1-7,5c0,1,1,3,1,4c4,0,17-1,15,5c-4,10-25,8-25-3c0-10,5-14,10-22c3-4,5-10,8-15c-5-8-15,3-14-14c12,4,22-1,28,2c7,2,9,12,16,12c8,0,15-10,24-7c5,2,7,9,12,9c11,0,18-11,24-11c6,0,10,10,16,10c3,0,6-3,9-2c4,2,6,6,4,10c-5,0-9,2-14,1c-4,0-11-6-14-6c-9,0-30,20-37,2c-14-1-22,7-30,7c0-3,0-6,0-9Z"],
      ["#7a0918", "M126,87c8,5,2,12,12,16c0,7,0,7-1,9c-10-1-8-7-11-14c-2-4-5-4-4-10c-1-1-3-1-4-2c-1,1-3,3-4,4c-7-2-9-17-19-13c0,0-2,1-2,2c-10,10-13,29-21,41c-3,5-10,10-12,14c0,1,0,1,0,1c-1,6,3,8,7,11c0,1-1,6-2,6c-4,3-24,0-25-6c-2-16,10-14,14-20c2-2,3-6,5-8c1-3,4-5,6-8c4-7,7-15,11-22c3-6-2-12,0-17c1-3,8-4,11-5c7-3,5-13,24-4c7,3,6,7,10,12c2,2,6,2,7,5c1,2-1,6-2,8Z"],
      ["#074506", "M218,292c-11,1-19,1-22-11c-7,1-10,7-15,0c3-4,2-9,4-10c1-2,5-4,6-5c10-4,10,4,11,11c3,0,4,4,8,6c5,2,18,2,24,1c10-2,8-13,15-12c9,1,12,11,20,15c6,3,25-1,30-6c2-2,3-6,4-9c1,0,2,0,4,0c5,0,4,9,13,12c10,2,22-4,29-2c2,0,5,3,7,4c0,2-1,3-1,5c-4,0-11-1-14,1c-3,1-4,5-7,6c-5,1-20-7-23-11c-16,6-15,12-35,11c-4,0-9,0-13-1c-5-2-5-9-10-10c-6-1-35,23-35,5Z"],
      ["#194719", "M276,331c12,3,16,3,20,15c14,1,15-7,21-10c4-2,7,4,6,7c-6,16-42,16-55,9c-4-2-15-13-16-13c0,0-1,0-1,0c-11,2-10,13-29,12c-11-1-24-13-7-19c10,22,30-9,44-9c-3,14,7,11,7,20c6,0,11,1,17,2c0-1,0-3,0-4c-10-2-15-2-19-11c20-16,18-4,36-2c1,4,4,5,8,6c0,1,0,3,0,4c-2,1-3,1-5,2c-2-2-4-5-6-7c-3-3-18-5-21-2Z"],
      ["#f1efe7", "M277,12c4,1,4,1,4,1Zm4,1c2,1,2,1,2,1Zm2,1c1,0,3,0,4,1c2,1,4,3,5,5c8,14,12,30,20,44c4,7,9,12,13,18c2,2,9,8,10,11c2,6-1,18-8,18c-3,0-10-7-12-9c-6-6-11-7-11-17c-1,0-1,0-7,1c0-3,1-5,1-8c-3,0-17,1-19-2c0-1,0-5,0-6c6-2,5,3,10,2c6-1,7-10,5-15c-1-2-3-3-4-5c-2-3-2-9-3-12c6-3,6-3,8-3c1-7-9-15-12-23Z"],
      ["#165314", "M226,219c0-6-4-15-12-11c-4,2-5,9-10,5c-2-1-3-2-3-3c0-2,0-5,1-7c3-4,11-2,15-7c2,2,5,4,7,6c0,1,1,2,1,3c1,2,12,5,15,6c2,0,7,1,10,0c4-1,27-24,27-8c5,2,8,5,13,6c21,5,25-16,29-17c3-1,16,9,23,10c0,3-1,7-1,10c-7,1-13,3-15-5c-3,0-7,0-10,0c0,2-1,8-2,9c-1,1-7,1-9,2c-3,0-6,2-9,2c-9-1-13-5-21-7c-4-1-9,0-13,0c-1,2-1,8-3,9c-4,3-4,0-6-1c-1,0-4,1-5,1c-8,2-16,1-24,1c0-1,0-3,0-4c1,0,1,0,2,0Z"],
      ["#f5fbf3", "M346,183c-3,0-8,2-11,1c-4-1-15-11-14-15c1-4,3-4,4-10c-10-4-7-11-13-19c1-2,3-8,7-8c2,0,5,1,7,3c12,9,20,23,33,32c3,1,7,4,8,6c4,8,1,16-8,17c-4,0-10-3-13-5c0-1,0-1,0-2Z"],
      ["#1a5617", "M75,221c-1,2-2,6-1,8c1,3,12,11,4,14c-2,0-3,0-4-3c-1-2-2-4-3-6c-1,0-2,0-3,0c-1,2-1,5-2,7c-20-1-4-10-1-17c1-2,0-4,0-6c-1-1-4-1-5-2c-1-1-1-7-1-8c5-6,11-9,15,0c0,1,1,2,1,3c1,2,6,3,8,3c9,1,18-9,21-8c7,1,6,9,18,9c19-1,7-15,22-12c4,1,8,3,8,7c2,15-7,6-12,8c-2,1-3,4-4,5c-5,4-20,3-25,1c-2,0-4-3-6-3c-3-1-5,2-8,3c-2,1-5,0-8,0c-2,1-3,2-5,2c-4-1-4-4-9-5Z"],
      ["#f6fbf3", "M368,233c0-1,0-1,0-2c1,0,1,0,2,0c1,4,2,7,6,9c-1,18-10,11-18,16c-3,1-4,5-8,5c-6-1-7-9-14,0c-3-3-4-6-4-10c3-2,9-5,9-9c0-4-6-5-8-8c-3-5-9-20-1-22c16-4,15,9,25,13c0,1,0,1,0,2c5,2,6,4,11,6Z"],
      ["#3e7f37", "M223,202c-2-2-4-3-6-5c-6,9-39,8-30-10c14,9,19-1,32-2c1,3,2,5,3,8c15-2,36-25,15-28c1-14,20-27-7-27c0-4-1-8-1-12c2-1,4-2,6-3c8,6,16,18,25,20c0,1,0,3,0,4c-2,1-6,2-7,3c-5,6,1,21,5,26c-2,5-3,3-7,6c-3,2,0,11-10,11c-2,13-12-1-18,9Z"],
      ["#69b644", "M304,107c2,0,7,1,8,3c3,7-6,14-11,15c-7,2-16,1-20-5c0,0-2-4-2-4c0,0-2,0-3,0c-5,0-7,6-11,8c-5,2-17,2-19-4c0-1,0-3,1-4c0-1,1-3,2-3c2-2,7,1,10-1c1-1,1-3,3-4c3-3,6-3,8-6c2-2,1-4,4-5c4-2,27-1,29,3c1,2,1,5,1,7Z"],
      ["#266121", "M104,291c-4,1-20,12-22,15c-3-1-6-2-9-4c0-1,0-4,1-5c2-2,16-6,20-8c0-1,0-1,0-2c-3-1-7-1-10-2c-1-3-2-5,1-7c3-2,9,1,13,1c7-1,12-6,19-6c2,10,11,8,10,19c5,0,10-2,15,1c2-4,3-8,8-8c2,5,0,8-3,12c-10,16-25-1-27-1c-4-1-6,4-9,6c-2,1-5,2-8,3c-1,1-2,3-3,3c-6,2-5-5-2-8c2-1,4-2,6-3c0-2,0-4,0-6Z"],
      ["#760917", "M350,137c14,6,3,8,7,16c5,0,15-1,18,5c1,2,0,5,1,6c1,2,5,2,6,5c1,3,0,6,1,8c0,1,3,1,3,2c1,1,1,5,2,7c0,1,1,6,0,8c-3,8-16,7-22,3c-8-5-4-10,2-13c0-3,0-11-2-13c-1-1-6-3-8-4c-8-6-14-12-20-19c6-10,10-4,12-11Z"],
      ["#164a15", "M128,302c4,0,7,0,11,2c-2,19-15,2-21,1c0,0-3,1-3,1c-1,1-2,4-4,5c-4,4-14,7-20,7c-18,0-21-13-32-14c-1,12-19,12-16,1c0-1,0-1,0-1c1-3,7-2,9-3c4-1,7-6,11-6c0,0,1,0,1,0c5,1,12,12,18,9c2-1,4-3,6-5c4-2,8-3,11-6c1-1,0-2,2-2c0,0,0,0,1,0c0,0,1,0,2,0c0,1,0,1,1,6c-4,2-8,4-9,9c2,1,4,1,6,1c0-1,1-2,1-3c2-1,2-1,4-2c4-1,5-2,8-5c2-2,2-2,4-3c4,1,6,3,9,6c0,1,0,1,0,2Z"],
      ["#f5f9f2", "M17,253c2-4,3-7,4-11c3-1,6-1,9-2c-1-15,6-7,14-13c2-2,3-4,5-7c2-2,4-3,6-4c3-1,5,0,8,1c10,5-6,14-6,20c-1,6,4,6,6,11c-3,3-7,8-12,9c-4,2-6-2-10-2c-11-1-11,5-24-2Z"],
      ["#f1ece6", "M101,76c-2,2-5,4-7,6c-4,4-3,12,3,14c-1-3-2-5-2-8c1,0,3-1,4-1c6,7,6,7,6,13c-5,2-9,3-14,5c0,1,0,3,0,4c5,1,7,1,11-1c6-4,13,0,9,7c-2,4-8,0-11,1c-3,1-3,2-7,0c-3-1-4-4-6-5c-6-3-8,4-8,8c3,0,5,0,8,0c1,3,2,7,3,10c-3-1-5-1-8-2c0,1,0,1-1,2c-1,3-3,5-5,8c-2,3-3,5-4,9c-2,1-2,1-5,1c-4-2-7-5-8-9c0-5,2-7,6-11c8-9,14-21,19-33c7-18,7-18,17-18Z"],
      ["#074606", "M54,280c0-3-1-12,2-14c1-1,7,0,8,0c7-2,12-8,20-6c5,2,7,9,12,9c1,0,2,0,2,0c8-1,17-11,22-11c4,0,9,7,13,9c6,3,12-5,16,3c1,2,1,4,0,6c-5,0-9,2-14,1c-4,0-11-6-14-6c-9,0-30,20-37,2c-14-1-22,7-30,7Z"],
      ["#266121", "M159,272c1,0,3,1,4,1c1,9,4,9,9,15c2,1,3,4,5,5c1,1,5,1,6,2c0,0,1,3,1,4c-3,1-5,2-8,3c1,4,2,5,3,8c0,2-2,8-2,10c3,1,5,3,7,4c5,2,18-10,18,2c-6,3-13,7-19,10c-3,1-11,1-14,1c-3,10-18,0-7-4c-1-12,4-7,7-14c1-2,0-4,0-6c0-2,1-3,1-5c-2-11-14-7-14-19c0,0,0-1,0-1c9-2,6,9,15,9c0-2-1-5-1-7c-4-1-8-3-8-7c-5-1-10-1-8-8c2,0,3-1,5-1c0-1,0-1,0-2Z"],
      ["#1f4b1f", "M196,330c1,2,4,5,3,7c-3,12-49,23-52,1c-1-4,2-10,4-14c2-2,3-4,4-6c9-12,22-4,11,5c-5,4-1,6-6,11c-1,1-1,2-1,3c1,2,5,4,7,3c1,0,4-3,5-4c2,0,3,0,5,0c8-1,12-5,20-6Z"],
      ["#1a471a", "M392,341c0-3,0-6-1-9c-1-5-6-10-1-15c6-7,12,11,13,15c2,4,1,8-2,12c-6,8-20,8-29,5c-2-1-7-5-9-5c-3,0-5,4-7,6c-3,2-14,2-15-2c-3-9,9-5,12-7c3-2,4-8,8-9c4-1,5,2,8,4c3,1,9,0,13,0c0,1,0,1,1,4c3,0,6,1,9,1Z"],
      ["#20561d", "M329,251c0-4,0-10-2-13c-1-2-4-2-5-4c-5-5-4-13-9-18c1-3,2-9,5-10c14-3,9,12,12,19c2,3,4,8,5,10c2,2,4,3,5,4c0,0,2,4,2,4c-1,3-6,7-9,8c1,5,7,12,7,16c20,5,3,15-8,5c-3-2-4-6-6-8c-1-2-5-4-5-6c-3-5,4-6,8-7Z"],
      ["#2a6a25", "M280,127c-8,1-10,7-18,7c-4,0-9,0-12-2c-2-2-4-3-4-6c2-5,13-1,18-3c5-2,8-8,12-9c1,0,2,1,3,1c2,1,3,6,5,8c4,3,17,2,21,0c2-1,5-5,6-7c9,3,9,7,9,16c-7,1-6,8-14,9c-5-13-16-5-26-10c0-1,0-3,0-4Z"],
      ["#3f7439", "M50,207c-5,0-10,0-14-2c0-2,0-4,0-6c8-3,18,0,26-6c8-6,0-15,9-20c14,9-4,10,9,18c0,1,0,3-1,4c-1,1-7,2-9,3c-4,2-11,13-10,17c-12,4-14,17-23,14c3-11,4-7,9-14c2-3,1-5,4-8Z"],
      ["#377c32", "M366,197c-9,3-16,8-19-4c-3,0-7,0-10-1c-4-1-24-11-25-14c-1-4,3-10,1-15c-1-7-4-6-5-16c7-2,8,4,12,8c2,2,5,3,6,7c0,4-5,6-4,10c2,5,9,6,9,10c5,1,10,1,15,1c4,9,14-1,20,14Z"],
      ["#620810", "M149,153c-2,0-4,0-6,0c-1-2-5-8-5-10c0-4,3-6,0-11c-4-8-30-33-25-42c1-2,4-4,5-5c1,0,1,0,5,2c-1,7,2,7,5,12c1,3,0,6,2,9c2,2,4,3,6,5c2,2,3,4,4,6c2,2,5,4,7,7c1,2,2,4,3,6c0,1,2,1,2,2c0,0-3,15-3,19Z"],
      ["#700815", "M215,131c-1-4-3-8-3-12c0-6,9-6,11-10c2,0,5,1,7,1c0,3,1,8,2,10c2,2,3,1,3,4c-2,1-4,1-6,2c1,3,2,9,1,12c-2,4-12,13-16,13c-1-2-1-3-2-5c-1,0-1,0-8-1c1-7,1-15,11-14Z"],
      ["#074606", "M342,202c0,3-1,7-1,10c-7,1-13,3-15-5c-3,0-7,0-10,0c0,2-1,8-2,9c-1,1-27,8-27-2c0-6,6-4,10-4c15-2,20-17,22-18c3-1,16,9,23,10Z"],
      ["#f1f7eb", "M359,189c-5-1-9-2-13-4c0-1,0-1,0-2c-3,0-8,2-12,1c-3-1-12-10-13-13c-1-2,3-6,5-7c2,2,3,2,6,2c4-15,9,0,17,3c0,1,0,2,0,3c2,1,5,1,7,2c0,1,0,1,1,5c-1,0-1,0-4,2c2,3,4,5,6,8Z"],
      ["#367130", "M223,202c-2-2-4-3-6-5c-6,9-39,8-30-10c14,9,19-2,32-2c1,3,2,5,3,8c6-1,12-8,18-2c1,1,1,1,1,4c-1,8-10,2-15,3c-1,1-2,3-3,4Z"],
      ["#1a5517", "M43,285c12,0,11,7,0,8c1,5,2,9-1,14c-4-1-4-2-7-3c-3-1-10-1-13-1c-1-2-1-3-2-5c2-2,4-4,7-5c0-2,0-5,0-7c7,0,9-13,10-19c2,0,3,0,5,0c2,6,1,12,1,18Z"],
      ["#69b644", "M74,147c5-2,9-8,13-9c4,0,9,0,13,0c3,1,5,4,8,6c3,2,17,2,13,10c-1,2-9,3-11,2c-2-1-4-4-6-5c-5-3-11,0-13,5c-10,1-14,1-17-9Z"],
      ["#347a2f", "M82,127c4,1,10,2,13,2c3-1,6-3,9-1c3,2,4,5,7,8c3,1,8,3,10,5c0,0,0,2,0,2c0,8-15,2-17-3c-5-1-12-2-17-1c-5,1-9,12-14,7c-2-2-1-5,0-6c2-4,6-9,9-13Z"],
      ["#930e25", "M91,66c-3-12,18-6,23-2c4,2,4,6,7,9c5,7,10,2,5,14c8,5,2,12,12,16c0,7,0,7-1,9c-10-1-8-7-11-14c-1-2-3-3-4-5c0-1,0-3,0-5c-1-2-4-3-5-6c-1-2-1-4-2-6c-5-9-15-10-24-10Z"],
      ["#2e752a", "M168,236c4,5,5,7,11,6c1-4,4-7,6-11c1,1,6,3,6,4c1,3-8,17-11,19c1,5,9,13,1,16c-2,0-7,1-9,1c-7-3,4-11,3-15c-1-8-24-9-7-20Z"],
      ["#1c5819", "M276,331c11,3,17,3,19,15c-4,0-8,0-12,0c0-2,0-3,0-5c-10-2-15-2-19-11c20-16,18-4,36-2c1,4,4,5,8,6c0,1,0,3,0,4c-2,1-3,1-5,2c-2-2-4-5-6-7c-3-3-18-5-21-2Z"],
      ["#3e7032", "M242,131c-3-4-9-8-11-11c-1-1-1-8-1-10c3-2,22-9,24-7c3,2,2,4,6,6c0,1-1,2-1,3c-1,3-8,1-10,2c-4,2,2,10-7,17Z"],
      ["#e6fbdf", "M222,194c-10-15,2-11,8-15c3-3,3-25,15-10c2,3,1,9-1,12c-6,6-13,12-22,13Z"],
      ["#2e752a", "M220,268c4-1,14-6,14,1c0,0,0,3,0,3c0,1-7,4-8,4c-5,0-5-3-13-1c0,0-1,0-1,0c0,0-7-11-7-11c-1-5,3-8,4-13c-2,0-3-1-5-1c0-2,1-3,1-5c10,1,15,14,15,23Z"],
      ["#204b20", "M214,332c12,16,13,5,22,3c4-1,8,6,6,9c-7,16-53,0-28-12Z"],
      ["#175414", "M122,216c2,0,9-2,10-3c3-4,2-14,15-9c2,1,5,3,5,5c3,16-7,7-12,9c-2,1-3,4-4,5c-3,2-11,2-14,2c-2-3-1-6,0-9Z"],
      ["#f6fcf4", "M83,127c-3,5-8,10-10,15c0,1-1,4-1,4c-2,2-7,0-8-1c-13-11,8-28,14-25c2,1,4,5,5,7Z"],
      ["#0c3d0c", "M81,306c-10,15-11-1-22-2c-1,12-19,12-17,1c1-1,1-2,2-3c3-2,8,0,12-3c2-1,3-3,5-4c5-1,15,8,20,11Z"],
      ["#f2eee9", "M344,256c10-4,21-9,7-18c0-1,1-3,1-4c9,1,11,8,22,4c4,4,0,14-5,16c-3,1-7,0-10,1c-6,3-9,10-15,1Z"],
      ["#316c2a", "M366,197c-9,3-16,8-19-4c-7,1-23,0-16-11c5,1,10,1,15,1c4,9,14-1,20,14Z"],
      ["#7c0919", "M149,153c-2,0-4,0-6,0c-1-2-5-8-5-10c0-1,1-3,1-5c1-6-3-10-7-14c2-2,4-4,6-6c21,18,10,14,11,35Z"],
      ["#3c5f38", "M370,231c-1,0-1,0-2,0c0,1,0,1,0,2c-2-1-4-1-6-2c0-1,0-1,0-2c-6-1-8-6-12-10c-2-2-7-4-8-6c-7-10,10-19,10-6c1,0,1,0,2,0c3,10,12,14,16,24Z"],
      ["#1c5819", "M259,323c-1,2-2,5-1,8c2,6,12,8,6,15c-2,2-4,1-6,0c-2-1-5-5-6-7c-6,1-7,7-10,2c-2-2-3-5-5-7c7-3,15-11,22-11Z"],
      ["#255b21", "M340,267c2,0,8,2,9,4c0,1-1,5-2,5c-5,1-14-1-17-5c-2-2-2-6-4-8c-2-2-7-5-6-8c1-3,10-6,12-4c1,1,8,15,8,16Z"],
      ["#0c3e0b", "M393,313c-1,3-2,5-4,6c-5,4-7-7-9-9c-1-3-8-13-9-16c-1-5,4-10,9-5c2,2,4,6,5,9c3,5,5,10,8,15Z"],
      ["#e9f6e1", "M133,190c2,4,4,6,8,9c-1,1-3,5-4,5c-8,3-29-25-5-20c13-20,13,6,1,6Z"],
      ["#457b39", "M322,118c1,0,1,0,2,0c1,6,2,7-5,7c-2-5-5-6-7-9c0-2,0-5-1-6c-1-2-16-5-7-14c5-4,15,10,20,13c-1,3-1,6-2,9Z"],
      ["#276222", "M341,333c10,0,11-6,19-5c5,0,10-1,15,0c1,0,4,8,2,9c-7,4-10-4-14-4c-7,1-6,6-10,9c-7,3-12-3-12-9Z"],
      ["#710815", "M220,106c-2,0-5-1-6-3c-1-1,1-16,1-17c0-3,3-3,4-5c1-2,2-5,2-8c1,0,1-1,1-1c1-1,5-1,7-1c1,2,3,5,4,7c-3,3-10,14-13,14c0,5,0,9,0,14Z"],
      ["#3b7f35", "M320,259c11,1,6,17,28,17c0,2,0,3,0,5c-3,1-13,5-16,4c-5-2-12-21-12-26Z"],
      ["#437a3f", "M137,205c-3,5-18,5-17-3c1-11,13,1,17,3Zm0-2c1-1,3-5,4-5c3-1,7,2,9,3c5,1,8-3,15,0c-1,2-1,4-2,6c-16,3-6,1-18-2c-3-1-5-1-8-2Z"],
      ["#620810", "M41,142c4-2,8,0,11-1c1,0,2-2,4-2c4-1,7,2,9,5c10,13-22,10-24,4c-1-1,0-5,0-6Z"],
      ["#7d0a1a", "M204,145c2-11,2-15,15-14c3,7,8,19-5,20c-1-2-1-3-2-5c-3,0-5-1-8-1Z"],
    ],
  },
  cab: {
    x: 211, y: 557, k: 5,
    clip: "M0,117c0,64,0,129,0,193c135,0,270,0,405,0c0-8,0-16,0-24c-3,0-4,2-8,2c-9,1-18-1-27,0c-8,1-13,7-23,5c-2-1-9-4-11-6c-2-2,0-6-1-9c-2-13,2-19,3-31c0-3,0-6,1-8c1-5,6-3,5-9c-1-6-8-23-1-27c3-2,10,0,13,1c2,1,2,4,3,5c8,5,20,4,28,1c3-1,5,0,8-3c1-3,1-5,2-7c1-1,3-2,4-4c3-6-4-18-6-23c-6,0-7,2-11,3c-5,1-8-2-14,0c-5,3-8,9-14,10c0,0-2,0-2,0c-1,0-2-2-2-3c-2-5-2-11-5-16c-1-2-3-3-4-6c-1-4-1-9-3-13c-1-2-9-16-9-16c-1-7,13-13,15-17c0-1,2-22,1-23c-2-3-5-1-8-2c-3-2-6-9-9-12c-1-2-4-2-6-4c-2-3,0-7-1-9c-1-2-7-8-10-10c-14-13-19,0-24-4c-2-2,1-9-1-12c0,0-1,0-1,0c-3-1-9-3-11-4c-3-1-4-4-7-6c-3-1-6,0-9-1c-2-2-4-5-7-6c-5-1-9,1-11,6c-2,0-3,0-5,0c0-1,1-7,0-8c-3-5-19,1-24-1c-5-2-2-8-14-6c-7,1-5,7-15,7c-1,0-2,0-3,0c-1,0-1-1-2-1c-3-1-3-5-6-6c-3-1-21-1-21,4c0,1,2,4,2,5c-3,4-6,3-10,2c0-3,1-6,1-9c-16-8-14,5-26,4c-4-1-5-5-9-6c-3-1-3,2-5,3c-4,2-8,0-12,1c-2,0-3,2-5,2c-6,1-11-2-16,0c-3,1-4,3-7,4c-2,2-6,2-8,4c-1,1-2,4-3,5c-1,1-5,0-7,0c-1,0-9,6-10,7c-3,3-2,8-3,11c-2,2-4,2-5,4c-2,3-5,5-7,8c-1,2-1,5-3,7c-3,5-9,8-13,12c-1,1-3,6-3,6c-1,0-2,1-3,1c0,2,0,3,0,5c5,2,14,17,15,22c2,8,5,61-3,63c-15,3-2-56-7-60c-1,0-4-1-5-1Z",
    p: [
      ["#780613", "M333,126c0-2,1-4,1-6c-3-1-8-4-8-8c-6,1-13,2-17-3c-2-2-3-4-4-6c-4-3-6-2-8-8c-11,1-17-4-27-6c-8-1-15,0-23,0c-1,2-1,7-2,8c-7,7-25-1-34,9c-11,12-3,18-7,27c-2,5-6,5-8,8c-1,2,0,5-1,7c-2,8-11,6-13-1c-1,0-1,0-2,0c0,6,1,15,0,21c-1,4-4,6-6,10c-5,14-2,31,8,43c12,15,35,22,54,19c4-1,13-5,16-4c12,5-10,18-12,18c-4,0-9,0-12-1c-4-1-5-2-9-2c1,3,2,4,5,6c-2,13-11,8-11,1c-6,2-20,12-21,0c0-3,4-6,6-7c-2-10-7-9-16-10c0,1,0,1,0,2c-3-1-5-1-8-2c-1,5-2,11-3,16c6,1,10,0,11,8c-1,0-3-1-4-1c-3,1-5,4-7,6c-1,0-4,1-5,2c-1,1-1,5-1,6c-1,5-6,10-8,14c0,3,0,5,1,8c7,1,11,7,18,7c10,1,5-10,13-10c0-1,0-1,0-2c2,0,3,1,5,1c1,5,3,9,3,14c-66,0-131,0-197,0c0-65,0-129,0-194c13,3,6,11,5,19c0,3,1,40,1,40c1,1,4,2,5,3c2-2,4-4,5-7c1-10,1-47-2-56c-2-8-9-12-9-20c0-1,0-3,0-4c2-4,9-7,11-11c3-3,4-8,7-11c0,0,16-5,17-5c0-2-2-6-1-8c3-6,24-9,31-9c6,0,10,3,17,2c8-1,15-8,22-8c8,1,13,10,21,11c6,2,13-1,19-1c11,0,21,3,31,5c9,1,16-9,25-6c8,2,14,11,22,13c0,0,0,0,1,0c7,1,14-2,21-3c8-1,18,0,27,1c11,1,23,9,34,6c0,0,1,0,1,0c0-1,0-3,0-4c-4-1-4-2-5-6c-5-1-9-1-12-5c6-11,20,1,24,7c1,2,5,3,6,5c1,2,0,5,0,7c0,1,0,3,1,3c1,1,4,1,6,2c1,2,1,4,2,5c1,2,4,3,5,5c0,1,1,3,1,3c2,2,7,0,9,3c0,1,1,2,1,3c0,4-3,7-3,11c0,3,2,6,1,9c0,1-1,2-1,2c-1,1-5,2-6,3c-3,2-3,5-7,6Z"],
      ["#f2262c", "M182,243c0-1,0-1,0-2c3,0,6-1,9,0c2,1,4,2,5,4c5,6,2,7-3,11c1,3,1,5,2,8c9-4,16-12,22,0c2,0,3-1,5-1c0-1,0-1,1-6c-2-1-3-3-5-4c0-1,1-2,1-3c5,0,18,4,22,3c5-2,8-8,14-10c-1-2-2-5-3-7c-34,13-80,0-81-43c0-6,1-13,4-18c1-2,3-4,4-6c2-4,0-17,0-22c5,0,5,1,7,5c12-4,5-4,9-12c2-3,7-2,8-6c4-10-5-22,11-32c9-5,18-1,27-4c7-2,1-9,7-10c18-3,32,7,49,6c3,7,5,5,9,9c3,3,4,7,8,8c4,1,8-1,11,1c4,1,5,6,9,8c-1,3-3,10-2,13c0,1,4,4,5,6c4,6,6,16,6,24c9,3,8,32,27,39c8,3,20-2,20-12c1-5-3-10-6-13c14-16,21,12,18,19c-1,2-3,3-5,3c0,2-1,9-2,10c-4,5-26,4-32,2c-11-3-3-9-21-8c-1,3-2,7-1,11c1,7,11,20-2,23c0,16-7,33-3,49c1,2,4,4,7,5c6,2,15,1,21,1c0-1,0-3,1-4c3-3,29,0,35-1c3,0,1-3,5-3c0,9,0,17,0,26c-69,0-139,0-208,0c-4-10-4-10-3-14c-2,0-3-1-5-1c0,4-4,4-5,7c-1,1-1,4-2,5c-5,6-20-6-25-7c0-2-1-4-1-6c0-1,10-22,10-22c0,0,12-9,12-9c0,0,2,0,3,0c0-1,0-2,0-3c-3-1-7-2-10-3c1-6,2-11,3-16c3,1,5,1,8,2Z"],
      ["#1d694f", "M72,75c2-2,4-4,6-7c2,1,5,3,7,4c3,1,14,1,19,2c2,7,4,13-5,14c0,1-1,3-1,4c-1-1-4-2-5-3c-4-2-23-2-27-1c-3,1-11,6-13,8c-2,1-3,4-5,6c-3,3-7,1-7,7c3,1,7,1,9,3c3,3,2,11-1,13c-3,2-6,2-9,2c1,6,2,14,5,20c0,1,2,2,2,3c1,3-2,4-4,5c0,1,0,2,0,2c1,7,1,10-2,16c0,3,0,3,1,5c1,0,2,1,3,1c0,2,1,4,1,6c-3,1-5,2-9,2c1,3,2,6,3,9c1,0,1,0,2,0c0,1,0,1,0,2c1,0,3,1,4,1c-2,5-4,9-7,14c4,2,6,3,7,8c4,0,5-2,6-6c6-1,18-4,23,0c4,2,5,9,7,13c11,27,19,53,19,82c-34,0-67,0-101,0c0-65,0-129,0-194c13,3,6,11,5,19c0,3,1,40,1,40c1,1,4,2,5,3c2-2,4-3,4-6c3-10,1-45,0-57c-1-3-2-10-1-13c1-2,8-1,10-1c0-5,0-9,3-13c3,1,7,2,10,3c4-15,14-18,28-17c1-2,1-4,2-6c1,0,2,0,3,0c1,3,2,4,2,7Z"],
      ["#0a4631", "M142,96c-2,1-4,3-7,3c0,1,0,1,0,2c-6-1-5-7-11-8c-7,0-18,11-21,0c-1-5,3-9,0-19c-6,0-19,0-23-5c-4,1-5,6-8,6c-1-3-2-4-2-7c-5,2-2,4-5,6c-1,1-5,1-6,1c-12,2-18,4-22,16c-4,0-6,0-10-2c-2,6,1,11-6,14c-2-2-4-1-6-1c0,3,0,6,0,9c-4-1-5-4-7-7c-10-13,2-16,9-24c2-3,3-9,6-11c0,0,16-5,17-5c0-2-2-6-1-8c3-6,25-10,31-9c6,0,10,3,17,2c8-1,15-8,22-8c8,1,13,10,21,11c6,2,13-1,19-1c11,0,21,3,31,5c9,1,16-9,25-6c8,2,14,11,22,13c0,0,0,0,1,0c7,1,14-2,21-3c8-1,18,0,27,1c11,1,23,9,34,6c0,0,1,0,1,0c0-1,0-3,0-4c-4-1-4-2-5-6c-5-1-9-1-12-5c6-11,20,1,24,7c1,2,5,3,6,5c1,2,0,5,0,7c0,1,0,3,1,3c1,1,4,1,6,2c1,2,1,4,2,5c1,2,4,3,5,5c0,1,1,3,1,3c2,2,7,0,9,3c0,1,1,2,1,3c0,4-3,7-3,11c0,3,2,6,1,9c0,1-1,2-1,2c-1,1-5,2-6,3c-3,2-3,5-7,6c0-2,1-4,1-6c-3-1-8-4-8-8c-6,1-13,2-17-3c-2-2-3-4-4-6c-4-3-6-2-8-8c-11,1-17-4-27-6c-8-1-15,0-23,0c-1,2-1,7-3,9c-10,8-26-5-36,13c-3,6-4,8-4,15c-4-1-4-3-5-7c-5,1-7,4-10,8c-3-4-3-4-3-6c-4,1-8,4-11,2c0-1,0-1,0-2c-2-1-13-3-13-3c-3-2-3-5-8-7c-2-1-6,0-8-1c-3-1-4-11-4-14Z"],
      ["#fbfdfd", "M179,147c5,0,5,1,7,5c13-4,4-7,10-13c3-2,6-2,7-6c3-7-1-13,2-20c6-12,16-14,28-14c2,0,7-1,10,0c1,0,0,2,2,2c11,4,19,8,29,14c3,2,6,2,6,7c4,1,8,4,8,9c3,1,4,2,6,5c2,4,10,31,10,36c0,8-10,21-17,24c-1,1-7-1-9-1c-3,10-6,23-13,31c-3,3-7,2-9,4c-2,2-1,4-4,6c-4,2-9,3-14,4c-26,6-56-7-65-33c-3-10-3-22,1-31c1-2,4-5,5-7c2-4,0-17,0-22Z"],
      ["#860d12", "M189,126c3-4,5-7,10-7c2,4,2,6,6,7c-1,14-4,9-9,15c-2,3,1,13-9,12c-3,0-4-4-5-6c-1,0-1,0-2,0c0,6,1,15,0,21c-1,4-5,7-6,12c-6,18,1,38,16,49c13,9,29,13,45,11c5-1,9-3,13-4c2,0,4,0,5,1c1,1,3,3,3,4c0,3-15,14-18,13c-1-1-18-3-19-3c1,3,2,4,5,6c-2,13-11,8-11,1c-6,2-20,12-21,0c0-3,4-6,6-7c-2-10-7-9-16-10c0,1,0,1,0,2c-3-1-5-1-8-2c-1,5-2,11-3,16c6,1,10,0,11,8c-1,0-3-1-4-1c-3,1-5,4-7,6c-1,0-4,1-5,2c-1,1-1,5-1,6c-1,5-6,10-8,14c0,3,0,5,1,8c7,1,11,7,18,7c10,1,5-10,13-10c0-1,0-1,0-2c2,0,3,1,5,1c1,5,3,9,3,14c-14,0-27,0-41,0c0-2-1-4-1-6c-7-1-15,4-20-3c-2-4,1-9,1-14c0-8-1-16-1-23c0-14,1-28,1-42c0-6-1-13-1-19c0-7,2-16,0-22c-2-8-6-7,2-14c-1-1-7-4-8-5c-1-1,0-5,1-6c1-1,5-3,7-4c8-5,15-14,23-20c1-1,3-1,5-1c0-5,0-9-2-13c5-2,8,1,12,3c0,1,0,1,0,2c3-1,6-1,9-3c4,4,4,4,5,6Z"],
      ["#da2025", "M333,186c-6-2-9-7-10-13c-3,0-9,7-14,9c4,9,5,53,5,64c3,1,4,2,5,5c0,3-1,6-1,9c-2,11,1,22-1,32c0,2-1,4-3,6c-4,4-11,1-17,3c-3,0-2,4-7,4c-13,1-9-9-1-13c2,1,3,3,5,4c3-1,7-2,10-4c2-1,2-4,5-6c0-4-2-10-1-14c1-3,4-6,2-9c-1-2-4-3-5-7c-1-2,0-5,0-8c1-13-6-22-5-33c-13-1-6-7-14-10c-1,5-4,6-6,11c-4-1-5-2-8-5c2-5,3-11,6-16c8,1,11-1,16-6c12-12,8-20,4-35c-2-5-2-10-4-15c-3-7-17-19-17-23c-2,0-3-1-5-2c-5-2-9-5-14-7c-4-2-10-3-13-5c-2-1-2-2-3-4c5-3,1-7,5-10c3-2,21,0,26,1c4,1,7,4,11,5c4,1,9,0,13,0c3,7,5,5,9,9c3,3,4,7,8,8c4,1,8-1,11,1c4,1,5,6,9,8c-1,3-3,10-2,13c0,1,4,4,5,6c4,6,6,16,6,24c9,3,8,32,27,39c8,3,20-2,20-12c1-5-3-10-6-13c14-16,21,12,18,19c-1,2-3,3-5,3c0,2-1,9-2,10c-4,5-26,4-32,2c-11-3-3-9-21-8c-1,3-2,7-1,11c1,7,11,20-2,23c0,8-1,16-3,24c-7-3-4-58-4-68c0,0,0,0-3-1c1-2,3-4,4-6Z"],
      ["#fbfdfd", "M280,188c-2-10-3-11-13-12c-1,9-12,8-16,2c-1-2-1-6-2-7c-3-4-7,0-7-8c-10-1-12,5-21,8c1,15-15,10-16,5c0-1,1-4,1-5c1,0,1,0,9-2c0-2-1-5-2-6c-4-4-21,0-16-10c-9-13,3-12,6-19c4-10-4-15,6-27c7-8,24-10,34-8c1,0,0,2,2,2c7,3,35,12,35,21c4,1,8,4,8,9c3,1,4,2,6,5c2,4,10,32,10,37c-1,7-10,20-17,23c-3,1-12-2-15-3c0-2,0-3,0-5c3-1,5-1,8,0Z"],
      ["#f7f3f7", "M43,53c-1-10,5-13,13-17c2-1,5-4,8-4c13-5,27-3,40-7c7-1,11-8,19-8c9,0,15,8,26,7c6-1,14-1,21-2c8-1,12-5,21-3c8,0,14,5,22,7c9,2,19,0,28,2c6,1,10,4,15,7c6,2,12,3,17,6c8,4,16,9,24,13c2,1,7,2,9,3c2,2,3,6,6,8c-1,1-1,3-2,4c-15-1-29-8-45-8c-10-1-29,4-36,3c-10-2-17-12-27-13c-6-1-11,5-19,6c-11,0-22-5-34-5c-6-1-11,3-17,2c-9-1-14-11-22-12c-6,0-15,7-21,8c-9,2-14-3-22-2c-9,0-16,5-24,5Z"],
      ["#20634c", "M132,172c3,3,4,6,5,11c1,8-1,15-1,24c0,12,1,25,1,37c0,7-1,13-1,20c0,9,1,17,1,26c0,3-2,5-2,8c-1,13,21-4,21,12c-14,0-28,0-42,0c0-33-1-66,0-98c0-2,1-4,1-7c0-9-1-19,0-28c0-2,2-5,2-7c0-3-1-7-2-10c3-2,3-2,7-2c0-2,1-3,1-5c-2-1-3-1-3-4c-8-3-6-7-4-14c1,0,1,0,2,0c0-1-2-6-2-6c-3-2-10,2-11-2c-2-4,1-7-4-16c3-4,5-5,8-8c1-1,1-4,2-5c3-6,12-8,17-4c4,3,2,5,7,7c0-1,0-1,0-2c1-1,1-1,7-4c3,3-1,11,4,14c3,2,7,0,11,2c4,3,13,15,8,20c-1,1-3,1-4,2c-5,3-8,8-13,11c-4,3-13,12-18,12c-1,7,2,8,8,11c-2,2-3,5-6,5Z"],
      ["#20604a", "M259,310c2-5,5-9,11-9c0-1,1-2,1-3c8,1,12,7,20,6c3,0,3-3,6-4c5-2,14,1,18-4c1-2,1-3,1-5c1-8,0-15,0-23c0-5,2-11,2-16c-1-5-4-5-6-13c-2-13-1-27-1-41c0-4-3-13-2-16c2-4,9-6,12-10c1,0,3,1,3,1c1,1,6,12,6,12c1,0,3,1,4,1c-1,2-3,4-4,6c2,1,3,2,3,5c2,9,0,22,0,32c0,14,2,27,2,40c1,5-1,17,3,20c7,5,18,3,26,3c0-1,0-3,1-4c3-3,29,0,35-1c3,0,1-3,5-3c0,9,0,17,0,26c-49,0-97,0-146,0Z"],
      ["#921020", "M98,217c-3,1-4,2-6,5c-2,0-3-1-5-1c-1-2-1-5-2-7c-3,1-5,2-8,4c-2-5-20-3-25-3c-1,4-1,7-6,7c-2-4-3-7-7-9c1-5,4-9,6-14c-1,0-2-1-3-1c0-1,0-1,0-2c-3,0-2,0-4-3c-4-7,1-7,7-8c-1-5-1-10-1-15c1,0,1,0,2,0c1,0,4-1,4-2c2-2,4-8,5-11c0-2-1-4,0-6c0,0,0-1,0-1c4-3,8,2,12,0c7-2,1-8,9-12c6-2,7,2,11,5c4,2,10,4,15,4c4,0,6,1,7,5c1,5-2,6-2,10c0,4,2,11,1,14c-1,3-2,7-3,11c-1,2,1,8,1,11c0,3-2,5-2,8c1,0,3,1,4,1c3,2-6,19-11,19c-1-4,0-5,1-9Z"],
      ["#f2262c", "M182,243c0-1,0-1,0-2c11-1,25,5,11,15c1,3,1,5,2,8c4-2,14-8,18-6c2,1,3,4,3,6c-2,10,1,22,5,32c2,5,5,8,6,14c-10,0-20,0-30,0c-4-10-4-10-3-14c-2,0-3-1-5-1c0,4-4,4-5,7c-1,1-1,4-2,5c-6,6-19-6-25-7c0-2-1-4-1-6c0-1,10-22,10-22c0,0,12-9,12-9c0,0,2,0,3,0c0-1,0-2,0-3c-3-1-7-2-10-3c1-6,2-11,3-16c3,1,5,1,8,2Z"],
      ["#20624b", "M72,75c2-2,4-4,6-7c2,1,5,3,7,4c3,1,14,1,19,2c2,7,4,13-5,14c0,1-1,3-1,4c-1-1-4-2-5-3c-4-2-23-2-27-1c-3,1-11,6-13,8c-2,1-3,4-5,6c-3,3-7,1-7,7c3,1,7,1,9,3c3,3,2,11-1,13c-3,2-6,2-9,2c1,6,2,14,5,20c0,1,2,2,2,3c1,3-2,4-4,5c1,5,3,10-1,14c-5-10-20,4-17-10c4-1,9-2,13-3c0-2-2-7-2-9c0-2,4-3,2-7c0-2-2-2-4-2c-1,2-2,4-4,5c-4-3-4-7-4-12c-2,0-4,0-6,0c-1,2-1,3-2,5c-1,0-1,0-2,0c-1-5-3-31-2-34c1-2,8-1,10-1c0-5,0-9,3-13c3,1,7,2,10,3c4-15,14-18,28-17c1-2,1-4,2-6c1,0,2,0,3,0c1,3,2,4,2,7Z"],
      ["#c7ada2", "M258,166c2-1,5-2,6-4c4-6-5-17-10-20c-4-3-11-5-16-7c0-1,0-1,0-2c-5-1-26,0-28-5c-1-3,4-7,6-7c6-2,14,1,20,3c26,9,41,26,44,53c8-3,4-12,12-13c1,5,2,10,2,15c2,0,4,1,6,1c-5,14-14,20-28,13c0-2,0-3,0-5c3-1,5-1,8,0c-2-10-3-11-13-12c-1,9-12,8-16,2c-1-2-1-6-2-7c-3-4-7,0-7-8c-10-1-12,5-21,8c1,15-15,10-16,5c0-1,1-4,1-5c3-1,6-1,9-2c0-2-1-5-2-6c-4-4-21,0-16-10c-5-7-4-14,5-16c5,7,16-2,17,13c2,0,4,1,6,1c0,1,0,2,0,3c-1,1-3,1-4,2c0,1,0,3,0,4c3,1,5,1,8,2c2-8,12-14,20-8c4,2,5,8,9,10c0,1,0,1,0,2Z"],
      ["#ba171d", "M135,101c0-1,0-1,0-2c1-1,1-1,7-4c3,3-1,11,4,14c3,1,7,0,10,2c5,3,14,15,9,20c-1,1-5,2-6,3c-3,3-6,6-9,9c-4,3-15,12-19,13c-4,0-11-2-11-7c-8-3-6-7-4-14c1,0,1,0,2,0c0-1-2-6-2-6c-3-2-10,2-11-2c-2-4,1-7-4-16c3-4,5-5,8-8c1-1,1-4,2-5c3-6,12-8,17-4c4,3,2,5,7,7Z"],
      ["#f6d78f", "M101,310c-17,0-34,0-51,0c0-1-1-3-1-4c9-5,18-4,28-4c1,0,3,0,3-1c3-8-16-67-21-76c-2-3-5-5-8-6c0-1,1-3,1-4c5-1,16-4,22-2c5,4,6,10,8,16c11,26,19,52,19,81Z"],
      ["#770715", "M34,51c0-7,0-15,9-15c2-6,5-5,11-4c2-8,4-8,12-8c0-1,2-5,3-6c1,0,3,0,4,0c8,0,13-1,20-2c2,0,7,2,9,1c2-1,4-5,6-5c11,1,7,10,1,13c-1,0-2,1-2,1c-13,5-30,2-43,7c-6,2-9,7-16,7c-4,8-8,15-8,24c-3,1-5,3-7,4c-1,1-6,1-8,1c0,0-2,1-2,1c-4,4-7,19-17,19c-2,15,6,14,9,25c2,7,3,52,1,58c0,3-3,5-5,7c-2-1-5-3-6-5c0,0-1-40-1-41c1-4,5-10,2-14c-1-1-5-2-6-3c0-9,0-19,0-28c6-2,2-4,5-7c1-1,4-1,5-2c3-3,2-8,9-8c2-8,3-10,8-15c4-4,1-5,7-5Z"],
      ["#063728", "M333,126c1-5,2-6,3-10c1-3,0-9,0-12c-1,0-1,0-2,0c-1-5-1-10-1-15c-1,0-2,0-3,0c-1,0-2,0-2,0c-6,0-12-8-19-10c-7-2-14-1-21-3c-5-1-10-3-17-3c-13-1-36,3-48-1c-1,0-1-1-2-1c-5-2-8-1-10-6c2-2,5-4,6-7c4,1,8,4,12,5c7,1,13-2,19-3c10-1,24,0,34,2c9,2,19,8,29,5c0-1,0-3,0-4c-4-1-4-2-5-6c-5-1-9-1-12-5c4-8,11-3,16,0c2,1,3,1,5,2c1,2,2,4,3,5c2,2,4,3,6,5c1,3-1,6,0,9c1,0,1,1,1,1c1,1,5,1,6,2c1,2,1,4,2,5c1,2,4,3,5,5c0,1,1,3,1,3c2,2,6,1,8,2c1,1,2,3,2,4c0,4-3,7-3,11c0,3,2,6,1,9c0,1-1,2-1,2c-1,1-5,2-6,3c-3,2-3,5-7,6Z"],
      ["#520d0f", "M309,182c4,9,5,53,5,64c3,1,4,2,5,5c0,3-1,6-1,9c-2,11,1,22-1,32c0,2-1,4-3,6c-4,4-11,1-17,3c-3,0-2,4-7,4c-13,1-9-9-1-13c1,1,1,1,5,4c3-1,7-2,10-4c2-1,2-4,5-6c0-4-2-10-1-14c1-3,4-6,2-9c-1-2-4-3-5-7c-1-2,0-5,0-8c1-13-6-22-5-33c-14-2-6-7-14-10c-1,5-4,6-6,11c-4-1-5-2-8-5c2-5,3-11,6-16c13,2,24-11,25-23c0-3-1-6,2-8c2-3,4-2,6-1c1,5,7,19-2,19Z"],
      ["#063728", "M103,58c-15-1-20,15-25,0c-3,0-25,1-25,1c-3-1-3-5-4-7c22-11,25,1,41-3c6-2,12-7,18-8c9,0,14,9,22,11c4,2,9,0,13-1c12-3,26,5,38,5c14,0,17-12,33-2c1,1,3,3,3,4c0,2-1,3-2,4c-5,8-7-3-12-2c-6,1-10,8-17,8c-2,1-5,0-8,0c-7-1-13-4-20-5c-9-1-20,2-28,0c-5-1-5-4-10-4c-6-1-4-3-7-6c-2-2-9-2-10,1c0,1,0,3,0,4Z"],
      ["#dae2f1", "M189,39c0-1,0-1-1-8c7,0,13,0,16,7c5-1,30-3,33-2c3,1,3,3,3,5c5,0,10,0,15,2c0,1,0,1,0,2c4,1,16,2,18,6c1,2,1,3,2,5c2,2,3,2,3,5c-11,0-21,0-32,0c0-3,1-5,1-8c-8-6-20,10-24-6c-8-2-18-6-26-5c-5,1-8,4-14,3c-4,0-8-4-13-4c-3,0-6,2-9,3c-6,1-19,1-25,1c-5-1-8-4-12-6c-4-1-8-2-12-3c-3-11,11-3,16-3c3,0,4-4,9-3c5,2,5,7,12,7c4,0,6-3,10-4c7-3,16-1,23-4c3,3,3,5,3,9c1,0,3,1,4,1Z"],
      ["#fbf7e7", "M273,188c0,2,0,3,0,5c1,0,1,0,5,2c-1,3-2,6-3,9c-5,0-3-3-7-4c-1,0-5,1-7,1c-10,2-19,1-29-1c-1,0-4,0-5,0c-3-2-3-8-3-11c-10-2-6-7-4-13c1-2-1-4,0-5c1-2,14-9,16-9c8-1,4,3,8,6c2,1,5,2,6,3c1,2,1,5,3,7c4,6,12,5,14-2c10-1,13,2,13,12c-3,1-4,1-7,0Z"],
      ["#1d694f", "M334,186c-1,1-1,1-4,6c6,4,3,22,3,30c0,6,4,37-7,35c-1,0-6-1-7-2c-1-1-1-5-2-6c-1-2-2-2-3-3c-5-7-2-42-3-52c0-4-4-9-2-12c2-4,9-6,12-10c1,0,3,1,3,1c1,1,6,12,6,12c1,0,3,1,4,1Z"],
      ["#780614", "M329,192c2-2,3-4,5-6c1,0,3,1,4,1c0,1,0,1,0,2c4,1,5,3,6,7c2,0,3,0,5,0c0-2,1-7,4-8c5-1,11,18,26,15c15-3,12-17,5-26c14-16,21,12,18,19c-1,2-3,3-5,3c0,2-1,9-2,10c-4,5-26,4-32,2c-11-3-3-9-21-8c-1,3-2,7-1,11c1,7,11,20-2,23c0,8-1,16-3,24c-7-3-4-58-4-68c-1,0-2-1-3-1Z"],
      ["#410a06", "M106,267c0-5,0-10-1-15c0-2-1-3-2-5c-1-3-1-17,0-20c1-2,4-1,6-1c1,0,5-1,6,1c2,4,0,76-1,83c-4,0-9,0-13,0c-2-17-4-36-9-52c-2-10-8-18-9-27c0-5,5-6,8-4c0,0,2,5,2,5c1,4,3,6,4,9c3,8,5,18,5,26c1,0,3,0,4,0Z"],
      ["#dc2125", "M281,108c6,2,9,4,8,11c13,1,12,12,15,21c1,3,2,4,3,7c1,4,0,9,0,13c0,0,0,0,3,1c0,1,0,1,0,2c-3,1-5,2-8,3c-5-14-7-31-18-42c-3-3-7-3-7-8c-2,0-3-1-5-2c-5-2-9-5-14-7c-4-2-10-3-13-5c-2-1-2-2-3-4c5-3,1-7,5-10c3-2,21,0,26,1c4,1,7,4,11,5c4,1,9,0,13,0c3,8,11,7,11,15c0,0-3,0-3,0c-1,0-2-3-4-4c-5-4-16-3-20,3Z"],
      ["#920f1f", "M112,97c-2,4-11,11-10,15c0,2,3,5,4,8c1,3-1,6,1,9c-5,1-12,3-18,3c-6-1-10-7-21-7c1,12-4,16-15,17c-3-10,0-16,11-17c2-7-2-10-8-13c0-3,0-5,0-8c3,0,13,0,14-2c1-1,1-6,3-7c2-1,7,1,9,1c2,0,6-1,8-1c4,1,2,9,7,10c5,1,8-7,15-8Z"],
      ["#520d0f", "M189,295c2,0,3,1,5,1c1,5,3,9,3,14c-14,0-27,0-41,0c0-2-1-4-1-6c-7-1-15,3-19-3c-1-1-2-3-2-4c0-3,2-8,2-11c0-8-1-16-1-23c0-6,1-11,1-17c0-8-1-17,0-24c1-4,2-7,5-9c1,0,1,0,5,2c-1,6,6,9,5,12c0,2-5,4-4,7c1,4,5,3,5,8c0,6-4,9-5,13c0,3,1,7,1,10c0,3-2,5-3,8c0,4,0,20,4,22c0,0,6-2,6-2c1,1,2,6,3,7c1,1,4,0,5,1c6,3,9,8,17,6c5-1,2-10,9-10c0-1,0-1,0-2Z"],
      ["#e1eff8", "M109,42c1-2,2-4,3-6c10,1,18,7,24,8c6,0,19,0,25-1c2-1,5-2,7-3c5-1,12,4,17,4c4,0,7-2,10-2c9-1,28,1,30,11c3,0,6,0,9,0c2-1,14-6,14,1c0,2-1,4-2,6c-2,3-8,4-11,4c-13,2-19-11-31-13c-7-1-10,3-17,5c-12,3-25-4-38-4c-5-1-11,2-16,2c-10-1-15-11-24-12Z"],
      ["#db2024", "M182,265c-1,0-3-1-4-1c-3,1-5,4-7,6c-1,0-4,1-5,2c-1,1-1,5-1,6c-2,6-7,17-14,17c-2,0-4,0-5-1c-2-3-1-9-1-12c0-2-1-7-1-9c1-3,3-5,3-7c0-3-1-5,0-7c1-3,3-4,5-6c6-8,5-11,16-15c-2-6,0-8,3-13c10,2,10,9,11,18c-3-1-5-1-8-2c-1,5-2,11-3,16c6,1,10,0,11,8Z"],
      ["#520c0e", "M97,225c1,0,3,0,4-1c1-1,7-14,7-15c-1-3-4-2-5-6c4-4,1-10,1-15c0-2,1-4,2-6c2-9-2-16,2-24c1-1,0-3,1-5c2-2,6-3,8-5c3,1,5,2,7,5c-1,2-1,4-2,6c-2,0-3,0-5,0c-2,5,1,7,1,12c0,2-2,4-2,7c0,7,1,47-3,49c-2,1-7,0-9,0c0,6-1,12,0,18c0,2,1,3,2,5c2,4,1,13,1,17c-2,0-5,2-6,0c0-1,0-1,0-2c1-8-3-19-6-27c-2-4-4-6-5-11c-3,1-5,1-8,3c-1-2-1-2-5-11c2-2,3-4,5-6c1,0,3,1,4,1c1,2,1,5,2,7c5-1,6-4,10-4c0,3-1,5-1,8Z"],
      ["#650a0b", "M189,126c3-4,5-7,10-7c2,4,2,6,6,7c-1,14-4,9-9,15c-1,2,0,6-2,8c-10,13-11-4-14-8c-2-2-3-2-4-6c-3,0-5-1-8-1c-1,6-3,8-8,11c1,2,3,4,3,7c-1,0-1,0-2,0c0-1,0-1,0-2c-3,1-7,1-10,2c0,1,0,1,0,2c-6,3-10,6-14,12c-3-1-8-2-8-5c0-2,0-4,2-5c1-1,3-2,4-3c9-6,16-15,25-21c1-1,3-1,5-1c0-5,0-9-2-13c5-2,8,1,12,3c0,1,0,1,0,2c3-1,6-1,9-3c4,4,4,4,5,6Z"],
      ["#fbfdfd", "M227,310c-10,0-20,0-30,0c-6-14-1-10-2-21c-1-13-10-20,6-28c4-2,11-6,14-1c0,0,0,1,0,2c2,5,0,12,2,18c1,5,2,10,4,15c2,6,5,9,6,15Z"],
      ["#db2125", "M163,152c-1-1-1-1-4-7c5-4,5-4,7-4c1-2,1-5,2-7c6,0,10-2,10,6c1,0,2,1,3,1c0,3-1,5-1,8c0,2,1,5,0,8c-1,2-9,4-12,10c-3,5-4,22-8,24c-10,8-13-19-23-24c2-5,8-13,14-13c0-1,0-1,0-2c4-2,6-2,10-2c0,1,0,1,0,2c1,0,1,0,2,0Z"],
      ["#731221", "M92,96c-7,1-12,1-19,0c-4,10-7,8-17,8c0,3,0,5,0,8c4,1,7,2,9,5c6,9-10,9-12,14c-2,6,4,15-6,18c-3,1-4-5-5-7c-4-13-6-14,8-17c1-4,1-7,2-11c-2-1-10-3-11-4c-4-4,5-8,7-9c2-2,3-4,5-6c4-4,13-7,19-8c5,0,14,0,19,1c3,0,4,3,7,3c0-1,1-2,1-3c1,0,3,0,4,0c1,4,3,6,4,9c2,5-8,9-11,9c-4-5-4-5-4-10Z"],
      ["#21624b", "M98,92c-1-1-4-2-5-3c-4-2-23-2-27-1c-3,1-11,6-13,8c-2,1-3,4-5,6c-3,3-7,1-7,7c3,1,7,1,9,3c2,2,2,3,2,5c0,9-4,9-11,10c-1-5-1-10-2-15c-9-1-12,0-10-10c10-2,10-2,9-12c4-3,7-2,12-1c1-2,1-4,2-6c7,1,19,1,19-8c4-1,5-4,7-7c2,1,5,3,7,4c3,1,14,1,19,2c2,7,4,13-5,14c0,1-1,3-1,4Z"],
      ["#fbfcfb", "M116,135c9,1,16-4,23-10c1-2,3-4,4-5c0,0,2,0,2,0c3-2,1-11,3-11c8-2,17,9,18,16c1,1,0,5-1,6c-1,1-5,2-7,4c-5,4-10,9-16,13c-6,5-9,11-18,6c-2-1-4-2-4-5c-8-3-6-7-4-14Z"],
      ["#f8e8f0", "M204,23c12,5,24,2,36,5c6,1,11,4,16,7c6,2,12,3,17,6c8,4,16,9,24,13c2,1,7,2,9,3c2,2,3,6,6,8c-1,1-1,3-2,4c-9-1-27-3-33-9c-4-3-4-9-7-11c-4-2-11-3-15-4c0-1,0-1,0-2c-6,0-15,1-16-6c-5,1-21,3-25,0c-2-2-2-5-4-7c-3-2-6-4-6-7Z"],
      ["#1d6a50", "M132,172c3,4,6,10,4,15c-1,2-3,2-3,5c-1,4-1,10-1,15c-2,1-5,2-7,3c0,2,0,3,0,5c1,0,3,1,4,1c-1,5-3,7-4,13c-4,0-8-2-10-6c-1-3-1-40,0-46c0-2,2-5,2-7c0-3-1-7-2-10c3-2,3-2,7-2c1-1,1-3,2-4c2,1,4,1,6,2c-1,7,2,8,8,11c-2,2-3,5-6,5Z"],
      ["#860d12", "M66,152c9-6,1-11,10-14c1,0,1,0,2,0c0,0,1,0,1,0c5,0,5,3,8,5c5,3,16,3,20,5c0,1,0,1,0,1c1,1,2,4,2,6c0,3-1,3-2,6c-2,5,1,10,1,15c0,1-2,3-3,4c-6-2-12,1-17-1c0-6,1-11,1-17c-3-2-7-1-11-1c-1,3-2,5-5,5c-9,0-5-9-7-14Z"],
      ["#073728", "M247,89c-1,2-1,7-2,8c-4,5-18,2-24,4c-6,2-10,5-14,8c-3,3-13,5-11-3c1-2,6-6,8-8c2-2,15-9,18-9c3,0,6,1,8,0c2-1,3-3,4-4c2-1,9-4,11-5c7-3,13,0,19,0c4,0,10-3,13-1c1,1,1,3,1,4c4,0,11,0,15,1c4,1,3,3,2,6c-2,11-21,0-28-1c-6-1-13,0-20,0Z"],
      ["#145834", "M50,305c-2-3-2-5-2-8c2-11,23,5,21-11c-1-8-3-10-6-17c-1-3,0-7-1-11c-1-3-3-6-4-9c0-2,0-7-1-8c-1-1-4-2-5-3c-3-3-4-12-5-16c6-6,10-2,13,5c5,9,26,71,20,75c-2,1-25,2-30,3Z"],
      ["#e5ab97", "M215,169c0-2-1-5-2-6c-4-4-21,0-16-10c-4-6-4-13,4-16c6,7,17-2,18,13c1,0,1,0,6,1c0,1,0,2,0,3c-1,0-1,0-4,2c0,1,0,3,0,4c3,1,5,1,8,2c4-14,24-13,26-1c1,7-13,15-13,2c-10-1-12,5-21,8c1,15-15,10-16,5c0-1,1-4,1-5c3-1,6-1,9-2Z"],
      ["#fbf7e7", "M292,164c-7,2-3,10-12,13c-2-11-8-23-12-33c9-8,1-10,18-8c1-2,1-3,2-5c3,1,4,2,5,5c4,6,14,37,9,43c-2,2-6,1-8,1c-2-5-2-10-2-16Z"],
      ["#e9af99", "M258,166c0-1,0-1,0-2c-6-2-5-6-9-10c-4-2-14-1-17,2c-1,1-2,5-3,6c-6,0-6,0-9-2c0-2,1-3,1-5c1,0,3-1,4-1c0-1,0-2,0-3c-3,0-6,0-8-4c-4-7,4-10,6-16c4,0,15-2,15,4c21,3,40,31,20,31Z"],
      ["#4c2723", "M333,126c1-5,2-6,3-10c1-3,0-9,0-12c-1,0-1,0-2,0c-1-5-1-10-1-15c-9,1-8,0-14-5c-6-5-6-6-4-14c-4-3-2-4-4-7c-2-3-4-1-5-6c-5-1-9-1-12-5c4-8,11-4,16,0c1,1,3,1,5,2c1,2,2,4,3,5c2,2,4,3,6,5c1,2,0,5,0,7c0,1,0,3,1,3c1,1,4,1,6,2c1,2,1,4,2,5c1,2,4,3,5,5c0,1,1,3,1,3c2,2,7,0,9,3c0,1,1,2,1,3c0,4-3,7-3,11c0,3,2,6,1,9c0,1-1,2-1,2c-1,1-5,2-6,3c-3,2-3,5-7,6Z"],
      ["#741221", "M11,194c6,4,8,5,9,12c-1,1-2,2-3,2c0,0-1,0-2-1c-2,0-6,1-8,0c-3-1-1-3-7-4c0-29,0-58,0-87c2,0,6,1,7,3c3,6-1,11-2,16c0,3,1,6,1,9c0,7-1,14-1,21c0,2,0,8,1,10c3,5,20,9,8,17c-1,1-2,2-3,2Z"],
      ["#69090b", "M338,289c9,4,16,3,26,3c0-1,0-3,1-4c3-3,29,0,35-1c3,0,1-3,5-3c0,4,0,7,0,11c-10,3-19,3-29,4c-7,1-13,2-19,3c-9,1-17,1-25,4c-2-2-3-4-5-6c4-3,6-7,11-8c0-1,0-2,0-3Z"],
      ["#f9f1e3", "M176,173c7-7-1-22,4-27c4,1,4,3,6,6c4-1,6-2,10-2c1,3,2,3,1,6c1,1,1,3,2,3c4,3,18-3,16,10c-3,1-6,2-9,3c0,3,1,5,1,8c-10,2-23,7-24-8c-2,0-5,1-7,1Z"],
      ["#20634c", "M0,232c0-10,0-19,0-29c2,0,3,0,5,0c1,1,1,3,2,4c4-1,7-1,11,0c3-3,4-2,8-2c5,12,10,17-6,21c0,1,0,2,0,3c3,1,6,2,9,3c0,1,0,3,0,4c-11,1-16-6-29-4Z"],
      ["#1d694f", "M37,91c4-15,14-18,28-17c1-2,1-4,2-6c10,0,7,20-15,16c-1,2-1,3-2,5c-4,0-8-1-11,1c2,11,1,11-10,12c0,2,0,5,0,7c1,1,3,1,4,2c0,7,1,12,3,19c-6,6-9-4-10-7c0-2-5-3-7-6c-5-10-1-9,5-16c2-2,0-9,3-13c3,1,7,2,10,3Z"],
      ["#fbfcfd", "M331,310c1-2,1-4,3-6c4-2,64-9,71-9c0,5,0,10,0,15c-25,0-49,0-74,0Z"],
      ["#fbfdfd", "M364,182c8-19,35,0,25,14c-12,18-40-2-30-11c1-2,3-3,5-3Z"],
      ["#f8f4f7", "M104,41c-3,8-20,11-27,9c-5-1-8-3-14-2c-7,0-13,5-20,5c-1-11,6-13,14-18c3-1,5-3,9-3c3,0,8,0,10,2c1,0,2,2,3,2c4,1,10-2,14-1c3,1,1,2,3,4c1,1,7,2,8,2Z"],
      ["#ba171d", "M219,251c1,3,2,4,5,6c-2,13-11,8-11,1c-2,0-4,0-6,0c-3-13,3-9,4-19c8,1,17,2,25,1c4-1,8-3,13-4c0,0,3,0,3,0c1,1,4,5,4,6c-1,2-2,3-4,4c-3,2-7,6-11,8c-3,1-18-3-22-3Z"],
      ["#7d3c35", "M305,250c5,0,6,0,9-4c1,0,3,1,4,2c0,1,1,3,1,3c0,5-2,10-2,15c0,7,0,14,1,21c0,2,0,4-1,5c0,2-1,4-3,6c-4,4-11,1-17,3c-3,0-2,4-7,4c-13,1-9-9-1-13c1,1,1,1,5,4c3-1,7-2,10-4c2-1,2-4,5-6c0-4-1-9-1-13c1-3,3-5,2-8c0-6-6-4-5-15Z"],
      ["#1f634b", "M40,300c-3,0-7,0-10,0c1-9,0-8,9-7c0,2,1,5,1,7ZM0,310c0-5,0-10,0-15c4,0,8,0,12-1c3,0,6-2,10-2c0,2,1,4,1,6c6,1,8,2,9,8c5,0,7-1,8-6c9,0,10,0,10,10c-17,0-33,0-50,0Z"],
      ["#c11318", "M121,113c0,9,3,12,7,20c-3,3-5,3-9,3c-5-14-12-4-14-9c-2-4,1-7-4-16c3-4,5-5,8-8c4-4,1-9,10-9c2,8,18,15,2,19Z"],
      ["#631a1f", "M117,159c-2,5,1,7,1,12c0,2-2,4-2,7c-1,8,3,25-1,32c-5-1-10-2-12-7c4-4,1-10,1-15c0-2,1-4,2-6c2-9-2-15,2-24c1-1,0-3,1-5c2-2,6-3,8-5c3,1,5,2,7,5c-1,2-1,4-2,6c-2,0-3,0-5,0Z"],
      ["#a00e16", "M177,216c12,12,18,18,34,23c1,7-2,5-4,10c-1,2,2,6,1,8c-1,3-10,9-13,7c-7-4-1-10,3-13c-3-16-14-5-18-12c-1-2-1-6-2-8c0-2-2-4-2-6c0-3,1-6,1-9Z"],
      ["#a31017", "M286,205c-1,5-4,6-6,11c-4-1-5-2-8-5c2-5,3-11,6-16c13,2,13-7,18-7c2,0,9,4,10,6c0,3-1,7-1,10c0,2,0,8-1,9c-1,2-10,2-12,0c-3-3,0-6-6-8Z"],
      ["#751222", "M329,192c2-2,3-4,5-6c1,0,3,1,4,1c0,1,0,1,0,2c2,1,4,2,5,4c1,5-3,4-4,7c0,2,1,5,1,7c1,3,0,5,1,8c1,7,10,20-2,22c0,8-1,16-3,24c-7-3-4-58-4-68c-1,0-2-1-3-1Z"],
      ["#bb171d", "M182,243c0-1,0-1,0-2c11-1,25,5,11,15c1,3,2,6,3,9c-4,5-5,12-13,9c-1-5-1-9-2-14c-3-1-7-2-10-3c1-6,2-11,3-16c3,1,5,1,8,2Z"],
      ["#c91519", "M302,166c-4-9-5-22-10-31c-2-3-5-8-8-10c-2-3-5-3-7-6c0-2,0-3,0-5c2-12,13-3,12,5c13,1,12,12,15,21c1,3,2,4,3,7c1,4,0,9,0,13c0,0,0,0,3,1c0,1,0,1,0,2c-3,1-5,2-8,3Z"],
      ["#c91417", "M174,145c1,2,3,6,3,8c-1,4-6,6-8,10c-2,7-5,14-6,22c0,2,0,4-2,5c-2,3-5,2-7,1c-5-2-8-11-9-16c13,1,6-16,24-18c0-7-3-15,7-15c0,1,0,2,0,3c-1,0-1,0-2,0Zm-26,21c1-4,1-6,4-9c1,1,3,1,4,2c0,5-3,7-8,7Z"],
      ["#063728", "M103,58c-15-1-20,15-25,0c-3,0-25,1-25,1c-3-1-3-5-4-7c8-4,14-6,23-5c4,1,6,2,10,2c6,0,11-3,17-3c2,4,4,7,4,12Z"],
      ["#680a0a", "M146,259c1-10,10-16,0-25c1-2,3-5,4-7c1-5-3-5,0-10c3,1,5,1,8,2c1-1,1-2,2-3c17,1,7,14,9,23c-4,1-8,3-11,5c-5,5-4,12-12,15Z"],
      ["#353b2e", "M189,295c1,0,1,0,5,1c1,5,3,9,3,14c-14,0-27,0-41,0c0-2-1-4-1-6c-6-1-22,4-21-7c1-9,11-7,15-2c2-1,4-1,6-2c1,2,2,6,3,7c1,1,4,1,5,1c6,3,9,8,17,6c5-1,2-10,9-10c0-1,0-1,0-2Z"],
      ["#1e664e", "M259,310c2-5,5-9,11-9c0-1,1-2,1-3c6,1,8,4,13,6c7,3,9-3,13-4c7-2,13,1,18-5c1,1,1,1,5,4c0,2-1,3-1,5c-5,1-6,1-7,6c-18,0-35,0-53,0Z"],
      ["#ddd7d6", "M236,193c8,0,19-3,26-1c1,0,3,1,4,2c1,2,1,4,0,5c-4,7-27,2-34,1c-1,0-4,0-5,0c-3-2-3-8-3-11c-7-1-9-7-4-12c5,1,5,5,6,9c4-1,8-3,11-1c0,3-1,5-1,8Z"],
      ["#860d12", "M56,104c5,1,6,4,10,5c8,4,18,3,12,16c-3,0-7,0-10,0c1,12-4,16-15,17c-3-10,0-16,11-17c2-7-2-10-8-13c0-3,0-5,0-8Z"],
      ["#fbf9e9", "M258,166c0-1,0-1,0-2c-5-2-5-7-10-10c-7-4-12-3-12-13c0-1-1-6,1-6c10-3,29,15,29,25c0,4-4,6-8,6Z"],
      ["#a00e16", "M151,190c4,1,7,1,11,0c0-11,3-32,18-32c1,10,1,10-2,14c-1,0-1,1-2,2c-3,5-4,11-5,17c-3,0-5,0-8,0c0,5,0,11,0,16c-10,0-7-5-7-13c-4-1-4,0-5-4Z"],
      ["#9e0e16", "M161,150c-3,1-7,1-10,2c0,1,0,1,0,2c-6,3-10,6-14,12c-16-6-5-10,3-16c4-3,9-7,13-11c2-2,9-10,12-9c1,0,2,2,2,2c4,5-4,11-7,14c2,2,3,3,3,6c-1,0-1,0-2,0c0-1,0-1,0-2Z"],
      ["#770614", "M241,29c3-5,7-11,14-7c1,1,3,4,4,5c0,0,1,0,1,0c3,1,12,1,14,4c1,1,1,4,3,4c4,2,14,1,12,8c0,3-2,6-5,5c-3,0-7-4-10-5c-6-3-27-13-33-14Z"],
      ["#751222", "M0,95c0-2,0-5,0-7c5-2,2-3,5-7c1-1,4-1,5-2c3-3,2-8,9-8c2-8,3-9,8-15c1-1,1-4,3-5c1-1,7,0,8,0c2-1,2-2,5-2c-1,7-3,6-3,15c-3,1-5,3-7,4c-1,1-6,1-8,1c0,0-2,1-2,1c-4,4-7,19-17,19c0,2-1,3-1,5c-1,0-1,0-5,1Z"],
      ["#f3272d", "M314,119c0,1,0,2,0,3c-15,8,2,9,5,14c1,1,1,4,1,5c-6,4-10,6-11-3c-2,0-3,0-5,0c-1-4-4-15-8-17c-2-1-6-1-7-2c-3-3,1-6-8-11c4-9,6-6,11-1c1,2,4,2,5,4c2,2,2,6,4,7c3,2,10,1,13,1Z"],
      ["#a73436", "M355,188c-1,0-1,0-2,0c0,0,0,0-1,3c-1,0-1,0-2,0c0,1,0,1-1,5c-1,0-1,0-5,1c-2-3-3-7-5-9c-7-6-12,0-16-15c-4,0-4,5-9,5c-2-5-3-10-3-15c5,2,9,3,15,3c0,1,1,3,1,3c1,1,5,2,7,3c4,3,4,7,7,12c1,1,2,2,3,2c3,1,4-4,8-4c1,2,2,4,3,6Z"],
      ["#c7ada2", "M238,133c-5-1-11-1-16-1c-22-1-11-16,8-10c5,1,35,8,26,17c-4,5-13-2-18-4c0-1,0-1,0-2Z"],
      ["#f8c2a8", "M280,188c-1-4-2-8-2-13c1,0,1,0,2,0c0,1,0,1,0,2c8-3,5-13,12-13c1,5,2,10,2,15c1,0,1,0,6,1c-5,14-14,20-28,13c0-2,0-3,0-5c3-1,5-1,8,0Z"],
      ["#770614", "M213,19c4-1,19-3,23-1c0,0,2,2,2,2c0,1-1,4-1,5c-4,11-37-2-44-6c0-2,1-4,1-6c7-2,16-2,19,6Z"],
      ["#f9e9f1", "M138,23c-9,3-18,1-27,0c8-9,18-5,27,0ZM103,41c-2,0-5-1-7-1c0-1-1-3-1-4c-5,0-11,2-16,1c-2-1-6-4-10-5c7-6,31-7,40-7c-3,8-11,5-6,16Z"],
      ["#860d12", "M155,212c0-2,1-4,1-6c2,0,5,1,7,1c0-5,0-11,0-16c3,0,5,0,8,0c1,4,1,9,2,13c2,8,8,14,3,22c-2,0-4-1-6-1c0-1-8-12-9-13c-1-1-5,0-6,0Z"],
      ["#860d12", "M82,214c-2,1-3,3-5,4c-4-8-22,3-28-6c-1-2-2-4-2-6c0-1,3-5,4-5c1,0,4,1,5,1c1,0,3-1,5-2c3,0,16,1,17,5c1,2,0,5,0,7c1,1,3,1,4,2Z"],
      ["#f5f3f7", "M188,31c1,3,1,5,1,8c-2,0-3-1-5-1c-1-4-3-13-2-16c4-11,31,5,32,15c-8,5-10-1-16-4c-3-1-7-2-10-2Z"],
      ["#630a0b", "M338,289c11,4,14,2,25,3c2,0,5,2,5,5c0,0,0,3-1,3c-5,4-27,3-35,6c-2-2-3-4-5-6c4-3,6-7,11-8c0-1,0-2,0-3Z"],
      ["#d92226", "M272,212c3,1,5,3,8,4c1,11-5,14-12,21c-3,2-5,4-8,5c-9,2-9-7-4-11c2-2,5-3,7-5c4-3,6-9,9-14Z"],
      ["#083728", "M167,96c3,3,6,6,7,10c-4,4-7,6-7,12c-7,1-5-3-10-5c-4-2-8-2-11-3c-4-2-4-11-2-14c8,1,12,7,21,7c1-2,1-5,2-7Z"],
      ["#a73436", "M304,287c0-2-1-5-1-7c-17-3,0-14,3-20c1,0,5,2,5,3c1,3-2,10-2,13c0,2,2,8,1,10c-1,1-3,2-4,3c-3,3-2,5-8,6c0,1-4,2-5,2c-6,0-6-15,11-10Z"],
      ["#fbf8e8", "M273,188c0,2,0,3,0,5c2,1,3,1,5,2c-1,3-2,6-3,9c-6,0-9-5-9-10c-3-1-5-1-8-2c-3-13,9-8,9-16c10-1,13,2,13,12c-3,1-4,1-7,0Z"],
      ["#365243", "M204,126c-4-1-4-3-5-7c-5,1-7,4-10,8c-3-4-3-4-3-6c-4,1-8,4-11,2c0-1,0-1,0-2c-7-2-10-7-4-13c3,1,4,2,6,5c7-2,21-8,21,5c1,0,1,0,5,1c0,1,0,1,1,7Z"],
      ["#921020", "M0,116c2,0,6,1,7,3c3,6-2,12-2,18c1,7,5,41-5,41c0-21,0-41,0-62Z"],
      ["#b9181e", "M154,270c4,0,8,0,12,2c-1,16-22,40-21,8c7-2,8-3,9-10Z"],
      ["#cc2931", "M327,169c2-10,5-3,11-4c3,0,4-4,8-1c5,3,7,15,3,20c-1,1-2,3-4,3c-6-2-8-13-18-18Z"],
      ["#6d1521", "M42,196c-3,0-2,0-4-3c-6-11,12-10,15-1c2,6-4,9-5,14c-1,4,3,5,4,8c1,3-1,8-5,8c-3-1-4-7-8-9c1-5,4-9,6-14c-1,0-2-1-3-1c0-1,0-1,0-2Z"],
      ["#1e6349", "M138,167c-2,2-3,5-6,5c0,7-10,0-15,8c-1,0-1,0-2,0c1-9,2-11,0-20c3-2,3-2,7-2c1-1,1-3,2-4c2,1,4,1,6,2c-1,7,2,8,8,11Z"],
      ["#cc2931", "M226,295c1,0,3-1,4-1c1,3,3,5,4,8c7,0,8,1,8,8c-5,0-10,0-15,0c-2-5-12-20-9-26c5-8,15,1,8,11Z"],
      ["#e8ad98", "M256,173c3,0,7,0,10,0c1-3,2-6,3-9c14-1,11,12,8,13c-2,1-8-1-10-1c-2,16-26,0-15-10c2-3,3-3,6-2c0,3-1,6-2,9Z"],
      ["#770816", "M44,179c-1-1-3-1-4-2c1-4,2-7,3-10c0-3-1-10,0-12c0-1,3-1,3-2c0-1,0-3,1-4c2-5,6-8,12-8c0,3,1,5,1,8c-2,0-3,1-5,1c1,5,0,17-5,20c-1,0-5,0-6,0c0,3,0,6,0,9Z"],
      ["#e1eff8", "M104,41c-3,10-24,11-32,6c2-2,4-6,7-6c0-1,1-4,1-4c1-1,13-2,15-1c0,0,1,3,1,3c1,1,6,2,8,2Z"],
      ["#621b1f", "M333,126c1-5,2-6,3-10c1-3,0-7,0-10c0,0,0-1,0-1c0-1,3-1,3-2c1-2,0-10,0-13c15-1,8,6,7,15c0,3,2,9,0,12c-1,1-5,2-6,3c-3,2-3,5-7,6Z"],
      ["#520d0f", "M117,159c-2,7,2,11-2,19c-1,0-6-1-7-2c-4-5-2-18,1-23c2-2,6-3,8-5c3,1,5,2,7,5c-1,2-1,4-2,6c-2,0-3,0-5,0Z"],
      ["#f8f4f7", "M267,129c-5-1-12-3-12-9c9-5,9,3,14,5c2,1,5,2,8,2c1-2,2-3,3-5c3,1,6,2,7,5c6,15-9,8-16,10c-4-6-4-6-4-8Z"],
      ["#a00e16", "M195,243c4-1,6-3,8-6c3,1,5,1,8,2c1,8-3,5-4,10c-1,2,2,6,1,8c-1,3-10,9-13,7c-7-4-1-10,3-13c-1-3-2-5-3-8Z"],
      ["#741221", "M306,57c-5-1-9-1-12-5c8-17,44,22,24,19c-8-2-4-4-7-8c-2-3-4-1-5-6Z"],
      ["#830b12", "M98,217c-3,1-4,2-6,5c-2,0-3-1-5-1c-1-3-2-6-3-9c4-2,8-2,13-2c0-2,1-5,1-7c2,0,3,0,5,0c1,3,1,3,5,4c0,1,1,3,1,4c0,2-3,5-4,6c-2,2-3,6-4,8c-1,1-3,1-4,1c-1-4,0-5,1-9Z"],
      ["#f5f2e5", "M0,221c0-6,0-12,0-18c2,0,3,0,5,0c1,1,1,3,2,4c2,0,5-1,8-1c4,1,6,9,3,12c-5,4-12,3-18,3Z"],
      ["#770715", "M56,26c13,4-1,14-8,14c-4,8-5,12-14,12c0-7-1-16,9-16c2-6,5-5,11-4c1-2,1-4,2-6Z"],
      ["#3a5244", "M334,186c-5,9-11,11-16,0c-2,1-5,2-7,4c-7-10,5-11,10-18c1,0,3,1,3,1c1,1,6,12,6,12c1,0,3,1,4,1Z"],
      ["#0b231d", "M49,52c6-3,10-5,17-5c6,0,12,0,12,7c0,1,0,3-1,4c0,0-1,0-2,0c-3,0-21,1-22,1c-2-1-4-5-4-7Z"],
      ["#905d43", "M242,163c-24-2-1-19,10-6c1,1,3,3,3,4c2,7-13,15-13,2Z"],
      ["#670a0a", "M97,139c8,0,6-1,10-6c1-1,6-1,7,0c3,3,1,6,1,9c0,3,3,3,2,7c-4,9-9,2-12-1c-6-3-11,1-8-9Z"],
      ["#303a2c", "M15,111C9,109,2,97,5,91c0,0,0,0,1-1c4-5,10-8,14-15c1-2,2-5,4-6c2-2,5-1,7-1c-2,5-4,5-6,9c-2,3-1,7-5,10c-3,1-9,3-10,7c-1,4,3,6,4,9c1,3,1,6,1,8Z"],
      ["#a30f17", "M234,241c5-2,10-4,15-5c3,0,8,3,6,7c-1,3-5,3-7,5c-2,2-4,5-7,6c-8,4-8-9-7-13Z"],
      ["#0b231d", "M124,50c0,1-1,8-2,8c-8,2-6-4-10-5c-4-2-18,2-12-8c2-2,5-4,8-4c6,0,12,5,16,9Z"],
      ["#fbf7e7", "M204,117c2,6,7,5,8,12c4,1,8,0,11,2c-1,5-5,7-7,11c-2,0-12-1-13-2c0,0,0-1,0-1c-1-1,1-14,0-18c0-1,0-3,0-3c1-1,1-1,1-1Z"],
      ["#870e12", "M107,129c-6,1-11,2-17,3c-1-4-1-7-1-10c0-3-1-5-1-7c0-9,10-3,10,3c7,3,7,3,9,11Z"],
      ["#fbe7d8", "M287,142c1,5,2,10,2,15c-10,4-8-14-15-18c0-1,1-3,1-4c4,0,7,1,11,1c1-2,1-3,2-5c5,2,8,7,6,12c-2,0-5-1-7-1Z"],
      ["#780614", "M176,13c0,2,1,5,1,7c-25,15-41-16-1-7Z"],
      ["#ca2931", "M157,300c0-2-2-6,0-8c1,1,4,3,5,3c6,2,14-2,19,3c4,5,3,9-3,10c-9,2-13-7-21-8Z"],
      ["#621a1e", "M47,149c-1,0-3-1-3-1c-2-2-5-20-4-21c1-1,4-1,6-2c8-1,8,10,7,16c0,4-3,6-6,8Z"],
      ["#a73436", "M253,104c-5-1-9,0-11-6c5-4,1-4,3-8c2-4,17-2,20-1c-1,8-3,8-11,9c0,2-1,4-1,6Z"],
      ["#dc2125", "M149,181c14-1,6-18,18-14c-1,4-2,8-3,12c-1,7-1,17-11,12c-4-2-4-7-4-10Z"],
      ["#fbe7d8", "M297,153c5,5,11,20,5,26c-2,2-6,1-8,1c-4-10-3-18,3-27Z"],
      ["#fbc5ab", "M225,151c-7,0-10-4-8-11c3,0,8,0,10,1c8,4,7,29-7,19c0-2,1-3,1-5c1,0,3-1,4-1c0-1,0-2,0-3Z"],
      ["#fbe7d8", "M226,186c4-1,8-3,11-1c-1,9-3,8-5,15c-8,0-7-4-8-11c-7-1-9-7-4-12c5,1,5,5,6,9Z"],
      ["#52473c", "M125,85c0,1,0,3,0,4c-5,2-8,8-15,9c-5,0-21-17,15-13Z"],
      ["#d92226", "M109,122c-3-1-8-8-8-11c0-4,6-6,8-8c1-2,1-4,3-6c5,2,10,7,5,13c-1,1-4,2-5,3c-2,2-2,7-3,9Z"],
      ["#1d6a50", "M120,281c-2-11-3-25-1-37c0,0,0-2,1-2c1,0,3,1,4,1c-1,18,10,22-4,38Z"],
      ["#770816", "M338,204c1-8,4-8,11-8c3-21,21,5,8,8c-1,0-16,0-19,0Z"],
      ["#f8c2a8", "M183,241c6-1,9-1,13,4c0,0,3,2,3,3c2,5-20,22-16-7Z"],
      ["#770715", "M266,39c2-3,3-6,4-9c5,1,3,4,7,5c4,2,19,3,11,12c-1,1-3,1-4,1c-5-1-13-7-18-9Z"],
      ["#dc2125", "M187,286c-5,0-8-13,5-13c2,7,7,16,3,23c-6-1-8-4-8-10Z"],
      ["#803c35", "M305,299c-11,2-7,4-13,6c-5,2-13,0-9-7c1-3,3-5,5-6c8,5,9,0,17,2c0,2,0,3,0,5Z"],
      ["#ddd7d6", "M207,180c-15,3-15,3-21,0c-3-3-3-5-3-9c4-3,4-3,7-3c1,2,1,3,2,5c6,0,15-2,15,7Z"],
      ["#f8c2a9", "M53,142c-2-5-2-10,1-14c10-10,23,12-1,14Z"],
      ["#4f1213", "M175,123c3-1,6-1,9-3c1,1,3,3,4,4c-3,6-3,4-9,5c-1,1-2,2-3,2c-9,4-12-7-13-13c5-1,8,1,12,3c0,1,0,1,0,2Z"],
      ["#a73436", "M318,113c9-6,10,4,16,7c-1,3-1,6-2,9c-13,4-12-9-14-16Z"],
      ["#c91417", "M183,241c0,2,1,16,1,16c0,1-2,2-3,3c-3-1-7-2-10-3c1-6,2-11,3-16c3,1,5,1,8,2c0-1,1-1,1-2Z"],
      ["#e9b09b", "M280,177c8-3,5-13,12-13c2,5,1,11,1,16c-5,1-8,1-9,7c-1,0-3,0-4,0c0-2,0-2-3-11c1,0,2-1,3-1c0,1,0,1,0,2Z"],
      ["#fac4aa", "M71,151c0-5-1-9,3-12c4-2,12-1,13,4c0,2-5,9-7,10c-2,1-7-1-9-2Z"],
      ["#67090a", "M52,129c-2-4-2-6-1-10c2-16,21-1,13,6c-3,2-9,3-12,4Z"],
      ["#410a06", "M136,291c0-6,0-13,0-19c11-6,11,13,9,19c-3,0-6,0-9,0Z"],
      ["#820b12", "M191,129c0,1,1,5,1,6c0,1-5,2-6,2c-4,1-4,3-8,3c-1-2-1-3-2-5c-6,0-9,0-11-6c0,0,1-1,1-1c6,3,8,2,13,0c2-1,9,1,12,1Z"],
      ["#760815", "M103,88c1,4,3,6,4,9c1,4-8,10-11,9c-1,0-2-3-3-4c0-1-2-3-2-5c0-3,7-5,8-9c1,0,3,0,4,0Z"],
      ["#0b231d", "M151,296c0,1-1,6-1,6c-7,6-19,1-15-8c1-2,2-3,4-4c5,0,9,3,12,6Z"],
      ["#cc272f", "M182,243c-12-2-20-5-11-18c10,2,10,9,11,18Z"],
      ["#f9c3a9", "M98,147c25-2,2,31-2,10c0-4,0-7,2-10Z"],
      ["#dc2125", "M217,284c-2-7-4-13-1-20c10,3,11,8,10,17c-1,0-1,0-9,3Z"],
      ["#bd9788", "M238,135c1-3,1-5,3-8c5,0,23,5,15,12c-1,1-2,2-3,2c-5,0-10-4-15-6Z"],
      ["#f1e1e7", "M61,47c-11,6-11,6-18,6c-1-7,7-20,15-16c0,4,0,7,3,10Z"],
      ["#cc2931", "M252,236c9-18,26-3,9,5c-4,2-9,0-9-5Z"],
      ["#c6aca0", "M41,127c-1-2-2-16,0-17c1,0,3,0,4,0c1,1,4,1,6,2c3,3,1,12-3,14c-2,1-5,1-7,1Z"],
      ["#780614", "M145,14c1,3,1,5-1,8c-8,9-29-13-7-10c3,0,5,1,8,2Z"],
      ["#f8f4f7", "M218,289c3,5,9,16,9,21c-5,0-7-3-10-7c-1,1-2,3-3,4c-2,0-3-1-5-1c-1-6-1-6,0-8c7,0,7-3,9-9Z"],
      ["#905d43", "M219,150c-4,4-8,3-13,2c-5-1-5-8-2-11c7-6,14,3,15,9Z"],
      ["#1d6a50", "M121,305c-11-12,8-17,14-6c2,3,1,5-2,5c-4,0-8,0-12,1Z"],
      ["#410a06", "M311,163c1,4,4,12,3,16c-2,6-10,2-12-2c-3-6,2-16,9-14Z"],
      ["#b9171d", "M254,98c4-1,8-2,11-1c7,1,7,9,1,12c-2,1-12-3-13-5c0-1,1-5,1-6Z"],
      ["#5c1e20", "M51,96c2,4,10,13,4,17c-1,1-2,1-4,1c-2-1-3-2-5-3c-1,0-4,0-5-1c-4-4,9-10,10-14Z"],
      ["#4f362d", "M298,95c3,1,5,1,8,1c0-1,1-1,1-2c1,1,3,1,4,2c-1,2-1,4-2,6c5,2,11,5,13,10c-11,3-11-4-17-9c-4-3-7-2-7-8Z"],
      ["#063728", "M53,65c-18,7-18-16-5-13c5,2,5,9,5,13Z"],
      ["#4d1313", "M20,206c-4,3-4,1-8,1c-12,1-9-12-3-13c1,0,6,2,7,3c3,2,4,5,4,9Z"],
      ["#c7ada2", "M206,171c2-1,5-2,8-3c2,0,4,1,6,3c8,11-18,15-14,0Z"],
      ["#711321", "M136,194c6,4,5,6,4,13c6,1,7,0,7,7c-4,2-5-1-10,3c-4-4-3-19-1-23Z"],
      ["#fbf8e8", "M280,122c6,2,12,13,6,15c-2,1-9-1-11-2c-1-9,2-7,5-13Z"],
      ["#860d12", "M296,188c1,1,4,3,4,4c2,7-11,21-12,7c-1-6,3-8,8-11Z"],
      ["#452b25", "M106,164c3-14,3-8,11-16c3,1,5,2,7,5c-1,2-1,4-2,6c-6-1-11,2-16,5Z"],
      ["#68090b", "M193,19c0-2,1-4,1-6c5-1,9-1,14,0c1,4,1,11-5,11c-2,0-8-4-10-5Z"],
      ["#670a0a", "M72,149c-3,3-5,4-9,2c-14-4,7-26,9-2Z"],
      ["#145834", "M36,130c-3-6-6-13-3-19c1,0,5,0,6,0c1,1,6,19-3,19Z"],
      ["#bd9788", "M269,164c14-1,11,12,8,13c-2,1-8-1-10-1c-1-4,0-8,2-12Z"],
      ["#cc2931", "M152,155c-1,6-3,13-9,16c-2-1-4-3-6-4c2-6,8-14,15-12Z"],
      ["#b0181f", "M302,166c-3-7-9-19,4-19c2,4,1,9,1,13c1,0,2,1,3,1c0,1,0,1,0,2c-3,1-5,2-8,3Z"],
      ["#eddce0", "M298,55c10,2,7,4,14,10c-1,1-1,3-2,4c-5,0-9,0-13-3c2-4,2-7,1-11Z"],
      ["#f8f4f7", "M297,66c-3,0-10-1-10-4c-3-15,21-9,10,4Z"],
      ["#e2f0f9", "M278,61c-7,0-21-1-21-10c6,0,21,2,21,10Z"],
      ["#355546", "M305,310c2-11,3-8,10-15c2,1,3,3,5,4c0,2-1,3-1,5c-4,1-7,1-7,6c-2,0-5,0-7,0Z"],
      ["#c52a31", "M286,95c3-2,7-1,11-1c3,8,11,7,11,15c-5,0-4-3-7-5c-8-4-9,2-15-9Z"],
      ["#472a24", "M15,111c-4-1-5-4-7-7c-5-7-5-13,2-18c1,1,3,1,4,2c-6,8-3,7,0,15c1,2,1,5,1,8Z"],
      ["#c81417", "M293,297c-17-15,23-14,11-4c-2,2-8,3-11,4Z"],
      ["#ba171d", "M151,190c4,1,8,1,12,1c0,5,0,11,0,16c-10,0-7-5-7-13c-4-1-4-1-5-4Z"],
      ["#820b12", "M56,158c-5,0-8-5-10-9c4-4,7-8,13-8c0,3,1,5,1,8c-2,0-3,1-5,1c0,3,1,5,1,8Z"],
      ["#bb171c", "M285,123c-12-1-7-14-5-15c3-1,8,4,9,6c1,3-2,7-4,9Z"],
      ["#cc2931", "M278,116c-2,0-10-3-11-5c-1-2,2-7,4-8c0,0,8,3,9,3c0,4-1,7-2,10Z"],
      ["#921020", "M305,210c-12-3-9-11-5-20c9,1,5,13,5,20Z"],
      ["#621b1f", "M305,250c0-4,0-8,0-12c2-1,5-1,7-2c5,8,3,16-7,14Z"],
      ["#840c12", "M0,116c13,3,8,20,0,17c0-6,0-11,0-17Z"],
      ["#55473c", "M308,300c-3,12-5,13-15,5c3-7,8-7,15-5Z"],
      ["#864a3b", "M244,153c4,20-21,6-10,1c4-2,7-2,10-1Z"],
      ["#a00e16", "M143,121c-16-5,2-23,5-9c1,4-2,7-5,9Z"],
      ["#921020", "M105,122c-19-10,2-26,7-24c-2,4-8,7-9,11c-2,6,4,7,2,13Z"],
      ["#fbc5ab", "M256,173c1-7,6-12,13-10c1,9-4,15-13,10Z"],
      ["#eeb59e", "M202,153c-15,2-6-20,0-15c1,1,2,2,2,3c0,4-1,8-2,12Z"],
      ["#c91417", "M162,282c-2-1-8-3-9-5c-4-9,8-7,13-5c0,4-1,7-4,10Z"],
      ["#780614", "M84,212c4-3,8-2,13-1c2,7-3,10-9,11c-1-3-2-7-4-10Z"],
      ["#57463b", "M259,310c1-5,6-9,11-9c0-1,1-2,1-3c3,0,5,0,6,3c-7,7-8,10-18,9Z"],
      ["#cc2931", "M311,163c5,1,16,3,11,11c-2,2-5,4-8,4c-2-5-3-10-3-15Z"],
      ["#741221", "M137,166c-13-4-8-13-2-13c2,0,6,4,7,6c-2,2-3,5-5,7Z"],
      ["#9d0e17", "M170,222c-5-2-7-5-9-10c-2,0-4,0-6,0c0-2,1-4,1-6c10,1,15,6,14,16Z"],
      ["#0b231d", "M204,58c1-1,3-5,4-5c1,0,8,3,9,4c1,3-3,9-6,8c-3-1-5-5-7-7Z"],
      ["#6c090e", "M310,52c0,1-1,3-2,4c-2,2-11,0-13-2c-4-5,6-7,9-6c2,1,4,2,6,4Z"],
      ["#670a0a", "M351,203c-4-18,17-9,9-1c-3,3-6,2-9,1Z"],
      ["#f9e9f1", "M183,20c0,3-1,7-1,10c-6,2-12-2-12-8c5-2,8-3,13-2Z"],
      ["#601c1f", "M29,68c1-4,1-7-1-11c2-2,8-1,11-1c0,3,1,5,1,8c-4,2-7,3-11,4Z"],
      ["#770614", "M376,298c-10,6-14-8-9-10c8-5,6,5,9,10Z"],
      ["#9d0e15", "M145,288c3,0,6,0,7-3c18,3-7,20-7,3Z"],
      ["#424f41", "M138,167c-2,2-3,5-6,5c0,1,0,1,0,2c-1,0-1,0-2,0c-1-5,0-10-6-12c1-5,1-5,2-7c1,0,3,1,4,1c-1,7,2,8,8,11Z"],
      ["#b42024", "M170,162c0-4,3-6,6-9c-1-3-2-5-2-8c1,0,1,0,2,0c0-2,1-3,1-5c1,0,3,1,4,1c0,3-1,16-2,17c-2,2-7,3-9,4Z"],
      ["#a73436", "M227,310c0-6,15-15,15,0c-5,0-10,0-15,0Z"],
      ["#cc2931", "M195,296c-18-1-1-23,1-9c0,3,0,6-1,9Z"],
      ["#f8f4f7", "M252,179c1,0,5,1,6,2c2,1,1,11-1,12c-1,1-5,0-7,0c0-5,1-9,2-14Z"],
      ["#fbe7d8", "M267,176c10-1,13,2,13,12c-1,0-2,1-3,1c-3-2-3-2-4-4c-1-4-3-4-6-6c0-1,0-2,0-3Z"],
      ["#780614", "M55,215c-22-4,8-29,0,0Z"],
      ["#751222", "M0,95c0-2,0-5,0-7c6-2,3-9,10-9c1,4,2,10-4,10c0,2-1,3-1,5c-2,0-3,1-5,1Z"],
      ["#db2125", "M292,213c-4-1-8-3-6-8c1,0,1,0,4,1c1,2,1,5,2,7Zm11,15c-3-3-11-11-11-15c3,0,6,1,9,1c0,5,0,9,2,14Z"],
      ["#670a0a", "M80,226c-1-3-2-5-3-8c13-14,14,8,3,8Z"],
      ["#5f1c1f", "M11,85c-2-7,0-16,10-13c0,6-5,11-10,13Z"],
      ["#f8eef4", "M201,263c9-9,17-6,14,7c-6-2-7-6-14-7Z"],
      ["#f8f4f7", "M189,189c1,2,2,4,2,6c1,4-2,10-7,6c-2-2-2-11,1-12c0,0,3,0,4,0Z"],
      ["#b9171d", "M303,280c-1,0-5-1-5-1c-4-5,0-19,7-8c2,3,0,6-2,9Z"],
      ["#f3edf4", "M9,208c-1,0-1,0-5,3c1,7,1,7,2,9c-2,0-4,1-6,1c0-6,0-12,0-18c2,0,3,0,5,0c1,2,2,4,4,5Z"],
      ["#670a0a", "M270,30c-2,7-4,10-11,6c0-9,2-12,11-6Z"],
      ["#522b26", "M195,305c-6-2-7,3-12,1c0-4,1-9,6-9c0-1,0-1,0-2c2,0,3,1,5,1c0,3,1,6,1,9Z"],
      ["#cc2931", "M148,266c7,4,8,14-2,13c-2-5-2-9,2-13Z"],
      ["#2a5c49", "M32,189c1-4,2-2,4-4c1-1,2-6,3-8c2,1,4,1,6,2c0,2,1,4,1,6c-3,1-5,2-9,2c0,1-1,2-1,3c-1,0-3-1-4-1Z"],
      ["#cc2931", "M279,92c-5,3-10,7-16,5c1-3,1-5,2-8c6,0,9,0,14,3Z"],
      ["#750e1e", "M333,126c1-8,1-10,10-10c0-2,0-2,1-11c1,0,1,0,2,0c2,13,2,9-6,15c-3,2-3,5-7,6Z"],
      ["#8f0f1c", "M192,231c5,1,8,3,11,7c-3,5-5,5-10,5c-1-4,0-8-1-12Z"],
      ["#f8f4f7", "M211,202c-3-4-6-7-10-9c0-1,0-1,0-2c7-4,14,2,14,9c-1,0-1,0-4,2Z"],
      ["#20624b", "M16,183c-1-1-3-2-4-3c4-10,6-4,14-6c1,1,1,3,2,4c-3,3-8,1-12,5Z"],
      ["#0f3728", "M179,310c2-6,18-10,18,0c-6,0-12,0-18,0Z"],
      ["#f8f4f7", "M232,219c1-3,2-5,5-5c0,1-1,3-1,4c-1,0-3,1-4,1Zm0,0c-1,6-4,11-11,8c0-2,1-4,1-6c3-1,7-2,10-2Z"],
      ["#ba171d", "M163,152c-1,0-1,0-2,0c0-1,0-1,0-2c-4,1-7,2-11,2c-4-15,10-9,13,0Z"],
      ["#dc2125", "M120,117c0-3,0-5,3-6c13-5,8,17-3,6Z"],
      ["#780614", "M0,203c0-3,0-7,0-10c4-2,6-4,10-2c0,5-4,7-6,12c-1,0-3,0-4,0Z"],
      ["#751222", "M339,90c8-1,11,2,9,10c-10-1-9,0-9-10Z"],
      ["#f8f4f7", "M370,192c0-4,0-6,4-8c1,1,1,1,7,4c-1,7-5,7-11,4Z"],
      ["#9a3636", "M144,107c-12-1-13-6-2-12c3,3,1,8,2,12Z"],
      ["#363529", "M228,99c3-3,12-8,17-8c0,2,1,3,1,5c-6,4-11,4-18,3Z"],
      ["#f8f4f7", "M225,209c0,2,1,3,1,5c-1,1-5,4-6,4c-6,0-9-10,5-9Z"],
      ["#ddd7d6", "M225,189c-7-1-11-6-5-12c6,2,7,6,5,12Z"],
      ["#fbc5ab", "M223,131c5,0,10-1,15,2c-1,1-1,3-2,4c-6,0-13,2-13-6Z"],
      ["#dae2f1", "M95,36c0,1,0,2,0,3c-22,9-19-7,0-3Z"],
      ["#dc2125", "M306,259c-2,8-5,7-10,12c-1-1-3-2-4-3c1-6,3-5,9-5c1-3,1-4,5-4Z"],
      ["#a00e16", "M119,136c-2-2-2-3-1-6c2-8,21,4,1,6Z"],
      ["#fbe7d8", "M252,156c4,1,8,3,13,3c0,1,1,2,1,3c-5,4-5,4-8,4c0-1,0-1,0-2c-4-1-6-4-6-8Z"],
      ["#780613", "M184,136c-2,3-2,4-6,4c-1-2-1-3-2-5c-6,0-9,0-11-6c0,0,1-1,1-1c4,2,8,2,12,2c0,2,0,3,0,5c1,0,1,0,6,1Z"],
      ["#a73436", "M130,99c-2,1-4,3-7,3c-2,0-3-1-3-3c-4-10,10-8,10,0Z"],
      ["#20634c", "M42,232c-2,2-2,2-5,2c-8-3-1-16,4-9c1,2,1,5,1,7Z"],
      ["#fbe7d8", "M206,160c6,1,10,2,9,9c-3,1-5,1-8,2c-1-4-1-7-1-11Z"],
      ["#fbe7d8", "M243,152c-2-1-4-2-5-3c-2-2-3-13-1-14c1,0,5,1,6,1c0,9-5,4,0,16Z"],
      ["#921020", "M0,180c8,4,12,13,0,13c0-4,0-9,0-13Z"],
      ["#780614", "M13,180c-1,1-3,5-4,5c-2,1-8-4-9-5c-1-2,3-4,5-5c3,2,5,3,8,5Z"],
      ["#365546", "M268,310c2-5,6-6,9-10c1,0,1,0,5,2c0,3-4,4-5,8c-3,0-6,0-9,0Z"],
      ["#770614", "M136,185c-2-9-7-11,1-17c6,4,2,11,0,17c0,0-1,0-1,0Z"],
      ["#a73436", "M293,297c7-5,7-5,12-3c0,2,0,3,0,5c-3,1-7,1-10,2c-1-1-1-3-2-4Z"],
      ["#55473c", "M326,111c7,0,7,0,11,2c0,4-1,6-5,7c-3-3-6-4-6-9Z"],
      ["#365546", "M114,53c-3,7-11,9-12,0c4-3,8-3,12,0Z"],
      ["#fbe7d8", "M213,141c1-4,1-7,2-11c6,0,6,0,8,1c-1,5-5,7-7,11c-1,0-2-1-3-1Z"],
      ["#3f2f26", "M41,208c3,3,7,7,10,10c-1,1-1,3-2,4c-6-1-5-6-10-9c1-4,1-4,2-5Z"],
      ["#cc2931", "M222,266c-2,4-3,8-3,12c-1,0-2,1-3,1c-2-6-3-9,0-15c2,1,4,1,6,2Z"],
      ["#f8f4f7", "M233,115c-2,0-5,0-7,0c-3,0-4-4-2-6c2-2,12-2,9,6Z"],
      ["#670a0a", "M146,215c0,2-1,4-1,6c-2,1-4,1-6,2c-3-3-1-7,2-10c1,0,1,0,5,2Z"],
      ["#145834", "M201,103c-2,2-3,3-7,3c-9-2,3-16,7-3Z"],
      ["#4e2622", "M150,302c1-7,1-7,3-9c6,2,8,15-3,9Z"],
      ["#255f4a", "M46,199c-2,3-3,6-4,9c-1,0-1,0-2,0c-2-4-5-12,2-12c0,1,0,1,0,2c1,0,3,1,4,1Z"],
      ["#840d13", "M104,190c-5,1-15,3-12-5c5,0,8,0,12,2c0,1,0,2,0,3Z"],
      ["#520d0f", "M106,148c3-1,5-3,8-4c1,1,2,1,3,2c-1,8-7,9-11,2Z"],
      ["#303a2c", "M333,96c-7-1-8,0-8-7c3-1,5-1,8-1c1,3,1,5,0,8Z"],
      ["#145834", "M318,87c1,6-2,11-9,8c0-6,3-8,9-8Z"],
      ["#bd9788", "M258,164c-1,5-1,9-7,10c-1-2-1-3-2-5c2-2,4-4,6-6c1,0,2,1,3,1Z"],
      ["#803c35", "M250,88c-1,2-1,4-2,6c5,5-3,12-6,4c6-4-1-10,8-10Z"],
      ["#ddd7d6", "M255,43c-4,8-8,7-12,0c0-1,1-1,1-2c4,0,8,0,11,2Z"],
      ["#670a0a", "M59,24c2,0,5,0,7,0c1,1,1,3,2,4c-1,1-2,3-3,4c-5-1-8-3-6-8Z"],
      ["#f9e9f1", "M209,306c-1-6-1-6,0-8c2,0,3,0,5,0c2,4,2,5,0,9c-2,0-3-1-5-1Z"],
      ["#803c35", "M244,310c2-7,5-5,11-5c0,2,1,3,1,5c-4,0-8,0-12,0Z"],
      ["#f8eef3", "M362,197c-3-3-5-6-6-10c2-1,3-3,5-4c3,3,2,9,1,14Z"],
      ["#803c35", "M332,124c-9-7-9-7-11-12c4-4,10,6,13,8c-1,1-1,3-2,4Z"],
      ["#d5242a", "M264,301c0,4-3,5-5,9c-1,0-2,0-3,0c-1-2-1-4-2-6c3-3,6-3,10-3Z"],
      ["#20634c", "M116,190c3,5,7,17-1,17c0-3-1-15,1-17Z"],
      ["#3c3127", "M338,304c-2,1-4,1-6,2c-2-2-3-4-5-6c6-4,8-2,11,4Z"],
      ["#921020", "M177,216c3,3,5,5,7,9c-2,1-4,3-6,4c-3-4-1-8-1-13Z"],
      ["#303a2c", "M308,101c5,3,12,6,14,11c-2,0-3,1-5,1c-3-3-9-8-9-12Z"],
      ["#ddd7d6", "M228,38c6-2,10-4,12,3c-5,2-9,2-12-3Z"],
      ["#5a1f20", "M329,192c2-2,3-4,5-6c1,0,3,1,4,1c-1,5,0,8-6,8c0-1,0-1,0-2c-1,0-2-1-3-1Z"],
      ["#9d3535", "M312,167c3,2,5,3,8,5c-1,4-2,6-6,6c-1-3-4-8-2-11Z"],
      ["#751222", "M305,243c1,0,1,0,9,2c-1,5-4,7-9,5c0-2,0-5,0-7Z"],
      ["#5e0b0c", "M304,171c-2-6,3-12,7-8c0,0,1,5,1,6c-3,1-5,1-8,2Z"],
      ["#3c3127", "M31,68c-1,4-3,6-7,8c-1-1-2-1-3-2c2-6,4-6,10-6Z"],
    ],
  },
  snowman: {
    x: 298, y: 543, k: 5,
    clip: "M37,205c-2,0-8,2-9,3c-1,2,1,10,2,12c4,4,9,5,14,11c12-3,6-3,16,3c1,1,4,1,5,2c1,1,1,6,3,9c1,2,4,2,5,5c1,4-1,9,0,13c2,7,8,3,6,12c-3,1-6,1-9,2c0,7,3,9,3,14c0,5-5,5-7,8c-1,2,1,7,0,9c0,1-3,3-4,4c-6,6-9,5-18,5c-2,6-4,8-11,6c1-4,1-6,0-10c-3,0-16-1-17,3c-1,2,1,5,0,8c-6,1-10,3-16,4c0,4,0,8,0,12c147,0,293,0,440,0c0-26,0-52,0-78c-7,0-13,2-18-6c0-1-1-2-1-3c-1-4,2-9,1-14c0-2-2-4-2-6c0-3,4-6,4-10c0-3-2-6-3-9c0-3,1-7,1-10c-1-7-11-12-15-17c-6-8-2-15-3-24c0-3-3-6-4-9c-1-5,2-12-1-17c-1-2-3-3-3-5c0-2,0-4,1-6c0,0,0-1,0-1c-5-3-12-8-13-13c-1-3-1-5-2-7c-1-3-4-2-6-4c-6-7-5-12-7-18c-2-3-8-8-6-13c0-1,4-4,5-5c2-4,4-6,6-10c1-2,4-3,5-5c3-7-7-12-12-14c1-11-4-8-8-13c-2-3-2-7-5-10c-8,2-13-3-20-2c-2,0-7,11-11,13c-2,1-7-2-13,1c1,3,1,6,0,9c-2,0-4,1-6,1c-2,8,5,10,7,17c2,5-3,11-4,16c0,4,2,8,1,12c0,1-1,3-1,3c-2,2-4,1-6,4c-2,2-3,12-6,13c-2,1-6-1-8,0c-4,2-4,6-6,9c-2,1-5,2-8,4c-8,4-16,13-18,23c-3,9,7,17,6,24c-2,8-9,4-11,12c-4,0-8,0-11-3c-3-1-3-4-5-5c-3-4-8-2-10-8c-1-2-1-7-2-9c-1-1-4-2-5-4c-1-4,9-17,10-22c1-8-9-20-15-24c-1-1-13-6-14-6c-2,1-3,4-5,5c-1,0-4-1-5-1c-2,0-4,2-6,2c-6,1-11-1-16-1c-3,0-5,1-7,1c-5,0-7-5-13-1c-11,7-8,26-22,32c-4,2-10,0-14,2c-8,2-13,6-21,6c-1,4-4,9-3,14c1,2,2,3,2,6c0,3-1,6,0,8c1,3,4,4,5,8c0,3-5,10-5,14c-1,4,0,28,2,31c3,8,9,0,13,6c-4,5-6,20-16,14c-7-5-17-14-14-24c1-3,4-4,5-6c0-1-2-8-2-9c-6-1-7-3-12-6c-1-1-8-3-8-3c-4-5,12-12-1-18c-3-2-5,2-10,0c-3-1-3-5-6-6c-2-1-7,0-9,0c-14,0-16,6-10,18c4,8,5,17,16,18c0,1,1,3,1,4Z",
    p: [
      ["#033f0a", "M251,173c-2-7,1-7,7-7c7-12-10-19-1-39c2-2,2-4,5-4c4-11,18-11,21-20c1-1,2-4,3-4c3,0,7,1,9,2c3-8,3-16,12-18c0-5-1-11,0-16c2-12,9-9-3-23c-2-2-3-6-2-8c1-3,4-2,6-2c2,0,3-3,5-3c5,0,16,5,20,1c1-1,3-6,4-8c1-4,3-8,3-12c9-5,10,16,13,21c5,5,10,3,15,3c3,1,6,2,9,3c0,2,1,3,1,5c-2,1-16,6-17,8c-2,6,1,22,5,27c1,2,3,3,4,5c1,3,0,6,1,8c2,5,4,3,4,9c10-1,8,6,10,12c1,3,3,4,5,6c3,4,1,4,7,5c1,3,0,6,0,9c1,4,4,6,4,11c0,3-1,7-1,10c0,2,4,4,4,8c1,8-1,15,3,22c3,8,15,13,16,20c1,3-1,6-1,9c0,3,2,4,2,6c1,8-2,7-3,12c0,1,1,4,1,5c2,7-1,14,1,20c0,0,0,2,0,2c1,1,3,2,4,2c0,1,0,2,0,3c-8,3-14,7-23,9c-31,6-74-7-98-29c-5-4-15-18-21-19c-6,16,9,12,9,23c8,4,15,11,23,16c26,15,57,25,88,19c4,0,7-3,11-4c6-1,18-3,21-9c-3-5-2-6,3-9c0,22,0,43,0,65c-14,3-22-5-35-5c-8,0-15,1-22,4c-3,1-6,3-9,3c-9,1-21-4-31-4c-18-1-38,1-57,2c-5,0-10,3-16,2c-6,0-10-4-16-4c-6-1-14,1-19-2c0,0-2-1-2-1c-3-3-4-9-6-12c-3-4-8-8-9-13c-2-8,8-19,2-29c-28,1-5-13-5-20c-5-3-9-8-14-9c2,12-14,12-14,19c0,13,12,37,12,42c1,1,3,1,4,2c0,8-4,13-13,12c0-1-1-3-1-4c-1,0-2,0-3,0c0,3-1,6-2,9c-3-1-4,0-5-3c-3,0-3,1-4,3c-1,0-3-1-4-1c-2-14-9-27-11-41c0-6,2-10-1-15c-5,0-11,2-16,2c-5,0-6-2-10-3c-2-1-5,0-8-1c-6-2-15-6-20-10c-2-2-5-4-6-7c-2-5-1-17,6-19c1,0,4,1,6,2c3,1,1,2,3,4c1,1,5,1,6,2c12,6,25,9,39,6c11-2,16-7,25-13c4-3,11,0,14-3c12-8,5-38-2-47c-1-2-2-5-3-6c-1-1-18-7-21-8c-10-4-20-10-31-10c-14,0-39,18-43,31c-1,3,0,8-1,11c0,2-2,5-2,6c0,3,4,18,5,22c-8,6-14,0-13-9c1-2,2-5,2-7c0-6-3-9-2-16c1-4,5-11,5-15c0-3-2-4-5-5c0-9-5-23,1-31c0,0,2,0,2,0c7-2,14-6,21-7c4-1,8,0,12-2c2,0,4-2,6-3c9-7,8-27,20-31c0,0,1,0,1,0c2,0,5,2,7,2c3,1,23,1,25,1c5-1,7-2,12-1c1-3,0-4,4-5c2,0,11,5,14,7c8,4,19,16,15,27c-1,1-2,3-3,4c-3,4-6,12-7,17c11,0,5,3,6,8c0,1,2,1,2,2c1,1,1,4,1,6c7,1,10,2,12,9c4,1,9,2,13,3Z"],
      ["#0a4b14", "M440,260c0,22,0,43,0,65c-14,3-22-5-35-5c-8,0-15,1-22,4c-3,1-6,3-9,3c-9,1-21-4-31-4c-18-1-38,1-57,2c-5,0-10,3-16,2c-6,0-10-4-16-4c-6-1-14,1-19-2c0,0-2-1-2-1c-3-3-4-9-6-13c-3-3-7-7-9-11c-2-7,6-20,3-30c6-4,4-8,7-13c1-2,3-3,4-4c0,0,0-3,0-4c-4,0-10,0-14-2c0-1,1-3,1-4c1,0,1,0,2,0c2-6,5-7,10-9c0-3,0-5,0-8c1,0,2,0,3,0c0,1,0,1,0,2c5,1,7,2,11-1c3,2,8,5,8,9c4,1,9,4,9,8c17-2,7-5,14-14c2-2,6-2,7-3c3-4-1-6,9-6c0-2-2-7,0-9c1-1,4,0,6,0c11,4,22-4,32-8c9-4,19-12,26-18c6-6,9-14,17-16c1,1,2,2,3,3c6-2,8-12,15-1c3-1,5-1,8-2c0,4,0,4-3,6c2,16,25,21,27,31c0,4-1,7-1,10c0,2,1,3,2,4c1,2,1,6,0,8c0,3-2,4-3,6c0,1,1,4,1,5c2,7-1,14,1,20c0,0,0,2,0,2c1,1,3,2,4,2c0,1,0,2,0,3c-8,3-14,7-23,9c-31,6-74-7-98-29c-5-4-15-18-21-19c-6,16,9,12,9,23c8,4,15,11,23,16c26,15,57,25,88,19c4,0,7-3,11-4c6-1,18-3,21-9c-3-5-2-6,3-9Z"],
      ["#fbfdfd", "M184,317c0-3,1-6,1-9c1,0,3-1,4-1c0,2,1,3,1,5c1,0,3-1,4-1c5-2,10-5,8-11c-1-2-5-5-6-8c-5-10-8-21-10-31c-2-12,14-12,15-24c6,1,10,6,15,9c-1,8-9,9-8,19c10-1,16-2,14,11c0,3,0,6-1,9c-1,4-4,6-2,11c1,4,7,9,10,13c1,3,3,10,6,11c4,3,14,1,20,2c5,1,10,4,15,4c5,1,10-1,16-2c14-1,28-2,42-2c10,0,21,0,31,1c4,1,9,3,13,3c5,0,9-3,14-4c7-2,13-3,20-3c14,1,18,9,34,6c0,5,0,10,0,15c-147,0-293,0-440,0c0-4,0-8,0-12c25-14,46,3,65-3c3-16,16-26,17-29c1-5-3-9-4-14c0-4,1-14,2-19c3-10,12-11,12-13c1-2,1-4,1-7c0-1,0-1-1-2c0-1,0-1,0-2c4-3,4-3,7-3c4,16,31,25,45,25c3,0,13-3,15-2c4,1,2,16,3,20c2,13,9,24,9,37c4,0,4,0,6-3c3,1,4,3,7,4Z"],
      ["#171524", "M232,222c0,3,0,5,0,8c-6,2-12,7-14,13c3,0,20,1,14,7c-1,2-2,2-4,2c-1,3-2,12-5,14c-2,1-6,0-8,0c-19,1,0-15,0-20c-5-3-9-8-14-9c2,12-14,12-14,19c0,13,12,37,12,42c1,0,1,0,4,2c0,8-4,13-13,12c0-1-1-3-1-4c-1,0-2,0-3,0c0,3-1,6-2,9c-3-1-4,0-5-3c-3,0-3,1-4,3c-1,0-3-1-4-1c-2-14-9-27-11-41c0-6,2-10-1-15c-5,0-11,2-16,2c-5,0-6-2-10-3c-2-1-5,0-8-1c-6-2-15-6-20-10c-2-2-5-4-6-7c-2-5-1-17,6-19c1,0,4,1,6,2c3,1,1,2,3,4c1,1,5,1,6,2c12,6,25,9,39,6c11-2,16-7,25-13c4-3,11,0,14-3c12-8,5-38-2-47c-1-2-2-5-3-6c-1-1-18-7-21-8c-10-4-20-10-31-10c-14,0-39,18-43,31c-1,3,0,8-1,11c0,2-2,5-2,6c0,3,4,18,5,22c-8,6-14,0-13-9c1-2,2-5,2-7c0-6-3-9-2-16c1-4,5-11,5-15c0-3-2-4-5-5c0-7-4-26,1-31c0,0,0,0,1,0c8-2,14-6,22-7c4-1,9,0,13-2c15-8,13-33,25-34c2,0,3,1,5,1c5,2,13,2,18,2c8,1,15-3,22-1c1-4,3-7,8-4c1,1,2,2,3,3c10,7,19,7,22,21c0,3,1,7,0,9c-1,1-2,3-3,4c-3,4-6,12-7,17c11,0,5,3,6,8c0,1,2,1,2,2c1,1,1,4,1,6c7,1,10,2,12,9c4,1,8,1,11,3c0,3,0,5,0,8c-9,2-9,2-14,1c0,3,1,8,3,11c4,4,21,6,17,13c-2,3-5,3-9,3c-2,5,0,18-7,17c-2-1-5-2-7-4Z"],
      ["#033f0a", "M440,260c0,22,0,43,0,65c-14,3-22-5-35-5c-8,0-15,1-22,4c-3,1-6,3-9,3c-9,1-21-4-32-5c-18,0-37,2-56,3c-5,0-10,3-16,2c-6,0-10-4-16-4c-6-1-14,1-20-2c-1-1-17-27-17-29c0-1,4-17,5-18c3-6,8-3,13-3c3,0,6-1,9-1c2,4,4,7,4,12c5,1,13,3,18,2c6-1,12-11,17-10c7,1,0,11,12,12c3,5,4,6,10,5c25,0,15-11,24-18c1-2,4-1,6,0c6,1,11,4,16,5c17,5,37,7,54,4c5-1,8-3,13-4c5-2,16-3,19-9c-2-3-3-9,3-9Z"],
      ["#fbfdfd", "M94,196c3-6,1-12,4-18c12-24,37-34,61-26c26,10,46,17,46,49c0,6-1,15-6,19c-4,4-10,0-15,4c-5,3-9,7-15,10c-14,7-36,5-50-3c-3-2-5-4-8-6c-4-3-7,0-10-4c-5-8-4-17-7-25Z"],
      ["#0a802d", "M285,121c1-3,1-6,1-10c5-2,14-7,17-12c2-3,3-6,5-8c2-2,7-3,8-6c1-2,2-5,2-8c-1,0-1,0-2,0c-3-11,7-15,6-23c0-7-9-9-11-14c-8-16,17-3,22-8c1-1,2-4,2-6c2-4,5-9,5-14c9-5,10,16,13,21c5,5,10,3,15,3c3,1,6,2,9,3c0,1,0,1,1,5c-4,2-13,5-17,8c-4,4,5,22,3,27c-2,0-4,1-6,1c0,2-1,3-1,5c6,4,8,7,3,13c3,2,11,2,12,6c1,1,1,4,1,6c0,5-5,2-7,4c-2,2-2,5-4,7c-16,14-43,22-63,19c-12-2-19-8-29-13c2-7,9-11,15-6Z"],
      ["#be243e", "M186,308c0,3-1,6-2,9c-3-1-4,0-5-3c-3,0-3,1-4,3c-1,0-1,0-4-1c-2-14-9-27-11-41c0-6,2-10-1-15c-7,1-17,3-23,1c-1,0-2-2-3-2c-4-2-9-1-13-3c-10-5-22-9-22-22c0-4,1-7,4-9c1-2,3-3,6-3c5,2,3,3,6,6c1,1,5,1,6,2c11,5,20,8,33,7c9,0,18-4,25-9c2-2,5-5,8-6c2-1,11-2,12,0c0,1,0,2,1,3c0,4,3,9,3,13c0,10-12,10-15,17c-3,6,12,38,12,43c1,0,1,0,4,2c0,8-4,13-13,12c0-1-1-3-1-4c-1,0-2,0-3,0Z"],
      ["#145a08", "M261,174c-3-1-7-1-10-2c-2-7,1-6,7-6c7-12-10-19-1-39c2-2,2-4,5-4c4-11,18-11,21-20c1-1,2-4,3-4c3,0,7,1,9,2c3-8,3-16,12-18c0-6-1-14,1-19c1-3,4-6,3-8c-1-6-14-17-8-21c2-2,4-1,6,0c2,2,2,5,4,7c2,3,7,4,9,7c4,8-7,18-6,28c1,0,1,0,2,0c0,6,0,6-1,9c-2,2-2,2-5,4c-4,2-6,5-8,9c-2,4-6,6-10,7c0,0,0,0-1,3c-3,1-3,1-6,2c0,5,2,8-3,11c-1-1-4-3-5-3c-4,0-8,5-8,8c6,3,11,8,17,9c23,8,47,2,67-11c2-1,5-2,7-4c4-4,1-8,10-8c-1-19-8-6-13-16c6-5,1-9-3-13c1-3,2-4,5-5c11-3,8,8,10,13c2,5,4,3,4,9c10-1,8,6,10,12c1,3,3,4,5,6c3,4,1,4,7,5c1,4,1,7,0,11c-1,0-3,1-4,1c-4-5-10-9-13-14c-1-1-1-4-2-4c-1-1-3-1-4-1c-1,2-3,7-5,9c-1,0-2,0-3,1c-1,1-1,5-3,7c-5,4-16,6-22,8c-2,1-3,3-5,4c-7,3-22,5-29,3c-6,14-13,0-22-1c-5,0-4,4-8,4c0,2,1,3,1,5c-4,3-7,3-12,2c-2,7-7,7-5,15Z"],
      ["#0a802d", "M399,166c0,4,0,4-3,6c2,18,32,21,26,39c-2,8-14,11-21,10c-3,0-5-2-8-2c-4,0-7,3-10,5c-16,8-25-5-37-12c-4,9-12,19-22,16c-3,0-6-2-7-4c-3-3-4-7,0-10c3-2,10-1,14-3c11-6,18-14,29-22c1-1,3-1,5-2c5-4,14-21,17-23c4-3,7,1,9,4c3-1,5-1,8-2Z"],
      ["#0c6228", "M256,301c9-6,16-11,28-11c1,11,2,9,11,10c6,1,11,3,17,2c10-2,11-10,23-6c3,1,7,7,9,9c7-2,12-4,18,1c0,2-1,3-1,5c-9,1-18,2-27,2c-1,4-1,6,1,9c-16,1-33,2-49,3c-5,0-10,2-15,2c-5,0-8-3-13-4c-6-1-21,1-25-3c-3-3-7-14-8-18c1-1,3-1,4-2c-1-5-2-10-3-15c6-5,17-5,17,5c5,1,9,2,14,3c0,3-1,5-1,8Z"],
      ["#0a812e", "M244,270c-7,2-14,0-21,2c-1-2-1-4-2-6c5-4,4-8,7-13c1-2,3-3,4-4c0,0,0-3,0-4c-4,0-10,0-14-2c0-1,1-3,1-4c1,0,1,0,2,0c2-6,5-7,10-9c0-3-1-7,1-9c1,0,1,1,2,1c0,1,0,1,0,2c8,2,8,3,10,11c7,1,6,4,6,10c7,1,15,2,22,3c1-2,3-5,4-7c6,1,10,6,10,12c2,1,15,9,16,10c3,3,4,5,7,7c5,4,11,5,17,7c-2,13-9,15-20,15c-1,0-7,1-8,0c-1-1-2-4-3-5c-3-4-7,3-10-9c0-2,1-2-1-2c0,0-1-1-1-1c-1,0-3,0-3,0c-3,1-7,7-10,9c-12,6-26,0-26-14Z"],
      ["#d6243f", "M293,208c-1,3-1,6-1,9c-11,3-5,2-9,7c-1,1-5,1-7,3c-5,7,0,14-13,13c-2,0-15-15-20-17c-1-10,0-14,11-16c0-2,1-3,1-5c-9-4-24-8-20-20c2,0,9-1,11,0c4,3,4,9,12,10c3,0,4-5,6-6c2-1,5,1,7,1c1,0,3-3,4-3c2,0,8,2,10,2c3-5,9-5,14-3c-2,5-2,10,1,15c23-2,43-14,57-32c2-2,5-4,5-6c1-2,1-3,2-3c6-6,15,11,4,11c-8,19-31,30-49,37c-4,2-7,4-11,5c-5,0-10-1-15-2Z"],
      ["#0c6228", "M340,264c1-3,2-5,2-8c-7-2-4-3-8-7c-3-4-5-2-4-8c-2,0-5,0-7,0c0-1,0-3,0-4c5-2,16,0,21,1c0-2-1-11,3-11c4,0,9,6,13,8c1,0,15,2,17,2c8,1,9-5,16-7c4-1,8,0,12,0c1,2,2,5,3,7c-1,0-3,1-4,1c2,6,8,3,13,11c2,2,6-1,6,9c1,1,3,1,4,2c0,1,0,2,0,3c-5,2-10,5-16,7c-17,5-36,3-53-1c-6-1-12-4-18-5Z"],
      ["#0f5823", "M423,300c-2-5-2-7,0-12c-3-3-10,0-15-4c3-9,24-6,29-15c-2-3-3-9,3-9c0,22,0,43,0,65c0,0-1,0-1,0c-13,3-22-5-35-5c-12,0-26,8-35,7c0,0-1-1-1-1c-1,0-2,0-2,0c-6-1-11-2-17-3c-4,0-17,1-17-6c0-1,1-4,2-5c1,0,4,0,5,0c8,0,16-1,24-3c2,0,6,1,8-1c1-1,2-6,2-7c7,0,15,0,22,0c2,0,4,2,7,2c6,0,15-1,21-3Z"],
      ["#1a1626", "M206,104c14,2,5,12,9,21c-3,3-5,5-8,7c-3-2-6-3-10-3c-1,4-2,6-6,7c-1-2-3-4-4-6c-7,1-11,4-17,6c-3-3-3-6-3-10c-6-2-10-4-13,3c-3-1-5-2-8-3c-3,0-3,2-7,0c-9-8,0-29,9-33c3-1,6,2,9,2c3,1,6,0,9,0c4,0,9,1,14,1c5,0,8-2,14-1c2-8,11-5,13,0c1,2-1,7-1,9Z"],
      ["#fcd05c", "M378,44c-2,1-16,6-17,8c-3,8,7,26,1,28c-5,1-11-8-16-11c-1,0-4-3-5-3c-8-2-18,11-25,11c-3-11,7-15,6-23c0-7-9-9-11-14c-8-16,17-3,22-8c1-1,2-4,2-6c2-4,5-9,5-14c9-5,10,16,13,21c5,5,10,3,15,3c3,1,6,2,9,3c0,1,0,1,1,5Z"],
      ["#156d26", "M261,174c-5-9,3-9,5-16c3,0,5,1,7,1c2,0,5-2,9-2c3,0,7,3,10,4c6,1,15,0,20,2c0,1,0,3,0,4c5,1,11,5,16,5c4,0,10-7,18-7c0,1,0,1,1,4c-1,0-2,0-3,0c0,1,0,1,0,2c-1,6-9,2-12,5c-1,1-1,4-2,5c-7,8-24-2-24,13c0,3,0,4-3,4c-8,0-6-11-4-15c-6,0-11-2-14,4c-3-1-7-2-9-2c-5,0-6,4-12,2c-6,9-16,5-18-5c1,0,2-1,3-1c0-3,0-5,0-8c4-2,8-1,12,1Z"],
      ["#dae375", "M291,240c-9-1-11-10-6-17c1,0,1,0,5,2c0,1,0,1,0,2c5,2,14,13,18,17c17,17,44,25,67,27c11,1,23,1,33-1c8-2,16-9,23-8c4,1,6,5,7,8c-6,5-11,6-18,8c-5,2-9,4-13,5c-4,1-10,1-14,1c-8,0-16,1-23,0c-4,0-7-2-10-3c-3-1-7-1-11-2c-6-2-13-5-19-8c0-1,0-1,0-2c-10-2-39-19-39-29Z"],
      ["#218d3e", "M345,153c-2,0-4,0-6,0c-3,12-13,8-23,8c-1-4-2-7-3-11c2-2,6-1,9-1c1-1,16-5,16-5c1-1,1-2,2-3c3-3,18-4,22-8c3-2,2-6,4-7c1-1,2,0,3-1c2-2,4-7,5-9c1,0,4,1,5,2c1,1,2,4,3,5c3,5,8,6,11,12c4-1,6,0,8,4c0,4,0,16-2,18c-1,1-3,1-4,1c-3-1-5-2-8-3c-5-1-11,0-16-1c-1,0-8,1-9,1c-2,1-4,3-6,4c-4,1-11-2-11-6Z"],
      ["#650a0e", "M232,222c0,3,0,5,0,8c-6,2-12,7-14,13c4,0,20,1,14,7c-1,2-2,2-4,2c-1,3-2,12-5,14c-2,1-6,0-8,0c-19,1,0-15,0-20c-5-2-6-5-10-8c-1-1-3-2-5-3c-5-6-2-15,2-20c3,1,6,2,9,3c0-2,1-5,1-7c2-1,4-1,6-2c0,1,1,2,1,3c2,0,5,1,7,1c0-2,0-4,0-6c2,0,3-1,5-1c2-6,3-10,10-6c0-2,1-3,1-5c4,2,17,5,13,11c-2,3-5,3-9,3c-2,5,0,18-7,17c-2-1-5-2-7-4Z"],
      ["#0e5722", "M281,317c-7-7-17-4-20-11c4-4,19-4,22,0c1,1,1,7,1,9c5,0,8-2,13-3c7-1,18,2,24,0c3-1,4-4,4-7c-2-1-4-2-6-3c1-2,2-4,3-6c6-1,11-2,16,2c5,4,5,4,6,7c7-2,12-4,18,1c0,2-1,3-1,5c-9,1-18,2-27,2c-1,4-1,6,1,9c-16,1-33,2-49,3c-5,0-10,3-16,2c-5,0-9-3-14-4c-8-1-25,3-23-10c1-4,3-6,6-8c4,5,4,5,4,7c3,0,7-1,11,0c2,0,4,2,6,3c5,2,16,3,21,2Z"],
      ["#770e0d", "M260,126c1,6,5,12,7,18c5,1,9,2,14,4c-1,1-1,3-2,4c-1,0-1,0-2,0c0,2,1,3,1,5c-4,3-7,3-12,2c-2,7-7,7-5,15c-3-1-7-1-10-2c-2-7,1-6,7-6c7-12-10-19-1-39c2-2,2-4,5-4c4-11,18-11,21-20c1-1,2-4,3-4c3,0,7,1,9,2c3-8,3-16,12-18c0-6-1-14,1-19c1-3,4-6,3-8c-1-6-14-17-8-21c2-2,4-1,6,0c2,2,2,5,4,7c2,3,7,4,9,7c4,8-7,18-6,28c1,0,1,0,2,0c0,6,0,6-1,9c-2,2-2,2-5,4c-4,2-6,5-8,9c-2,4-6,6-10,7c0,0,0,0-1,3c-3,1-3,1-6,2c0,5,2,8-3,11c-18-11-6,15-24,4Z"],
      ["#0b0b11", "M111,143c10,0,23-6,30-5c0,3,0,6-2,9c-3,3-10,4-14,6c-9,5-24,17-27,27c-1,3,0,7-1,9c0,3-2,6-2,8c0,3,4,18,5,22c-8,6-14,0-13-9c1-2,2-5,2-7c0-6-3-9-2-16c1-4,5-11,5-15c0-3-2-4-5-5c0-7-5-30,3-32c2,0,3,0,4,1c2,1,3,3,4,6c7,0,5-12,11-7c2,2,2,5,2,8Z"],
      ["#670a0f", "M94,237c-2,5,1,10-1,14c-4,6-11,0-13,17c-14-1-5-11-8-19c-3-6-8-1-7-12c-5-2-8-3-11-8c-3,1-7,3-9,3c-3-1-5-5-7-7c-3-2-9-3-10-6c-2-4-2-18,6-14c6,3,1,19,14,14c5-2,9-6,13-9c5-4,9-6,9-13c3-1,3-1,7,0c1,3,1,7,2,10c-4,3-4,3-6,3c1,14,1,14,11,22c5,4,3,4,10,5Z"],
      ["#49131b", "M201,141c0,1,0,2,0,3c5,0,9,1,13,3c0,4-1,6-6,7c-8,1-18-5-25-10c-1-2-2-4-5-5c-5-1-19,9-22-5c-9,1-38,13-45,10c-2-1-2-6-2-8c-2,0-3-1-5-1c0,1,0,1-2,7c-1,0-3,1-4,1c-1-2-2-5-3-7c14-11,33-3,38-19c1,0,2,0,3,0c5,14,8,6,12,8c3,1,2,3,6,3c2-6,8-6,13-3c1,1,2,8,3,10c8-3,16-11,21,0c8-3,6-12,17-3c-1,4-2,9-7,9Z"],
      ["#166e26", "M340,264c1-3,2-5,2-8c-4-1-7-1-7-6c10-1,9,4,17,4c7-1,12-6,19-6c1,2,2,4,4,5c1,0,3,0,4,0c3,0,4-3,8-3c2,0,35,10,35,10c0,0,1,4,1,4c0,1-7,4-8,5c-18,7-41,4-60,0c-5-1-10-4-15-5Zm41-10c0,2,1,3,1,5c4,1,5,1,9-1c0-1-1-2-1-3c-3,0-6-1-9-1Z"],
      ["#0a812e", "M256,262c-5-2-7-3-8-8c-4,2-19,6-21,10c-1,1,0,4,0,6c-1,1-3,1-4,2c-1-2-1-4-2-6c5-4,4-8,7-13c1-2,3-3,4-4c0,0,0-3,0-4c-4,0-10,0-14-2c0-1,1-3,1-4c1,0,1,0,2,0c2-6,5-7,10-9c0-3-1-7,1-9c1,0,1,1,2,1c0,1,0,1,0,2c8,2,8,3,10,11c7,1,6,4,6,10c7,1,15,2,22,3c1-2,3-5,4-7c15,3,12,21-4,13c0,3-1,5-1,8c-3,0-5,1-8,1c0,4,1,5,4,7c-4,9-11,3-16-2c1-4,1-5,5-6Z"],
      ["#033f0a", "M346,211c10,6,20,18,33,14c5-2,8-6,13-7c4-1,9,3,13,3c5,0,8-3,13-4c0-1,1-2,1-3c6,1,7,8,5,13c-1,1-3,3-3,4c-1,4,4,11,0,19c-5-1-5-3-8-6c-3-1-6-2-9-3c0-3,0-3,3-5c0-1,0-1-2-5c-21-2-13,6-24,7c-4,0-19-1-22-3c-3-1-5-4-8-6c-4-1-11-1-11-7c0-2,5-9,6-11Z"],
      ["#260e14", "M217,145c11,0,5,3,6,8c0,1,2,1,2,2c1,1,1,4,1,6c7,1,10,2,12,9c4,1,8,1,11,3c0,3,0,5,0,8c-13,4-27,3-25-14c-1,0-3,0-4,0c-1-1-1-3-2-4c-7,2-7,0-12-4c0-2,1-3,1-5c2-1,4-1,6-2c0-2,0-3,0-5c-2,0-2,0-12-3c0-1,0-2,0-3c1,0,1,0,2,0c1-3,11-15,11-17c0-2-2-6-2-8c1-3,4-5,1-9c-2-3-7,1-8-5c0-2,1-5,2-7c10,4,25,16,20,29c-1,1-2,3-3,4c-3,4-6,12-7,17Z"],
      ["#bca7a5", "M117,199c0,0,0,0,1,0c6,2,7,8,12,11c4,2,8-1,13,4c5-3,13-5,16-11c2-7-10-17,1-19c4-1,7,0,10,3c9,6,5,12,5,21c-9,2-7,7-14,10c-9,4-16,1-24,4c-6-8-7-2-13-6c-2-1-16-17-16-20c0-1,0-5,1-5c1-1,9-1,10-1c3,0,6,1,9,1c6,0,23-3,18,9c-4,9-11,2-16,0c-4-2-8-2-12-3c0,1-1,1-1,2Z"],
      ["#0a4b13", "M292,217c-1-4-1-6,1-10c3,1,5,1,8,2c0,13,0,8-9,13c-3,2-3,2-7,2c-6,16,9,12,9,23c7,3,12,9,19,13c4,3,15,7,17,9c1,1,1,3,0,4c-1,1-3,4-5,4c-5,1-23-8-23-14c-16-2-16-16-21-20c-2-1-3-1-5-1c-5,12-16,5-26,3c0-3-1-6-1-9c-9,1-11-8-4-13c3,2,8,5,8,9c4,1,9,4,9,8c17-2,7-5,14-14c2-2,6-2,7-3c3-4-1-6,9-6Z"],
      ["#d6243f", "M54,184c6,13-7,14-15,21c-4-4-10-4-14-8c-5-6-12-22-8-30c2-4,18-5,22-3c2,1,4,4,5,7c7,0,13-6,16,5c1,2,1,3-1,5c-1,2-3,3-5,3Z"],
      ["#be243e", "M270,213c6,1,12,4,14,10c-14,5-6,11-13,16c-2,1-7,2-9,1c-1-1-3-4-4-5c-2-2-12-11-15-12c-1-10,0-14,11-16c0-2,1-3,1-5c-9-4-24-8-20-20c2,0,9-1,11,0c2,1,3,5,4,6c5,5,9,1,9,11c7,2,7,6,13,8c-1,2-1,4-2,6Z"],
      ["#dae375", "M364,100c2,0,5,1,7,2c2,2,3,9,1,11c-1,1-5,0-6,1c-2,2-2,5-4,7c-15,14-44,23-64,19c-11-2-18-8-28-13c2-8,15-13,15-3c5,2,9,5,15,5c20,3,59-6,64-29Z"],
      ["#0a0c10", "M241,200c-7-2-8,1-10,7c-1,0-3,0-4,0c0,2-1,4-1,6c-3,0-6,0-8-3c-1,0-1,0-6,1c0,2-1,5-1,7c-3-1-5-1-8-3c2-12,2-26-4-37c-2-4-5-8-7-12c14-16,13,8,19,13c2,2,5,1,7,0c2,3,3,6,4,9c2,0,4,0,6,0c0,0,0,0,1-3c8,0,6,8,13,10c0,2-1,3-1,5Z"],
      ["#a31a3c", "M186,308c0,3-1,6-2,9c-3-1-4,0-5-3c-3,0-3,1-4,3c-1,0-3-1-4-1c-2-14-8-27-11-41c7-4,7-4,11-4c1,2,2,5,3,7c1,8-1,17,10,17c3-7-11-19,6-19c2,6,9,16,9,22c1,1,3,1,4,2c0,8-4,13-13,12c0-1-1-3-1-4c-1,0-2,0-3,0Z"],
      ["#023505", "M366,295c1,0,3-1,4-1c0-1,0-1,0-2c-1,0-1,0-5-2c0-2,2-6,4-7c1,0,37-1,38-1c2,0,4,3,6,4c3,0,7-1,9,0c0,0,2,3,2,3c-3,4-2,6-1,11c-10,6-22,2-32,2c-5,0-21,2-24-2c-1-1-1-4-1-5Z"],
      ["#033f0a", "M257,293c-4,0-11,0-14-3c-5-5-7-12-16-5c1,5,2,10,3,15c-2,1-4,2-6,3c-3-3-6-6-6-10c-1-3,4-21,7-22c1-1,16-1,19-1c2,4,4,7,4,12c5,1,13,3,18,2c7-1,16-17,21-6c2,6,3,11-5,13c-6,2-13,2-19,6c-2,1-3,2-5,2c0,0,0,0-1,3c-1,0-1-1-2-1c1-3,1-5,2-8Z"],
      ["#dadf73", "M293,207c1-2,3-7,5-8c5-3,14-3,20-4c7-3,14-7,20-11c8-5,16-15,23-22c1-1,1-4,3-5c0-1,2-1,3-1c8,1,9,12,1,12c-8,19-31,30-49,37c-4,2-8,5-14,5c-4,0-8-1-12-3Z"],
      ["#4c2f1a", "M423,300c-2-5-2-7,0-12c-3-3-10,0-15-4c3-9,24-6,29-15c-2-3-3-9,3-9c0,19,0,39,0,58c-17,0-18-1-20-17c0,0,0,0,3-1Z"],
      ["#d6d369", "M359,269c16,2,31,5,47,1c7-1,16-8,23-8c6,0,7,3,9,8c-7,7-22,10-31,13c-7,2-44,3-48-3c-1-1,0-9,0-11Z"],
      ["#2c7838", "M399,166c0,4,0,4-3,6c2,16,25,21,27,31c3,16-19,23-30,15c2-6,6-7,12-8c-1-7-2-13-4-20c-8,0-13-3-13-11c-1,0-3-1-4-1c-1-4-2-7-5-10c2-7,9-6,12,0c3-1,5-1,8-2Z"],
      ["#218c3d", "M244,270c-5,1-24,4-17-7c3-4,10-5,14-7c2-1,5-3,7-2c2,1,2,5,8,7c0,1,0,2,0,3c-1,0-3,1-4,1c0,7,7,9,13,8c0,0,0,0,1-3c-3-3-5-4-3-8c3,0,5,0,8,0c0,2,0,4,0,6c20,0,5,15-4,17c-11,3-23-2-23-15Z"],
      ["#8e3b31", "M164,235c5-2,30-21,34-13c1,2,1,6,2,9c1,4,3,6,1,10c0,3-11,13-14,14c-1,0-6-1-7-2c-2-2-2-7-3-10c-7-1-12,0-13-8Z"],
      ["#145908", "M374,174c-1,4-6,12-10,15c-2,1-4,0-6,1c-1,0-3,5-4,6c-6,6-31,25-39,16c-6-7,18-14,23-17c10-6,19-13,26-22c1-1,4-7,7-7c1,0,6,3,6,4c0,1-1,3-1,4c-1,0-1,0-2,0Z"],
      ["#0a4b14", "M364,317c6,0,13,0,17-4c12-11,29,4,1,11c-2,1-5,3-8,3c-8,1-18-3-27-4c-4,0-14,1-15-5c0-1,0-5,2-6c1,0,25-1,26-1c1,1,3,5,4,6Z"],
      ["#660a0e", "M80,278c-2,7,5,12,3,18c-1,4-8,9-11,12c-6,9-3,19-15,19c-6,1-10,0-15-3c0-2,0-3,1-5c1-7,11-1,16-4c1,0,2-3,3-4c1-1,2-1,3-2c5-4-6-9,7-15c0-6-11-28,8-16Z"],
      ["#f4f4f4", "M77,303c0,2,1,5,1,7c9,0,16-14,23-4c4,7-3,8-1,14c5-2,6-3,11-3c2,4,3,7,3,12c-9,1-27,3-30-8c-3,2-5,2-8,1c0-3,0-5,0-8c-2-1-4-1-6-1c1-5,3-7,7-10Z"],
      ["#fbfdfd", "M54,196c1-2,1-4,2-6c5-1,8,0,12,3c2,3,4,6,3,9c-3,6-19,17-25,19c-6,1-12-10-10-15c2-5,13-10,18-10Z"],
      ["#218d3e", "M365,211c-1-10,14-13,17-7c-4,5-8,6-15,7c0,1,1,3,1,4c21,2,12-9,23-8c2,7,3,9-3,14c-17,13-27,0-41-9c2-17,9-3,18-1Z"],
      ["#f4f4f4", "M175,208c-11,2-13,17-29,12c-3,0-2-5,0-6c2-3,4-3,7-5c14-8-5-22,6-25c3-1,6-1,8,0c2,2,8,5,9,8c1,3-1,12-1,16Z"],
      ["#770d0a", "M375,101c10-1,8,6,10,12c1,3,3,4,5,6c3,4,1,4,7,5c1,4,1,7,0,11c-1,0-1,0-4,1c-4-5-8-8-12-12c-1-2-2-4-3-6c-1-1-5-2-6-4c-2-3,2-9-3-12c-2-1-6-1-9-3c0-8,6-6-4-15c1-2,2-5,5-5c10-4,8,8,10,13c2,5,4,3,4,9Z"],
      ["#fbfdfd", "M243,223c0-5-1-12,5-15c8-4,17,10,22,16c1,1,4,3,5,4c3,5-4,12-9,12c-7,1-16-14-23-17Z"],
      ["#033606", "M399,166c-8,7-7,0-13-2c-4-1-6,3-7,6c-7-1-7-6-7-12c-3,0-5-1-8-1c-1,2-2,5-3,7c-10-8-2-5,1-11c2,0,3,1,5,1c6,0,13-1,20,0c4,1,8,3,12,3c0-1,0-1,0-2c4,2,4,2,5,4c0,2,0,5,0,7c0,7,1,14,3,21c-6-3-11-8-12-15c1-1,3-1,4-2c0-1,0-3,0-4Z"],
      ["#155b08", "M364,270c1-2,3-7,5-8c6-3,35,6,39-5c42,3-13,23-44,13Z"],
      ["#53653b", "M201,141c0,1,0,2,0,3c5,0,9,1,13,3c0,4-1,6-6,7c-8,1-18-5-25-10c-2-2-3-4-7-6c1-8,4-8,11-9c1,2,3,4,4,6c8-3,6-12,17-3c-1,4-2,9-7,9Z"],
      ["#2d7738", "M286,111c5-2,14-7,17-12c2-3,3-6,6-8c3-4,6-4,9-8c1,0,1,0,5,1c2,10,1,17-9,20c-2,1-5,1-6,2c-1,1-1,6-2,7c-4,6-13,6-19,6c-1-3-1-5-1-8Z"],
      ["#0a4b14", "M243,312c13-1,11,2,21,4c6,1,11,2,17,2c0-1,3-1,4-1c1,1,1,3,1,4c0,0,0,3,0,3c-2,3-17,4-20,3c-3-1-5-3-8-4c-8-1-25,3-25-9c0-4,2-6,5-9c2,2,5,4,5,7Z"],
      ["#0a0b11", "M160,123c1-1,1-3,2-4c11,1,21,3,32,3c1-2,2-5,3-7c8-1,10,7,15,12c-2,2-3,3-5,5c-3-2-6-3-10-3c-1,4-2,6-6,7c-1-2-3-4-4-6c-7,1-11,4-17,6c-3-3-3-6-3-10c-2-1-5-2-7-3Z"],
      ["#660a0d", "M261,174c-3-1-7-1-10-2c-2-7,1-6,7-6c7-11-9-20-3-31c1,0,1,0,2,0c1-2,1-3,2-5c5,2,6,9,8,14c5,1,9,2,14,4c-1,1-1,3-2,4c-1,0-1,0-2,0c0,2,1,3,1,5c-4,3-7,3-12,2c-2,7-7,7-5,15Z"],
      ["#a31a3c", "M157,259c-5,3-15,4-21,2c-1,0-2-2-3-2c-2-1-5,0-7-1c-3-1-7-2-10-4c-3-1-10-4-10-8c0-1,0-5,0-6c1-2,12,0,13,1c1,1,2,5,3,6c0,0,12,4,13,4c5,1,20-3,22,1c1,1,0,6,0,7Z"],
      ["#6b1122", "M224,167c-8,0-9-9-5-15c-3-3-2-4-1-7c2,0,3,1,5,1c1,3-1,5,0,7c0,1,2,1,2,2c1,1,1,4,1,6c7,1,10,2,12,9c4,1,8,1,11,3c0,3,0,5,0,8c-13,4-27,3-25-14Z"],
      ["#660a0e", "M318,77c-2,4-5,4-6,8c-1,0-3-1-4-1c-1-5-2-12-1-17c1-4,4-7,4-11c-1-3-17-24-5-22c4,1,5,5,7,8c2,3,7,4,9,7c4,8-7,18-6,28c1,0,1,0,2,0Z"],
      ["#2f2032", "M140,138c-6,2-24,8-29,6c-2-1-2-6-2-8c-2,0-3-1-5-1c-1,2-1,5-2,7c-1,0-3,1-4,1c-1-2-2-5-3-7c13-10,27-9,42-7c1,3,2,6,3,9Z"],
      ["#79121b", "M419,214c6,1,7,8,5,13c-1,1-3,3-3,4c-1,4,4,11,0,19c-5-1-5-3-8-6c-3-1-6-2-9-3c0-3,0-3,3-5c-1-2-1-4-2-6c2-2,0-6,3-9c2-3,9-2,10-5c1-1,1-1,1-2Z"],
      ["#033908", "M311,226c-1,0-1,0-5,1c-4,19-11,4-17-2c3-5,6-6,11-7c0-3,1-5,1-8c9-3,12-5,17,4c-5,5-2,8,1,13c-1,1-1,2-2,3c-2,0-3-1-5-1c0-1-1-2-1-3Z"],
      ["#4a151b", "M241,200c0-2,1-3,1-5c4,2,17,5,13,11c-2,3-5,3-9,3c-2,5-2,8-2,13c0,9-11,0-15,0c1-3,3-5,4-8c1-5-5-11,1-15c3-2,5,0,7,1Z"],
      ["#2d7939", "M310,281c-1-3-4-7-2-10c6,1,12,4,18,6c-2,13-9,15-20,15c-1,0-7,1-8,0c-2-1-2-4-3-5c-3-3-3,1-5-7c1-1,3-3,4-4c4,1,5,3,5,7c4-1,7-1,11-2Z"],
      ["#166e26", "M358,98c20,7-24,32-31,29c0,0-2-2-2-2c-5-6,4-6,6-8c2-2,2-6,6-7c4-1,7,1,11-1c4-2,7-7,10-11Z"],
      ["#312131", "M235,186c-11-1-10,9-17-6c-2,0-4,1-6,1c-3-5-6-14-11-18c3-8,6-2,11-1c2,1,5,0,7,1c0,1,1,3,1,4c1,0,3,0,4,0c2,8,1,14,10,15c0,1,0,1,1,4Z"],
      ["#033f0a", "M350,85c-3-4-11-12-17-8c-2,1-4,4-7,6c-3,2-10,1-9-4c1-3,7-7,9-8c3-2,10-6,13-6c3,0,19,11,19,13c1,7-3,8-8,7Z"],
      ["#670a0f", "M92,173c5,2,5,2,7,3c0,4-4,20-4,21c0,3,4,18,5,22c-8,6-14,0-13-9c1-2,2-5,2-7c0-2-2-5-2-7c-1-8,2-16,5-23Z"],
      ["#155b08", "M306,197c-3-16,12-12,22-15c4-2,2-6,9-8c2,0,4,0,6,1c9,5-12,14-15,16c-9,4-12,6-22,6Z"],
      ["#be243e", "M190,276c-2,0-5,1-7,1c0,6,0,9,3,14c-1,3-1,3-2,5c-8,0-13-10-11-16c1-3,3-4,4-7c1-8,0-13,4-20c1,0,4,1,5,2c3,3,3,17,4,21Z"],
      ["#105823", "M233,299c2,2,3,3,5,5c-2,4-4,9-5,13c-3-4-8-10-8-15c1-1,3-1,4-2c-1-5-2-10-3-15c6-5,17-5,17,5c1,1,3,1,4,2c-6,4-5,13-14,7Zm0,18c2,1,3,1,3,4c-1,0-2-1-3-1c0-1,0-2,0-3Z"],
      ["#033f0a", "M390,289c-1-2-1-3-2-5c2-2,16-3,18-2c3,1,4,3,7,4c5,1,7-2,11,3c-5,9-23,8-31,4c-4,4-6,5-11,3c0-1-1-3-1-4c3-1,6-2,9-3Z"],
      ["#53653b", "M234,224c8,2,8,3,10,11c7,1,6,4,6,10c0,0-1,0-1,0c-1,1-1,1-2,1c-3,0-5-6-9-6c-4,0-6,10-20,3c0-1,1-3,1-4c1,0,1,0,2,0c2-6,5-7,10-9c0-3-1-7,1-9c1,0,1,1,2,1c0,1,0,1,0,2Z"],
      ["#332d16", "M228,252c-3,11-1,14-13,14c-3,0-6,0-7-2c-4-7,4-11,7-15c1-2,1-6,2-6c1,0,15,2,15,2c0,0,1,4,1,4c-1,2-3,3-5,3Z"],
      ["#7b0a08", "M340,11c2,5-1,10-3,14c-1,2-3,7-6,8c-3,2-17,1-20-2c-2-2-2-8,1-9c1,0,6,1,7,1c12,1,10-12,14-13c1,0,6,1,7,1Z"],
      ["#033f0a", "M298,291c2,0,14-1,15,0c2,2,5,7,3,9c-3,6-16,2-21,1c-3,0-7,1-9-1c-3-2-3-9-1-12c5-5,10-3,13,3Z"],
      ["#208c3d", "M335,208c20,9-10,31-19,16c-1-3-2-4-1-7c3-6,14-4,20-9Z"],
      ["#0a4b14", "M262,240c4-1,7-1,11-2c3,3,3,3,2,8c-4,6-19,0-25-1c0-3-1-6-1-9c-8,1-11-8-5-13c3,2,9,5,9,9c4,1,9,4,9,8Z"],
      ["#834030", "M301,199c-1,0-3,0-4,0c-1,0-1-2-2-3c-4-3-14-5-19-7c0,1,0,3,0,4c-4,1-4,0-7-2c-5,23-19,0-4-4c2-1,4,0,6,0c1,0,3-2,4-3c2,0,7,1,10,2c3-5,9-5,14-3c-2,6-2,11,2,16Z"],
      ["#f4f4f4", "M196,312c1-3,1-3,5-4c2,4,3,6,8,5c5-14,7-4,11,2c1,2,3,2,4,3c1,1,2,9,0,10c-1,0-4,0-5,0c0-1,0-1-3-7c-1,0-3,0-4,0c-1,2-2,5-3,7c-4-1-9-3-13-4c0-5,5-4,4-11c-1,0-3-1-4-1Z"],
      ["#77111a", "M440,313c-1,0-4-1-5-1c-1-1-7-18-7-19c2-7,8-5,8-12c-7-4-4-8,1-12c-2-3-3-9,3-9c0,18,0,35,0,53Z"],
      ["#023505", "M230,300c-2,1-4,2-6,3c-7-6-7-9-4-18c1-3,0-10,3-13c6-6,22,4,16,10c-1,1-8,0-12,3c1,5,2,10,3,15Z"],
      ["#f4f4f4", "M144,324c3-1,11-2,10-7c0-1-2-2-2-3c-1-3,3-7,6-6c6,1,5,17,1,19c-1,0-4,0-6,0c-1,0-2,2-4,3c-5,1-12-2-16-3c0-2,8-18,9-19c1,1,3,1,4,2c0,9,0,9-2,14Z"],
      ["#166e26", "M260,126c9,2,6,6,11,10c5,3,10,2,12,8c6,1,11,1,16,1c7,1,12,4,5,9c-5,4-11-3-15-4c-2-1-5-1-7-1c-6-1-9-4-15-4c-2-4-9-16-7-19Z"],
      ["#2d7939", "M384,126c4,2,7,5,9,9c11-1,10,18,6,22c-3,3-10-1-13-3c1-6,3-9,3-15c-2-1-4-1-6-2c-1-4-1-7,1-11Z"],
      ["#155b08", "M311,246c15-1-1-9,19-5c1,3,6,12,8,13c1,1,3,1,4,2c2,2,1,6-2,7c-2,1-7-1-10-3c-4-2-17-10-19-14Z"],
      ["#0a4b14", "M365,325c-9-1-18-1-27-2c-4-1-9-9-4-11c2,0,25-2,26-1c3,1,5,11,5,14Z"],
      ["#023505", "M347,169c0-1-1-3-1-4c-1,0-6,1-7,1c-5-2-2-15,4-14c3,1,4,4,7,5c4,3,7,2,10,7c-4,5-9,10-14,14c-1-1-3-2-4-3c1-2,1-4,2-6c1,0,2,0,3,0Z"],
      ["#7b0a08", "M359,23c24,7-7,33-12-8c8-6,12-1,12,8Z"],
      ["#8e3c31", "M58,224c0-5,3-8,8-8c3,1,18,15,19,18c0,2,0,4-2,6c-1,1-2,2-4,1c-2,0-3,0-4-1c-5-8-9-11-17-16Z"],
      ["#0e5a24", "M223,272c-1-2-1-4-2-6c1,0,3-1,3-2c2-2,2-7,3-10c1-3,4-3,5-5c1-2-1-12,7-10c3,1,5,3,5,6c2,1,3,1,5,2c0,2-1,3-1,5c-3,0-7,1-10,1c0,11-12,3-11,17c-1,0-1,0-4,2Z"],
      ["#7b0a08", "M364,69c-4-1-4-3-4-7c0-3-1-8,0-11c2-3,19-10,20-4c0,3,0,3-1,5c-5,5-9,14-15,17Z"],
      ["#dbdc73", "M235,182c4,0,10-1,12,1c1,2,2,4,3,5c2,2,7,2,8,5c1,3,1,9-3,9c-1,0-5-2-6-3c-7-3-17-6-14-17Z"],
      ["#79121b", "M399,166c-11,10-16-8,0-9c0-1,0-1,0-2c4,2,4,2,5,4c0,2,0,5,0,7c0,7,1,14,3,21c-6-3-11-8-12-15c1-1,3-1,4-2c0-1,0-3,0-4Z"],
      ["#690b0f", "M74,220c-9,0-4-5-16,0c-1-1-3-3-4-4c3-2,15-11,16-14c0-1,0-4,0-5c3-1,3-1,7,0c1,3,1,7,2,10c-4,3-4,3-6,3c0,3,1,7,1,10Z"],
      ["#317538", "M261,174c-5-9,3-9,5-16c2,0,3,0,5,0c2,5,0,3-1,7c-2,5,5,11-9,10c1,8-4,7-10,7c-1,1-1,3-2,4c-1-1-2-2-3-3c0-1,1-1,1-2c1,0,1,0,2,0c0-3,0-5,0-8c4-2,8-1,12,1Z"],
      ["#04410b", "M339,166c-12,10-14,8-27,1c0-2,1-3,1-5c8-2,15-2,23-2c1,2,2,4,3,6Z"],
      ["#7a0b0a", "M208,241c-5-6-9-5-10-14c0-2-1-4,0-6c1-1,2-3,3-3c2,0,4,3,6,4c4,1,13-5,10,8c-3,1-6,1-9,2c-1,3-1,6,0,9Z"],
      ["#660a0e", "M42,324c0-1,1-8,2-8c5-1,17-1,22,2c0,2,0,6-1,7c-3,5-19,1-23-1Z"],
      ["#dacd6b", "M368,168c-2,5-5,9-10,11c-1-1-4-4-5-5c-2-4,6-10,8-12c2-2,1-3,2-5c2-4,8,0,9,2c3,4,0,9-4,9Z"],
      ["#741018", "M289,110c1-3,4-5,6-9c1-4,3-15,7-17c4-2,7,1,10,0c3-1,2-4,6-4c0,2,0,5-1,6c-1,2-6,4-8,6c-4,3-4,7-7,10c-2,2-6,2-8,4c-2,2,0,3-5,4Z"],
      ["#78121b", "M226,213c0-12,7-6,8-1c0,1-1,4-2,5c-4,8-14,5-21,2c0-6,0-9,7-10c0,1,1,2,1,3c2,0,5,1,7,1Z"],
      ["#bca7a5", "M144,219c1-9,10-8,14-15c22,2-2,24-14,15Z"],
      ["#a31a3c", "M139,249c-4-4-9-6-15-7c-1-4-1-5,1-8c3,0,23,3,24,5c0,1,0,4,0,5c-3,2-7,3-10,5Z"],
      ["#be243e", "M39,205c-10-8-6-12,5-12c1-3,2-6,3-9c4,0,8,0,9,4c1,9-12,12-17,17Z"],
      ["#dae375", "M359,280c-10-1-28-4-14-16c11,6,17,0,14,16Z"],
      ["#f4f4f4", "M107,276c-5,7-7,4-9-3c-21-2-1-18,2-3c4-1,7-1,11-2c5,7,5,7,4,12c-1,0-1,0-5,1c-1-2-2-3-3-5Z"],
      ["#7b0a08", "M318,77c-2,4-5,4-6,8c-1,0-3-1-4-1c-1-5-4-22,3-25c1,0,7,1,9,1c-3,6-5,11-4,17c1,0,1,0,2,0Z"],
      ["#146b26", "M352,250c-4,0-8-4-11-4c-2,0-8,2-9,2c-2-1-2-5-2-7c-2,0-5,0-7,0c0-1,0-3,0-4c5-2,17,0,22,1c1,5,2,7,7,8c0,1,0,3,0,4Z"],
      ["#49401c", "M292,217c-1-4-1-6,1-10c3,1,5,1,8,2c0,12,0,9-9,13c-3,1-3,2-7,2c-2,6-4,7-10,7c0-8,5-4,8-8c3-4-1-6,9-6Z"],
      ["#3c4117", "M241,200c0-2,1-3,1-5c4,2,10,4,13,6c1,1,1,3,1,4c-4,7-11,3-16,2c-1,0-7,0-8-1c-2-2,1-7,3-7c3-1,4,0,6,1Z"],
      ["#218a3d", "M299,283c2,0,10-2,11-2c1,0,2,2,2,3c5,7-10,11-14,8c-2-1-2-4-3-5c-3-3-3,1-5-7c1-1,3-3,4-4c4,1,5,3,5,7Z"],
      ["#d72440", "M173,278c-2-5-6-21-2-25c2-2,7-1,9-1c0,1,1,3,1,4c0,0,0,0,0,1c-4,5-1,14-4,19c-1,1-3,2-4,2Z"],
      ["#9b7045", "M128,199c0-3,0-6,3-8c3-2,12-1,14,1c3,4,1,10-3,12c-5,2-10-2-14-5Z"],
      ["#0a812e", "M388,148c-3-1-9-4-10-7c-1-1,0-4-1-5c-1-2-7-2-6-6c1-6,9-6,13-4c0,2,0,2-1,11c6,2,9,4,5,11Z"],
      ["#280e15", "M160,123c1-1,1-3,2-4c6,1,12,2,18,4c1,3,1,3,1,7c-3,4-6,5-11,6c-3-3-3-6-3-10c-2-1-5-2-7-3Z"],
      ["#be243e", "M276,189c5,1,23,4,22,11c-1,4-5,8-7,11c-4-2-3-8-4-12c-7-2-12-2-11-10Z"],
      ["#394317", "M423,288c-3-3-10,0-15-4c0-1,1-3,1-3c1-1,19-7,20-7c11,2-3,12-6,14Z"],
      ["#5f0b10", "M92,173c5,2,5,2,7,3c-1,7-1,15-5,21c-2,0-4-1-6-1c0-9,0-15,4-23Z"],
      ["#f4f4f4", "M139,300c-2-5,1-8,1-12c0-2-1-3-2-4c-2-6,3-12,9-11c2,6-2,6-2,11c1,1,3,1,4,2c-1,6-4,13-10,14Z"],
      ["#797d74", "M155,191c0-1,0-5,1-6c4-5,19,3,20,7c0,1-1,4-1,5c-7,2-13-3-20-6Z"],
      ["#7b0a08", "M34,313c5,15-22,13-19,3c1-2,2-3,4-3c5-1,10-1,15,0Z"],
      ["#4c121a", "M94,238c-1,4,1,9-1,13c-4,6-13,3-13-4c0-3,3-9,5-12c7,2,7,2,9,3Z"],
      ["#394317", "M220,266c1-4,2-4,3-7c1-3-7-10-8-14c2-2,15-2,17,0c3,3-1,7-4,7c-1,5-1,14-8,14Z"],
      ["#0f5823", "M394,291c8-1,25-10,30-2c-5,8-24,11-30,2Z"],
      ["#2d7939", "M360,288c0,2,1,4,1,6c-7,4-7,2-13-2c-2-1-4-1-6-2c-3-2-5-4-9-5c0-1,0-2,0-3c3-1,4-1,7,0c1,1,1,1,2,2c6,2,12,3,18,4Z"],
      ["#5f5230", "M175,230c5-4,9-10,17-8c0,3,1,5,1,8c-7,5-14,11-18,0Z"],
      ["#0a4b14", "M295,301c-4,0-9,1-11-3c-6-16,24-18,11,3Z"],
      ["#0a4b14", "M309,271c1-3,3-6,5-9c4,2,12,4,15,7c1,0,2,3,2,3c-2,10-17,2-22-1Z"],
      ["#04400b", "M221,279c2,1,4,2,5,4c2,2,4,17,3,18c-1,1-4,2-5,2c-7-7-6-9-4-18c1-2-1-4,1-6Z"],
      ["#680a0f", "M38,224c-2-1-8-2-9-3c-2-3-3-14,0-16c7-5,10,12,12,15c-1,1-2,3-3,4Z"],
      ["#660a0e", "M249,181c-25,7-19-18,0-8c0,3,0,5,0,8Z"],
      ["#0f5823", "M285,317c-6,0-6-3-10-5c-4-1-9-1-12-2c-1-1-2-3-2-4c4-4,19-5,22,0c2,2,0,8,2,11Z"],
      ["#0a812e", "M375,141c0,4,0,5-4,7c0,2,1,3,1,5c-4,1-11,4-11-3c-1-1-3-1-4-2c1-8,12-7,18-7Z"],
      ["#155b08", "M351,117c-1-1-5-3-5-4c-1-3,10-12,12-15c13,5-2,15-7,19Z"],
      ["#a31a3c", "M284,223c-3,1-8,5-11,4c-7-2-13-20,2-13c4,2,8,5,9,9Z"],
      ["#f4f4f4", "M142,169c9,0,18,0,27,1c0,1,1,3,1,4c0,0-1,1-1,1c-6,3-27,4-27-6Z"],
      ["#023505", "M300,155c5,0,6-1,7-6c2,0,5,0,6,1c2,1,4,9,3,11c-3,5-16,4-16-6Z"],
      ["#363b16", "M440,318c-11,1-18,0-19-12c11-6,11,5,19,7c0,2,0,3,0,5Z"],
      ["#2d7939", "M269,253c1-5,5-7,7-12c14,3,14,21-7,12Z"],
      ["#797d74", "M129,186c-3,1-5,1-8,0c-29-6,15-22,8,0Z"],
      ["#d9ca6a", "M285,223c1,0,1,0,5,2c0,1,0,1,0,2c14,6-2,20-7,7c-2-5-1-7,2-11Z"],
      ["#79121b", "M363,95c-2-5-3-8-7-11c2-6,12-8,14-1c1,3,0,7,0,10c-3,1-4,2-7,2Z"],
      ["#660a0e", "M406,223c1-2,3-4,5-5c12-6,13,17-1,14c-3-1-4-6-4-9Z"],
      ["#043b08", "M440,318c0,2,0,5,0,7c-8,2-20,4-16-9c6,0,11,1,16,2Z"],
      ["#033f0a", "M378,316c10,15-19,14-13,2c1-2,10-2,13-2Z"],
      ["#48121b", "M277,152c0,2,1,3,1,5c-1,0-1,0-5,3c-5-4-1-5-8-9c1-10,11-7,16-2c-1,2-1,3-4,3Z"],
      ["#033f0a", "M235,272c3-2,5-2,9-2c2,3,6,10,4,14c-1,2-2,3-3,6c-3,0-7-5-7-8c0-1,1-4,1-5c0-1-3-4-4-5Z"],
      ["#106424", "M399,166c0,8-4,8-10,6c-1,2-1,5-2,7c-6-2-3-7-8-11c2-7,9-6,12,0c3-1,5-1,8-2Z"],
      ["#023505", "M261,285c0,1,0,5,0,6c-1,3-24,5-13-9c4,1,9,1,13,3Z"],
      ["#9b7045", "M198,234c-4,3-4,3-6,3c0,1-1,5-2,6c-5,4-10-3-10-7c4-2,10-4,13-7c2,2,3,3,5,5Z"],
      ["#780c0e", "M381,122c1,0,3,1,4,1c1-1,2-3,3-4c1,1,3,1,4,2c0,1,0,1,0,2c8,2,6,5,5,12c-1,0-3,1-4,1c-3-5-10-9-12-12c0,0,0-2,0-2Z"],
      ["#155b08", "M286,137c0,1-3,4-3,4c-2,1-12-4-14-5c-3-4,0-9,4-7c5,1,10,4,13,8Z"],
      ["#320f17", "M218,145c0,4,0,6,2,9c-4,4,0,8-8,10c-2-2-4-3-6-5c0-2,1-3,1-5c2-1,4-1,6-2c1-4,0-7,5-7Z"],
      ["#53673c", "M411,219c1-3,2-5,5-5c0-3,1-8,1-11c0-3-5-6-5-10c3,1,9,4,10,7c4,9-1,18-11,19Z"],
      ["#6a0a0c", "M399,155c5,1,5,4,5,9c-4,1-8,6-12,5c-10-2,0-12,7-12c0-1,0-1,0-2Z"],
      ["#d7c969", "M235,182c13-1,17,1,8,13c-7-1-10-6-8-13Z"],
      ["#e7b670", "M320,47c-11-5-18-19,1-14c0,5-1,9-1,14Z"],
      ["#0c6329", "M346,312c0-2-1-4-1-6c6-4,11-4,17,0c0,2-1,3-1,5c-5,1-10,1-15,1Z"],
      ["#023b08", "M406,303c1-10,6-10,15-10c6,11-7,10-15,10Z"],
      ["#0e5722", "M259,247c3-12,20-11,16-2c-3,6-11,3-16,2Z"],
      ["#0a4b14", "M299,145c-6,2-12,2-17-1c0-2,2-6,3-7c6-3,14,2,14,8Z"],
      ["#54643a", "M393,136c11-4,9,18,6,21c-3,2-6,0-8-2c7-9,6-9,2-19Z"],
      ["#0a0b11", "M119,315c-2-20,21-4,10,2c-3,2-8,0-10-2Z"],
      ["#023605", "M283,243c-2,0-5-1-7-2c-10-4,5-19,9-5c1,3,1,5-2,7Z"],
      ["#ae627e", "M186,305c6,0,8-2,12-7c12,3,1,15-8,14c-1-4-1-4-4-5c0-1,0-1,0-2Z"],
      ["#0a0b11", "M130,294c-11,8-16-11-5-10c2,0,4,0,5,1c2,3,1,6,0,9Z"],
      ["#2d7939", "M349,85c4,0,7-1,10,1c4,3,6,11,0,12c-2,0-11-8-11-10c0,0,1-2,1-3Z"],
      ["#03400b", "M257,302c-1,0-1-1-2-1c2-7,5-10,6-17c2,0,5,0,7,0c1,8,0,15-10,15c0,1-1,2-1,3Z"],
      ["#0c6329", "M355,258c6,0,9-1,14,3c-1,7-5,9-11,8c-2-4-3-7-3-11Z"],
      ["#4b391a", "M413,244c-3-1-6-2-9-3c0-3,0-3,3-5c-1-2-1-4-2-6c0,0,1-1,1-1c4,1,7,2,11,3c0,2,1,3,1,5c-2,0-4,1-6,1c0,2,1,4,1,6Z"],
      ["#d9cf6a", "M364,100c16,2,7,21,0,12c-4-5-2-6,0-12Z"],
      ["#e4b26e", "M364,49c1-6-1-7-1-12c5-2,9,1,14,2c0,2,1,3,1,5c-9,4-9,4-14,5Z"],
      ["#f4f4f4", "M191,197c1,1,3,1,4,2c0,7-3,10-7,15c-9-2-5-6-1-11c2-2,2-4,4-6Z"],
      ["#0e5823", "M300,182c4,2,6,4,6,8c0,17-16,5-6-8Z"],
      ["#53673c", "M260,126c9,2,13,11,10,19c-7,0-8-12-11-17c0-1,1-1,1-2Z"],
      ["#651426", "M112,136c-3,0-5,0-8-1c-1,2-1,5-2,7c-1,0-3,1-4,1c-1-2-2-5-3-7c10-7,10-7,16-7c0,2,1,5,1,7Z"],
      ["#f4f4f4", "M107,297c-2,0-6,1-7,0c-2-1,0-10,2-11c0,0,3,0,4,0c2,3,1,7,1,11Zm0,0c1,0,3,1,4,1c1,8,1,8,0,10c-1,0-2-1-3-1c0-3-1-7-1-10Z"],
      ["#394317", "M244,223c3,2,6,3,8,6c5,5-9,13-11,1c-1-3,0-5,3-7Z"],
      ["#0f5823", "M248,292c3,0,6,1,9,1c-1,4-1,8,0,12c-4,4-9,1-10-4c1-1,3-1,4-2c-2-5-2-5-3-7Z"],
      ["#0d571b", "M357,280c4,1,7,1,10,3c0,2-1,5-1,7c1,1,3,1,4,2c0,1,0,1,0,2c-3,1-6,1-9,0c0-2-1-4-1-6c-1,0-2,0-3,0c0-3,0-5,0-8Z"],
      ["#0a4b14", "M424,324c-3-1-8-1-10-3c-6-5-1-11,10-6c0,3,0,6,0,9Z"],
      ["#670b0f", "M373,110c8,3,18,2,13,14c-6-3-9-7-14-10c0-1,1-3,1-4Z"],
      ["#0a0b11", "M124,264c3,0,5,0,8,1c1,1,1,3,1,4c0,11-17,7-9-5Z"],
      ["#d6d369", "M341,275c-9-2-14-3-8-13c4,0,7,0,10,4c-2,3-2,5-2,9Z"],
      ["#797d74", "M132,211c6,0,8,0,13,4c-3,12-16,5-13-4Z"],
      ["#a31a3c", "M39,205c-19-16,23-18,0,0Z"],
      ["#0c6128", "M347,169c-1,0-2,0-3,0c-1,7-6,6-12,7c-1-1-1-3-2-4c6-4,9-7,16-7c0,1,1,3,1,4Z"],
      ["#d4cd68", "M278,131c-3-1-5-3-8-4c1-3,5-9,9-9c1,0,4,3,5,3c-2,4-4,6-6,10Z"],
      ["#7a0c0d", "M70,197c3-1,3-1,7,0c0,2,0,2,2,10c-6,4-8,3-11-3c2-2,2-4,2-7Z"],
      ["#2d0e16", "M226,213c-1,0-6,0-7-1c-4-3-2-12,1-15c5,2,6,11,6,16Z"],
      ["#75151b", "M261,174c-3-1-7-1-10-2c-2-7,1-6,7-6c1-3,2-6,4-9c1,1,3,3,4,4c-4,4-7,7-5,13Z"],
      ["#136926", "M289,148c-6,2-19,0-18-8c0-4,9-1,11,1c0,1,0,3,1,3c1,1,5,2,6,2c0,1,0,1,0,2Z"],
      ["#f3eded", "M132,191c-6,2-13,1-19-1c0-2,1-4,1-6c7,1,15-1,18,7Z"],
      ["#79121b", "M233,175c-3-3-5-6-6-10c-3-9,13-1,11,6c0,1-4,3-5,4Z"],
      ["#5f5230", "M422,292c2-6,7-12,14-12c0,2,1,3,1,5c-4,2-7,4-9,8c-1,0-1,0-6-1Z"],
      ["#7b0a08", "M295,101c-12,28-21-11,0,0Z"],
      ["#48121b", "M226,165c4,3,10,13,8,18c-8-1-14-12-8-18Z"],
      ["#662215", "M440,260c0,6,0,12,0,18c-3,2-4,2-8,1c-1-5,1-7,5-10c-2-3-3-9,3-9Z"],
      ["#f4f4f4", "M194,192c-20-1-6-23-1-8c1,3,2,5,1,8Z"],
      ["#0a4b14", "M369,126c-4-1-5-2-7-5c3-5,4-9,10-7c1,0,2,2,2,3c-1,3-4,7-5,9Z"],
      ["#0b4e17", "M223,272c-1-2-1-4-2-6c7-4,4-18,13-13c0,9-8,8-7,17c-1,0-1,0-4,2Z"],
      ["#844030", "M301,199c-1,0-3,0-4,0c-1,0-1-2-2-3c-2-2-7-3-10-4c3-6,5-6,12-5c0,5,1,8,4,12Z"],
      ["#7b0a08", "M314,44c-2,1-4,3-6,4c-2-2-11-11-4-14c1,0,4,1,5,1c2,1,4,7,5,9Z"],
      ["#033f0a", "M309,270c-8-4-8-6-3-13c9,4,9,6,3,13Z"],
      ["#48121b", "M223,108c-3-2-7-4-10-6c-1,1-1,3-2,4c-7-1-7-5-4-11c7,3,14,6,16,13Z"],
      ["#e4b36f", "M338,24c0-1,1-11,2-12c6-6,9,8,8,12c-4-1-6-1-10,0Z"],
      ["#ae617d", "M170,310c5,0,10-2,15-2c1,4,1,6-1,9c-3-1-4,0-5-3c-3,0-2,1-4,3c-1,0-3-1-4-1c0-2-1-4-1-6Z"],
      ["#0f5823", "M304,233c1-2,1-5,2-7c12-1,17,18-2,7Z"],
      ["#f2e8e8", "M145,262c4-2,5-1,9-2c11-2,8,7,6,14c-7-7-2-9-15-12Z"],
      ["#155b08", "M358,268c-7,1-13,0-13-8c4-1,6-2,10-2c1,3,2,7,3,10Z"],
      ["#cb9761", "M128,199c-7-1-12,0-13-8c4-2,12-1,15,2c-1,2-1,4-2,6Z"],
      ["#320f16", "M87,152c-2-3-2-16,2-17c1,0,5,1,6,1c0,2,1,3,1,5c-4,3-8,6-9,11Z"],
      ["#a31a3c", "M217,230c-2,1-5,2-7,2c-7,0-3-15,5-9c4,2,3,3,2,7Z"],
      ["#166e26", "M297,277c5-4,13-4,13,4c-7,4-7,4-12,2c0-2-1-4-1-6Z"],
      ["#312133", "M175,148c-4,0-12,0-14-5c-4-8,12-1,14,1c0,0,0,3,0,4Z"],
      ["#79121b", "M66,304c2,1,4,2,6,3c-1,5-2,9-6,12c-2-1-4-3-6-4c1-6,5-4,6-11Z"],
      ["#2d7839", "M374,116c13,5,4,15-4,10c1-4,2-7,4-10Z"],
      ["#0a0b11", "M215,112c12,9,5,17,0,13c-4-3-3-10,0-13Z"],
      ["#214e21", "M427,263c-5-1-8-4-13-5c1-3,2-6,3-9c5,1,6,4,6,9c1,1,3,1,4,2c0,1,0,2,0,3Z"],
      ["#2d7939", "M305,176c3,2,6,4,9,6c-1,4-4,4-8,6c-4-4-5-8-1-12Z"],
      ["#79121b", "M71,286c-2-2-2-3-2-5c0-13,17-1,9,2c-2,2-5,2-7,3Z"],
      ["#166e26", "M271,262c-23,1-1-15,1-8c0,1-1,6-1,8Z"],
      ["#166e26", "M297,119c1,11-4,10-12,5c2-7,6-5,12-5Z"],
      ["#116425", "M349,286c0,11-11,1-16-1c0-1,0-2,0-3c5-2,11,3,16,4Z"],
      ["#f4f4f4", "M122,164c6-1,9-1,15,2c0,1,0,2,0,3c-5,2-10,1-15-1c0-1,0-3,0-4Z"],
      ["#5c5632", "M282,191c0-1,0-3,0-4c4-2,3-3,6-5c2-1,9,0,11,1c0,1-1,3-1,4c-5,0-10-1-12,4c-1,0-3,0-4,0Z"],
      ["#f3ecec", "M117,196c5,2,13,1,15,7c-2,2-3,3-5,5c-3-4-5-7-10-9c0-1,0-2,0-3Z"],
      ["#f1d2d2", "M159,201c5,1,10,2,15,3c0,1,1,3,1,4c-10,4-8,0-16-4c0-1,0-2,0-3Z"],
      ["#370f17", "M211,218c-3-1-5-1-8-3c0-3,1-5,1-8c3,1,5,1,8,3c0,3-1,5-1,8Z"],
      ["#ecbb73", "M427,262c7,0,8,2,11,8c-1,1-1,1-6,5c-1,0-1-1-2-1c0-8-3-8-3-12Z"],
      ["#5f5230", "M243,206c-5,1-8,1-12-1c3-10,10-9,12,1Z"],
      ["#f4f4f4", "M136,175c4,1,5,1,6,5c2,0,5,0,7,0c0,1,0,3,0,4c-2,4-13-1-13-9Z"],
      ["#171727", "M98,161c1-6,4-11,10-11c2,7-4,11-10,11Z"],
      ["#280e15", "M147,125c-1,0-4,2-5,2c-3,0-8-10-6-12c5,3,9,5,11,10Z"],
      ["#f4f4f4", "M91,291c-1-6-5-12,4-12c2,3,2,9,0,12c-1,0-3,0-4,0Z"],
      ["#f3eaea", "M54,196c1-2,1-4,2-6c8-1,21,8,12,14c-2-9-5-13-14-8Z"],
      ["#2d7939", "M316,161c0-2,0-2-3-11c2-2,5-1,7-1c2,3,1,7,2,11c-2,2-4,1-6,1Z"],
      ["#0e5411", "M361,164c-10-8-2-5,1-11c4,1,6,1,10,0c1,1,1,2,2,3c0,1-1,1-1,2c-3,0-6-1-9-1c-1,2-2,5-3,7Z"],
      ["#53351b", "M288,218c-3,8-4,13-13,13c0-8,5-4,8-8c2-3-1-5,5-5Z"],
      ["#5f5230", "M188,130c-3,3-5,6-7,10c-1,0-1,0-5-2c1-8,5-10,12-8Z"],
      ["#d72440", "M113,241c-6-1-8-3-11-8c1-1,1-2,2-3c3,2,7,4,10,6c0,2-1,3-1,5Z"],
      ["#53653b", "M260,170c0-1-1-1-1-2c3-3,6-6,7-10c2,0,3,0,5,0c3,7-6,9-11,12Z"],
      ["#0a4b14", "M362,306c3-1,4-2,5-5c2,0,3,1,5,1c0,7-2,8-9,8c0-1-1-3-1-4Z"],
      ["#023505", "M268,293c-5-23,19,1,0,0Z"],
      ["#6c0a0c", "M220,222c-1,1-2,2-3,3c-6-6-8,1-16-7c0-1,1-2,1-3c6,1,12,4,18,7Z"],
      ["#f4f4f4", "M210,281c0,8,0,8-1,10c-6-1-8-10-4-11c1,0,4,1,5,1Z"],
      ["#312133", "M159,140c-6,3-10,1-10-6c6-3,9,0,10,6Z"],
      ["#cb9761", "M373,165c-4,0-10-3-11-7c6-6,12,0,11,7Z"],
      ["#3b3817", "M277,152c0,2,1,3,1,5c-1,0-1,0-5,3c-8-6,2-7,4-13c1,1,3,1,4,2c-1,2-1,3-4,3Z"],
      ["#0a4b14", "M394,291c-3,5-13,11-13,1c5-2,8-2,13-1Z"],
      ["#6d152a", "M232,217c-1-1-5-3-6-4c0-1,0-7,1-7c6-2,7,7,5,11Z"],
      ["#0a4b14", "M399,283c19-10,7,21,0,0Z"],
      ["#171727", "M215,189c3,1,4,2,5,5c3,9-14,5-5-5Z"],
      ["#0a4b14", "M316,301c-1-3-1-7-2-10c5-2,6,1,9,4c-2,4-3,6-7,6Z"],
      ["#78121b", "M96,206c-5-2-11-4-8-10c8,1,8,2,8,10Z"],
      ["#483e21", "M388,174c-1-7-1-7,0-9c3,5,6,3,11,1c0,8-4,8-10,6c0,1-1,1-1,2Z"],
      ["#6d1429", "M54,216c6-5,6-5,9-5c1,2,1,3,2,5c-4,5-7,5-11,0Z"],
      ["#6d152a", "M126,129c0-4,2-5,5-7c2,1,4,3,6,4c0,1-1,2-1,3c-3,0-7,0-10,0Z"],
      ["#116827", "M363,94c-4,0-11-4-11-9c6-1,10,3,11,9Z"],
      ["#03400b", "M352,173c-1,1-1,1-6,5c-1-1-3-2-4-3c1-2,1-4,2-6c4,0,6,1,8,4Z"],
      ["#2d7939", "M283,174c-1,0-3,0-4,0c-1-3-3-9-1-11c6,3,5,5,5,11Z"],
      ["#4f1220", "M94,170c-2-1-5-2-7-3c0-6,0-6,1-8c5,2,8,6,6,11Z"],
      ["#171727", "M219,163c1,2,2,5-1,6c-7,6-10-10,1-6Z"],
      ["#711a1b", "M381,122c1,0,3,1,4,1c1-1,2-3,3-4c1,1,3,1,4,2c0,2-1,4-1,6c-5,0-8,0-10-5Z"],
      ["#f1d2d2", "M126,258c5,0,7-1,10,3c-1,1-2,3-3,4c-1,0-1,0-6-1c0-2-1-4-1-6Z"],
      ["#dec2c2", "M94,245c-1-2-1-4-2-6c4-3,4-3,7-3c0,2,1,5,1,7c-2,1-4,1-6,2Z"],
      ["#79121b", "M286,114c-11,9-11-9-3-5c2,1,3,3,3,5Z"],
      ["#f4f4f4", "M229,340c2-10,10-8,10,0c-3,0-7,0-10,0Z"],
      ["#5d492b", "M267,135c0,0-4,0-4,0c-2-2-4-6-3-9c3,1,5,2,8,4c0,2-1,3-1,5Z"],
      ["#166e26", "M349,98c-2,6-2,6-8,6c0-1-1-3-1-4c2-1,3-3,5-4c1,1,3,1,4,2Z"],
    ],
  },
  elf: {
    x: 411, y: 552, k: 5,
    clip: "M0,280c152,0,303,0,455,0c0-7,0-14,0-21c-1,0-2-1-3-1c-7,7-25,3-34,4c-5,0-10,4-15,2c-3-2-6-7-7-10c-23,4-10-14-13-19c-3-7-26-15-7-22c-1-7-7-10-14-8c-1,7-3,11-10,11c-1,0-4-1-5-1c-1-1-2-10-2-12c1-6,6-5,9-4c10,4,16-6,22-12c1-1,4-2,5-3c0,0,0-2,0-2c0-4-2-6-3-9c0-3,2-8,2-11c-7-4-10,3-15,1c-1-1-3-3-5-4c-2-1-5,0-7-2c-4-4-4-15-5-21c-3-1-3-1-6-1c-3,7-4,9-12,6c0-3,0-8,2-10c1-3,5-2,8-3c4-2,9-10,14-6c3,2,2,8,4,11c14-4,11,13,20,12c9-1,13-18,22-13c6,4,2,17,13,22c4,2,9,2,13,3c4,1,4,3,8,0c7-4,2-9,2-15c0-5,3-6,1-10c-1-4-6-7-7-10c-1-2,0-5-1-7c-2-4-10-2-14-4c-7-4-13-14-19-19c-3-2-13-8-15-9c-7-3-15-4-21-9c-5-3-8-9-14-10c-3,0-24,2-26,5c-2,4,0,7-5,10c-2,2-5,0-8,1c-4,3-10,7-14,10c-2,1-4,3-6,4c-4,1-13-1-14,6c0,2,1,5,1,7c0,2,0,7,1,8c5,4,9,2,13,8c2,0,3-1,5-1c0-2,1-5,1-7c5-2,8,0,13,0c2,0,4,0,6,0c2,1,3,1,4,3c1,3,0,6-1,8c-7,14-14,1-22,5c-6,2,0,9-9,11c-6,2-12,1-17,2c-1,0-2,0-3,0c-1,1-5,5-6,6c-1,2-1,18,0,20c1,2,2,3,3,5c1,3,0,6,0,9c0,3,2,4,2,6c0,3-2,7-1,9c2,5,7,0,9,0c3,0,14,14,28,16c6,1,20-4,16,8c-1,3-3,6-7,7c-7,1-7-9-13-7c-4,1-5,12-11,5c-4-3,1-9-3-11c-7-4-9,8-14,6c-8-4-3-9-6-14c-2-2-5-2-6-3c-1-1-1-4-1-5c-2-3-4-4-6-6c0,0-1-1-1-1c0-1,1-4,1-5c2,0,4,0,6,0c1-3,1-5,0-8c-4-1-5-2-8-4c-10-4-9-5-5-15c17,1,3-8,2-15c-3-1-3-1-6-1c-1,3-4,8-7,9c-11,5-11-13-13-15c0,0-3-1-4-1c-2,0-5,2-5,4c-1,4,3,13,0,17c-2,3-8,1-11,3c-4,3-2,11-4,13c-1,1-2,1-3,1c-3,3-2,8-1,11c2,0,7-1,9,0c2,1,3,3,6,3c2,0,5-1,7,0c2,1,3,4,5,5c0,0,3-1,4-1c0-4,0-7,0-11c2,0,3-1,5-1c1,6,1,16,6,19c6-3,9-5,15-1c-3,15-8,5-14,10c-1,2-1,4-2,5c-1,2-3,3-3,6c0,3,1,2,2,4c1,2,0,4,2,6c2,3,5,3,7,5c3,5,6,12,11,16c2,2,5,2,6,3c1,1,1,6,1,7c-4,2-6,5-9,7c-3,1-27,1-29-1c-2-2-1-5-4-6c-7-3-12-4-14-13c-1-8,4-11-1-18c-3,0-8,2-10,1c-1-1-30-22-30-22c-2-4,1-15,2-19c5,0,14-3,11-10c-2-4-5-2-5-9c0-6,4-16,5-22c16,1,7-2,13-8c3-3,7,6,14-2c7-8,1-7,1-15c5-3,7,0,12-1c3,0,9-7,10-9c2-7-6-5-9-6c-1,0-3-3-3-4c-8-10,2-9,2-15c0-3-9-8-10-13c0-4,3-10,4-14c1-5,0-11,0-16c-13-3-8,7-17,11c-2,1-7-3-10-2c-2,1-3,5-5,6c-3,2-7-1-12,3c-4,3-6,13-9,14c0,0-1,0-1,0c-3-1-6-2-9-3c-3,0-5,1-7,2c-3,0-11-1-14-2c-1-12-16-16-26-17c-4-11,11-12,5-22c-17,1-9-3-8-12c0-2-2-6-3-8c-2,0-3,0-5,0c-4,8-8,12-9,21c0,4,2,9-1,12c-5,4-7-6-12-4c-3,0-5,2-6,4c-8,9,2,9,2,17c-1,0-4,1-5,3c0,1,1,4,1,5c-1,6-2,7-1,13c-1,1-7,3-8,4c-1,2,6,17,7,18c3,2,8,0,9,4c4,9-8,6-8,11c0,3,12,8,5,12c-1,0-5,0-6,0c-11-2-8-5-15-12c-7,4-13-3-17,0c-3,3-6,13-4,17c0,1,2,1,2,2c1,3-1,8,1,11c1,3,3,4,3,7c0,7-10,5-6,17c1,2,2,3,3,5c1,2,0,4,2,6c2,3,10,11,13,13c4,3,10-1,12,7c1,6-5,10-7,14c-1,2-1,4-2,6c-1,1-5,3-5,5c0,0,1,5,1,5c1,1,6,2,7,3c0,2-1,3-1,5c-4,0-6,1-9,4c2,4,5,4,6,8c-9,2-19,0-21,12c-5,1-11,2-16,3c-1,3-1,3-1,4Z",
    p: [
      ["#be5f44", "M160,190c4,7-3,16,2,21c6,7,17,11,24,18c1,1,3,4,4,4c4,1,7-4,11-1c0,1,3,3,3,4c0,5-6,8-1,19c1,2,3,2,4,3c1,1,1,3,2,3c5,3,10-2,9,8c-4,1-9,1-13,2c-9,1-16,5-26,4c-7-1-13-4-19-5c-7,0-17,4-20-4c1,0,1,0,2,0c1-3,1-5,2-8c-8-3-16-5-20,4c-14-1-14-29-14-39c-1,0-35-12-35-12c-2,0-4,0-5,1c0,0,0,0,0,1c0,0,0,0,0,0c0,1,1,1,1,1c2,9-4,9-5,16c-3,9-5,21-5,30c0,2,0,4,0,5c0,1-1,1-1,1c0,0-1,2-1,2c-4,3-13-3-16-2c-2,1-4,4-6,5c-4,2-16,7-19,3c-1-1-1-7-1-9c7-3,14-3,22-3c0,0-1-3-1-3c-1-1-12-3-6-9c2-2,7-1,10-1c0-2,0-5,0-7c-2,1-6,2-8,0c-6-6,4-9,6-13c0-2,0-4,1-5c2-3,7-7,7-12c0-2-3-6-5-7c-1-1-5,1-6,1c-4-1-8-8-10-11c-1-1-4-2-5-4c-5-5-6-15-5-22c2-1,5-2,7-3c-3-12-6-6-4-21c-9,0-1-16,1-20c6,0,8-1,13,4c4-12,11,2,11,8c9-1,9,1,15,1c1-2,1-4,2-6c-11-4-11-10,1-11c0-1,0-1-1-9c-2,0-6,2-7,1c-6-3-9-17-8-22c6-1,6-1,9,0c-3-8-2-7-1-14c1-7-5-11,7-8c-2-6-10-7-7-15c1-3,4-5,5-8c8,0,8,1,13,6c1-1,3-2,4-3c1-3-1-12,0-17c1-4,4-6,6-9c1-3,2-6,5-6c11,0,3,14,4,18c1,6,26-3,6,18c-1,1-3,3-2,5c0,1,3,3,4,3c1,0,4-1,6-1c4,1,16,8,17,12c0,1,0,4,0,6c5-1,10,0,15,0c2,0,4-2,7-2c4,1,6,3,10,3c3-10,9-19,21-16c4-13,10-2,18-7c3-2,2-8,5-9c1-1,3-1,5-1c10,0,0,28-1,33c5,2,2,3,5,7c3,4,5,0,6,7c-1,0-1,0-5,2c0,6,2,9,3,14c4,0,7,0,10,2c1,1,3,3,3,4c0,2-9,10-11,11c-6,1-4-6-15,3c3,1,6,1,6,5c0,2-2,4-3,6c-7,11-8,3-16,3c-1,10-3,9-12,8c-2,2-5,22-6,27c2,0,3,1,5,1c1,4,1,13-5,14c-2,1-6-2-8-3Z"],
      ["#316e39", "M289,231c1-2,1-3,4-3c2-12,9-4,13,2c9-3,10-6,11-15c-16,0-27,2-39-11c0,0-3-4-4-4c-2,0-7,2-9,3c-1-1-3-2-3-3c-1-2,1-6,1-8c0-3-2-5-2-8c0-3,1-6,0-9c-1-2-2-4-3-6c-1-2-1-15-1-17c0-1,6-8,7-9c3-3,12,0,16,0c3,0,7-2,10-3c-2-19,11-8,16-7c3,0,6-5,10-5c1-17-5-13-20-14c-2,5-1,9-6,11c-2-2-4-3-4-6c-9-2-13-1-13-11c0-3-2-10,0-12c3-3,8-2,11-3c10-2,16-11,24-14c3-1,6,0,8-1c5-3,1-9,7-12c4-2,23-2,27-1c1,0,1,0,1,0c4,2,5,7,9,9c7,5,13,5,20,8c4,2,7,5,10,7c2,0,5,0,6,1c1,1,2,4,3,5c3,3,8,5,11,9c2,2,3,6,5,7c5,3,10,0,16,4c0,1-2,6-3,6c-3,1-7,0-10,1c-9,3-8,16-2,22c6,6,14,1,21-1c2,3,2,6,1,10c0,2-2,5-3,6c-1,1-4,1-5,1c-1,0-1-2-2-2c-4-2-10-1-15-3c-17-7-4-20-19-24c-2,3-11,14-14,15c-2,0-3-1-5-1c-12-5-2-13-16-11c-1,0-3,0-4-2c-1-2,2-9-2-10c-5-1-14,7-21,8c-1,4-1,8-2,12c2,0,5,1,7,0c4-2,3-16,11-6c4,4,3,15,5,21c3,1,7,1,10,2c0,2,1,3,1,5c7-3,9-5,17-4c0,3-3,12-2,14c1,3,6,5,3,10c-1,1-5,3-6,4c-2,1-2,5-4,6c-1,1-3,1-4,2c-6,4-6,5-14,5c-1-1-1-3-2-4c-12,7-3,7-6,17c10,5,13-1,15-10c11-3,26,10,8,12c1,11,14,14,16,18c0,2-4,10-1,20c25-2,10,7,19,9c3,1,39-2,46-2c1-1,1-3,2-4c1,0,3,0,4,0c0,4,0,9,0,13c-12,2-24,1-35,2c-7,1-16,4-23,4c-4,0-7-4-14-4c-6,0-12,2-18,3c-13,1-27-3-41-3c-8,0-17-1-25,0c-5,1-11,3-16,3c-11-1-23-4-33-6c0-2,1-3,1-5c2,0,4-1,6-1c0-2-1-5-1-7c-3-1-5-1-8-2c-1-3-1-5-2-8c-2,0-4-1-6-1c0-2-2-8-3-9c-1-1-5-1-6-2c0,0,0-1,0-1c-1-2-1-5-2-7c-2-2-3-1-3-4c0-1,0-2,0-2c2-4,4-2,6-10c3-1,6-2,8,0c7,5-1,9-3,11c-1,1-1,3-1,4c3,2,5,2,9,2c3-7,8-13,11-20c2,0,5,1,7,1c1,5,2,10,3,15c2,0,4,0,6,0c1-4,1-7,6-7c11,0,4,9,8,15c-4,3-11,19-5,23c2,2,7,1,10,1c0-7,0-11,4-17c-2-2-2-3-2-6c-1,0-3-1-4-1Z"],
      ["#b97246", "M56,91c-3-8-2-7-1-14c1-7-5-11,7-8c-2-6-10-7-7-15c1-3,4-5,5-8c8,0,8,1,13,6c1-1,3-2,4-3c1-3-1-12,0-17c1-4,4-6,6-9c1-3,2-6,5-6c11,0,3,14,4,18c1,6,26-3,6,18c-1,1-3,3-2,5c0,1,3,3,4,3c1,0,4-1,6-1c4,1,16,8,17,12c0,1,0,4,0,6c5-1,10,0,15,0c2,0,4-2,7-2c4,1,6,3,10,3c3-10,9-19,21-16c4-13,10-2,18-7c3-2,2-8,5-9c1-1,3-1,5-1c10,0,0,28-1,33c5,2,2,3,5,7c3,4,5,0,6,7c-1,0-1,0-5,2c0,6,2,9,3,14c4,0,7,0,10,2c1,1,3,3,3,4c0,2-9,10-11,11c-6,1-4-6-15,3c3,1,6,1,6,5c0,2-2,4-3,6c-7,11-8,3-16,3c-1,10-3,9-12,8c-2,3-2,3-1,6c-3,0-5,1-8,2c-5-4-3-14-3-20c-1-13-9-22-23-19c-6,2-12,13-16,13c0,12,2,22-14,22c1,6,3,7,9,8c-2,16-24,16-23-7c-3-2-7-3-10-4c-1,1-2,2-3,3c2,5,2,8,1,13c-17-2-9-18-5-20c3-1,7,0,10-1c0-2,1-3,1-5c1,0,1,0,6,1c1-2,1-4,2-6c3,0,5-1,8-1c1-2,2-6,2-8c0-2-1-3-2-4c-2-4-2-12-2-16c-3,0-12-4-14-4c-3,1-4,4-6,6c-2,2-3,2-5,3c-6,4-6,17-14,19c-6,2-19-9-1-11c0-3-1-6-1-9c-2,0-6,2-7,1c-6-3-9-17-8-22c6-1,6-1,9,0Z"],
      ["#000202", "M289,231c1-2,1-3,4-3c2-12,9-4,13,2c13-4,6-10,13-16c6-4,18-7,25-10c3,4,3,5,2,10c16,8,12-11,18-11c10,0,21,11,5,13c1,11,14,14,16,18c0,2-4,10-1,20c25-2,10,7,19,9c3,1,39-2,46-2c1-1,1-3,2-4c1,0,3,0,4,0c0,4,0,9,0,13c-12,2-24,1-35,2c-7,1-16,4-23,4c-4,0-7-4-14-4c-6,0-12,2-18,3c-13,1-27-3-41-3c-8,0-17-1-25,0c-5,1-11,3-16,3c-11-1-23-4-33-6c0-2,1-3,1-5c1,0,1,0,6-1c0-2-1-5-1-7c-3-1-5-1-8-2c-1-3-1-5-2-8c-2,0-4-1-6-1c0-2-2-8-3-9c-1-1-5-1-6-2c0,0,0-1,0-1c-1-2-1-5-2-7c-2-2-3-1-3-4c0-1,0-2,0-2c2-4,4-2,6-10c3-1,6-2,8,0c7,5-1,9-3,11c-1,1-1,3-1,4c3,2,5,2,9,2c3-7,8-13,11-20c2,0,5,1,7,1c1,5,2,10,3,15c2,0,4,0,6,0c1-4,1-7,6-7c11,0,4,9,8,15c-4,3-11,19-5,23c2,2,7,1,10,1c0-7,0-11,4-17c-2-2-2-3-2-6c-1,0-3-1-4-1Z"],
      ["#fbfbf7", "M140,266c2,3,3,3,6,4c6,0,10-2,16-1c8,1,14,5,23,5c8,0,15-4,23-5c13-1,28,0,41,0c12,0,22,5,33,5c5,0,10-2,15-2c7-1,15-1,22-1c16,0,32,3,47,3c6,0,11-3,18-3c5,0,10,4,14,4c6,0,13-3,19-4c13-1,25-1,38-1c0,3,0,7,0,10c-152,0-303,0-455,0c0-2,0-3,0-5c5-1,11-1,16-2c2,0,4,1,7,1c8,0,15-4,21-9c5,3,10,2,15,2c2-12,2-27,7-38c0-3,5-8,5-10c0-2-4-6-1-8c0,0,2-1,2-1c5-1,9,3,12,5c7,4,20,1,26,7c0,0,1,1,1,1c2,4,0,15,1,21c1,5,8,13,8,17c1,0,1,0,4,1c4-10,12-9,21-4c-1,3-2,5-3,8c-1,0-1,0-2,0Z"],
      ["#be3824", "M160,190c4,7-3,16,2,21c6,7,17,11,24,18c1,1,3,4,4,4c4,1,7-4,11-1c0,1,3,3,3,4c0,5-6,8-1,19c1,2,2,2,4,3c1,0,1,2,2,3c5,4,10-3,9,8c-4,1-9,1-13,2c-9,1-16,5-26,4c-7-1-13-4-19-5c-7,0-17,4-20-4c1,0,1,0,2,0c1-3,1-5,2-8c-8-3-16-5-20,4c-13-1-14-29-14-39c-10-5-51-8-44-26c8,0,8,3,15,5c7,3,5-4,12,6c4-1,5-1,7-4c2,0,5,1,7,1c2,7,10,8,16,10c2-9,2-11-4-18c1-2,4-6,6-6c4-1,8,1,11,0c9-2,13-9,22-3c1-5,9-15,15-9c2,2,2,19-13,11Z"],
      ["#fbdcb9", "M158,189c-3-2-5-3-8-2c-6,0-11,5-18,5c-4,1-8,0-12-1c-4-1-11,0-16-1c-2-1-20-7-21-8c-1-1,0-2-1-3c-2-2-6-2-9-4c-1-2-2-3-3-5c-1-2-4-3-5-5c-5-7-7-17-7-26c3-2,3-4,5-7c2-2,4-3,6-6c3-3,4-8,7-11c2-3,5-5,8-7c1-2,2-4,5-5c3-1,9,4,14,4c1,1,5,21,5,22c0,2-2,5-3,8c-3,0-5,1-8,1c-1,2-1,3-2,5c-1,0-1,0-6-1c0,2,0,4-2,6c-4,3-16-1-13,15c1,4,6,4,9,5c0-3-3-14,0-16c3-2,10,1,12,4c3,5,1,14,7,17c8,4,10-6,15-6c0-1,1-3,1-4c-7-1-9-1-9-8c3-1,10-2,11-5c4-4,1-10,2-15c2-3,4-6,7-8c8-7,15-11,25-6c11,6,9,26,9,37c3-1,5-1,8-1c1,4,0,5-1,9c-1,3,0,7-2,10c-3,6-8,7-10,13Z"],
      ["#fabba1", "M298,175c-3-3-3-5-3-9c-1,0-1,0-2,0c-3-17,8-12,19-18c3-2,7-7,9-8c4-1,13,3,16,2c5-2,2-13,10-8c4,3,4,17,6,23c3,1,7,1,10,2c0,1,0,1,1,5c7-3,9-5,17-4c0,3-3,12-2,14c1,3,6,5,3,10c-1,1-5,3-6,4c-2,1-2,5-4,6c-1,1-3,1-4,2c-6,4-6,5-14,5c-1-1-1-3-2-4c-5,2-7,7-11,9c-18,11-43,15-60,1c-4-3-10-8-10-14c-1-7,7-8,7-15c5-2,3,0,6,1c4,1,11-2,14-4Z"],
      ["#bc3a26", "M34,129c4-11,11,2,11,8c20-4,12,16,21,29c2,2,5,3,6,5c1,1,0,3,1,4c4,4,9-1,10,7c8,1,14,5,22,7c5,1,10,0,15,1c1,0,2,2,3,3c-1,2-2,3-3,5c6,5,7,10,3,17c-7-1-15-2-16-10c-2,0-5-1-7-1c-1,4-3,5-7,5c-6-8-5-4-12-6c-2,0-3-3-5-4c-2-1-6,0-8-1c-2-1-2-6-4-7c-1-2-4-3-5-4c-2-2-7-12-8-14c-13-1-8-6-8-16c-1,1-1,1-8,4c1,6,3,11,0,17c-2,0-8-1-9-3c-2-2-2-10-3-13c-1-2-4-3-4-6c0-3,1-8,1-11c-9,0-1-16,1-20c6,0,8-1,13,4Z"],
      ["#efc397", "M140,266c0,1,0,1,0,2c-5,0-7,1-9,5c-3-1-4-2-6-3c-5-3-5,6-10,6c-8,0-8-4-12-5c-4-1-9,0-12,0c-9-1-17-2-25-5c-1,0-5-1-5-1c-4-5,2-23,3-29c1-7,4-10,7-16c0-1,0-1,0-1c0-1-2-3-2-4c0-1,0-4,1-4c0,0,2-1,2-1c5-1,9,3,12,5c7,4,20,1,26,7c0,0,1,1,1,1c2,4,0,15,1,21c1,5,8,13,8,17c1,0,3,1,4,1c4-10,12-9,21-4c-1,3-2,5-3,8c-1,0-1,0-2,0Z"],
      ["#facb9f", "M158,189c-9-6-17,3-27,4c-10,0-22-2-32-5c5-9,13,2,18-2c1-1,1-5,2-7c4-7,12-7,12-17c-4,0-11-5-11-9c0-3,2-5,2-7c1-5-2-8,1-13c8-12,30-22,38-4c3,8,2,20,2,29c3-1,5-1,8-1c1,4,0,5-1,9c-1,3,0,7-2,10c-3,6-8,7-10,13Z"],
      ["#783b26", "M210,108c-11-5-21-6-32-2c-3,1-4,4-7,4c-4,0-7-4-11-5c-3,0-6,1-9-1c0,0-2-1-2-1c0-1,0-6,0-7c0,0,0,0,2-1c0,0,0-3,0-3c0,0-1,0-1-1c-5-3-13-1-14-10c0-1,0-2,1-3c7-4,11,1,18,1c3-10,9-19,21-16c4-13,9-2,16-6c5-3,4-9,7-11c2,0,4,0,5,0c10,1,0,28-1,33c6,2,2,4,5,7c3,3,5,0,6,7c-2,1-3,1-5,2c0,5,3,9,1,13Z"],
      ["#700d07", "M62,69c-2-6-10-7-7-15c1-3,4-5,5-8c8,0,8,1,13,6c1-1,3-2,4-3c1-2-1-13,0-17c1-4,4-6,5-9c1-1,3-5,4-6c15-4,4,18,7,20c4,3,13-4,12,6c-1,3-4,7-6,9c-1,1-4,3-3,6c0,1,3,3,4,3c1,0,4-1,6-1c4,1,15,8,17,12c4,11-9,15-17,15c0,1-1,8-2,8c-6,2-22-3-22-11c-3-1-6-2-9-3c-7-1-16,0-18-8c-1-1-1-3-1-3c3-3,5-2,8-1Z"],
      ["#a51620", "M299,176c-3,1-9,4-12,4c-3,0-6-2-9-2c2,9-8,5-5,21c-3,2-6,5-9,2c-1,0-1,0-1-1c-2-3,0-6,0-9c-1-2-2-4-2-6c0-4,1-7,0-10c-1-2-2-4-3-6c-1-2-1-15-1-17c0-1,6-9,7-9c1,0,3-1,4-1c4,0,9,1,12,1c3,0,7-2,10-3c-2-19,11-8,16-7c3,0,6-5,10-5c0-5,1-9-2-13c4-4,13-3,18-3c0-1,1-1,1-2c4,2,7,5,12,7c-1,9-4,12-13,13c-1,4-1,7-2,11c-3,0-6-1-8,0c-3,1-4,3-6,5c-6,6-14,7-22,8c-1,4-1,8-1,12c1,0,1,0,2,0c1,3,2,7,4,10Z"],
      ["#ca7e50", "M170,118c-8,1-10,2-14-6c-3,0-7,0-10,0c-2-4-3-8-8-8c0,5,2,9-4,9c-2,0-5,0-6-1c-6-6-4-13-16-13c1,5,3,13,8,15c1,1,4,1,5,2c1,1,1,3,0,4c-2,3-3,3-6,3c-11-1-5-9-8-15c-2-3-7-6-6-10c0-1,2-2,3-3c2-3,2-7,5-9c2-1,4,0,5-1c5-3,1-9,12-8c2,0,5,1,6,2c2,2,3,8,5,9c4,2,7,0,11,4c0,1-1,3-1,4c-1,0-1,0-2,0c0,2,0,5,0,7c4,1,9,0,13,2c2,1,5,4,7,4c3,0,5-2,7-3c9-4,21-4,30-1c2,1,4,3,6,4c4,2,10-2,12,4c1,3-7,12-10,13c-1,1-6-2-8-1c-4,1-7,4-10,6c-4,2-18,4-18-2c-6,2-4,14-10,13c-4-1-3-7-2-9c2-5,3-10,4-15Z"],
      ["#fabca2", "M364,164c7-3,9-5,17-4c0,3-3,12-2,14c1,3,6,5,3,10c-1,1-5,3-6,4c-2,1-2,5-4,6c-1,1-3,1-4,2c-6,4-6,5-14,5c-1-1-1-3-2-4c-4,2-6,6-10,8c-7,5-21,11-29,6c-2-2-4-3-4-6c-7,1-21-1-21-10c5-2,8-2,13,0c4,0,9-1,13-2c0-1,1-3,1-4c6,1,10,1,12,8c1,0,4-1,5-2c2-3,3-10,6-13c1-1,3-2,4-3c2-1,7-13,7-15c1-4-5-2-4-12c-11-5-6-8-4-16c0-3,0-3,3-3c8,1,7,17,9,24c3,1,7,1,10,2c0,1,0,1,1,5Z"],
      ["#3c8659", "M289,231c1-2,1-3,4-3c2-12,9-4,13,2c2-1,10-6,11-6c5,0,6,3,9,5c5,3,13,0,15-5c1,0,3,1,4,1c1,2,1,5,2,7c6-1,10-5,15-5c10-1,10,7,19,8c0,1,0,3,0,4c-1,0-2,0-3,0c-1,0-3,0-4,1c-6,2-11,7-17,10c-3,1-6,2-10,3c-1,1-3,2-5,3c-8,2-39,8-46,5c-3-2-4-4-4-6c-2-7-1-11,3-17c-2-2-2-3-2-6c-1,0-3-1-4-1Z"],
      ["#c86f4f", "M160,190c4,7-3,16,2,21c5,7,16,11,22,16c2,2,4,6,6,6c4,1,6-5,11,0c1,0,3,3,3,3c0,2-3,5-3,7c0,2,0,3,0,5c-1,1-2,2-3,2c-3,2-8,2-11,4c-3,2,2,8-4,10c-1,0-1,0-2,0c-10,0-8-14-22-14c1-3,2-5,5-5c0-2,1-3,1-5c-6-2-6-4-9-8c-5-6-6-6-5-14c-10-1-8-9-17-12c0-2-2-12,0-14c5-5,18-8,24-4c1-5,9-15,15-9c2,2,2,19-13,11Z"],
      ["#882225", "M123,215c2-9,2-11-4-18c3-4,13-11,16-3c1,2-1,9-1,12c5,0,6,2,8,7c-9,3-5,9-19,10c0,9,9,7,12,14c1,2-1,6,0,7c1,1,4,2,5,3c-3,15-10,2-16,15c-13-1-14-29-14-39c-10-5-51-8-44-26c8,0,8,3,15,5c7,3,5-4,12,6c4-1,5-1,7-4c2,0,5,1,7,1c2,7,10,8,16,10Z"],
      ["#41613a", "M363,76c-2,1-27,7-28,7c-2-1-4-4-6-4c0,0-2,0-2,0c-3,2-6,5-9,6c-2,1-6,2-7,3c-1,2-2,5-3,7c-3,4-8,2-8,8c5,1,4,4,8,5c8,1,14-5,25,2c0,1-1,2-1,3c-12,1-24,3-36,1c-2,5-1,9-6,11c-2-2-4-3-4-6c-9-2-13-1-13-11c0-3-2-10,0-12c3-3,8-2,11-3c10-2,16-11,24-14c3-1,6,0,8-1c5-3,1-9,7-12c4-2,23-2,27-1c4,1,9,8,13,11Z"],
      ["#fbfaf7", "M0,280c0-2,0-3,0-5c5-1,11-1,16-2c2,0,4,1,7,1c7,0,15-3,20-9c5,2,10,2,16,2c0-1,1-1,1-2c6,0,5,1,9,2c10,3,26,0,34,4c4,1,8,6,13,4c2-1,4-4,5-6c4,1,4,2,7,3c1,0,4-1,4-2c1,0,2-2,2-2c3-2,9,1,13,2c4,0,9-1,13-1c6,1,12,3,18,5c2,0,6,0,8,1c2,1,0,4,0,5c-62,0-124,0-186,0Z"],
      ["#6c0915", "M386,86c4,3,7,2,10,4c1,1,2,4,3,5c3,3,8,5,11,9c2,2,3,6,5,7c5,3,10,0,16,4c0,1-2,6-3,6c-3,1-7,0-10,1c-9,3-8,16-2,22c6,6,14,1,21-1c2,3,2,6,1,10c0,2-2,5-3,6c-1,1-4,1-5,1c-1,0-1-2-2-2c-4-2-10-1-15-3c-17-7-4-20-19-24c-2,3-11,14-14,15c-2,0-5-1-7-2c-1-1-3-2-4-3c-1-2,0-5-2-7c-4-2-9,1-11-1c-2-2-1-5-1-8c0-3-3-3-3-6c6,0,5,2,9,3c8,3,14,3,13,14c3,0,7,1,10,1c1-1,1-2,2-3c-3-5-5-10-8-14c1-1,3-4,5-4c8-2,15,11,20-4c1-4-1-6-3-9c-3-2-9-6-9-10c-1,0-3,0-4,0c0-1,0-1-1-7Z"],
      ["#c87050", "M39,262c0,0-1-3-1-3c-1-1-12-3-6-9c2-2,7-1,10-1c0-2,0-5,0-7c-2,1-6,2-8,0c-6-6,3-9,5-12c1-2,1-4,2-6c1-2,7-10,8-11c3,1,4,2,5,5c3-1,4-2,7-2c0,0,0,0,1,2c3-1,5-1,8-3c1,2,1,3,2,5c-11,11-10,46-13,48c-4,3-12-3-16-2c-3,1-9,8-17,9c-9,1-8-3-9-10c7-3,14-3,22-3Z"],
      ["#993b38", "M83,69c-15-5-13-3-21-15c-2-4-4-3-2-8c8,0,8,1,13,6c1-1,3-2,4-3c1-3-2-13,2-21c1-2,5-9,7-10c5-5,8,3,8,7c0,3-2,7-2,10c2,7,12-2,13,6c1,9-10,8-10,26c1,0,2,1,3,1c0,5,0,6-4,9c-4-2-7-4-11-6c0-1,0-1,0-2Z"],
      ["#efab8f", "M299,176c-3,1-9,4-12,4c-3,0-6-2-9-2c2,9-8,5-5,21c-3,2-6,5-9,2c-2-1-3-21-3-24c0-4-2-5-3-8c-1-2,0-6,0-8c0-3-1-7-1-9c0-1,7-9,7-9c1,0,5,0,6,0c1,5,2,9,2,15c4-1,4-3,7-4c8-2,14,4,14,12c1,0,1,0,2,0c1,3,2,7,4,10Z"],
      ["#fbbda3", "M89,142c-1,7-4,7-10,7c0-2-1-5-1-7c-9-1-12-2-5-10c-8-9,4-18,10-23c2-2,3-5,6-6c3-1,9,4,14,4c1,1,5,21,5,22c0,2-2,5-3,8c-3,0-5,1-8,1c0,1,0,1-2,5c-2,0-4-1-6-1Z"],
      ["#f0c498", "M123,133c1,4,4,6,7,8c14-10,32,11,17,15c0,1,0,4,0,4c1,2,10,6,12,7c-1,10-8,8-15,10c-2,1-4,3-6,4c-2,1-18,3-20,3c1-10,13-11,13-22c-4,0-11-5-11-9c0-3,2-5,2-8c0-4-1-8,1-12Z"],
      ["#728455", "M381,241c0-2,0-4,0-6c-12-1-6-7-18-7c-4,0-14,7-17,4c-1-1-2-6-2-7c-6,0-3,6-18,5c-2-6-6-5-11-5c0-3,1-7,2-9c4-5,20-9,26-12c4,4,4,5,3,10c16,8,12-11,18-11c10,0,21,11,5,13c1,14,24,15,12,25Z"],
      ["#6a0614", "M373,265c0-2,0-5,1-7c3-4,19-5,24-4c0,2,2,8,4,9c2,1,41-2,47-2c1-1,1-3,2-4c1,0,3,0,4,0c0,4,0,9,0,13c-11,2-22,1-34,2c-8,1-16,3-23,4c-4,0-9-4-16-4c-6,0-15,4-19,2c0,0-1,0-1,0c3-6,3-12,11-9Z"],
      ["#6b0815", "M223,182c-2,4,2,20-8,14c-4-3-1-10-4-15c-4,0-8,0-12,0c0,4-5,14-10,7c0,0,0-5,0-6c-1-15,29-1,18-21c1-1,2-3,3-4c5,1,6,3,7,8c6-2,7-4,8-10c1,0,4,0,5,0c5,2-5,21,4,24c1-3,2-4,5-6c1,1,3,3,3,4c0,2-4,8-5,10c-1,3,0,13-1,14c-1,1-6,3-7,1c-4-5,0-15-6-20Z"],
      ["#710c07", "M34,129c4-11,11,2,11,8c4-1,9-2,12,1c4,4,4,16,6,21c2,6,9,11,10,16c1,0,1,0,2,0c-1,2-1,3-2,5c-4,0-9,0-13,0c0-11-2-7-7-15c-3-6-7-17-8-24c-3,0-5,0-8,0c0,3,0,2-3,4c-7,5-8,0-14,2c0-1,0-1,0-2c-9,0-1-16,1-20c6,0,8-1,13,4Z"],
      ["#7a151b", "M286,231c-6,5-7,12-8,19c-2,0-3,0-5,0c0,0-1,3-1,3c-1,1-12,3-14,2c-2-1-3-11-3-13c-17-2-1-24,9-24c1,2,1,3,2,5c2,0,4,0,6,0c1-3,1-7,5-7c12-2,5,9,9,15Z"],
      ["#56120f", "M158,265c1,0,3,0,4,0c0-3-1-6-1-9c-2-18,16,7,20,7c7-1,2-6,5-10c3-3,10-2,14-5c4,2,1,5,3,8c1,1,3,1,4,2c1,1,1,3,2,3c5,3,10-2,9,8c-5,1-9,1-14,2c-5,1-10,3-15,4c-9,1-27-1-31-10Z"],
      ["#facca1", "M140,266c0,1,0,1,0,2c-5,0-7,1-9,5c-3-1-4-2-6-3c-1,0-3,0-5,0c-2-1-3-4-5-5c-1-1-4-1-5-2c-3-3-3-4-8-6c0-11-2-19-5-30c-2,0-8,1-10,0c-2-1-2-2-2-4c2-10,20-4,26-1c0,8-1,16,2,24c1,4,7,11,7,15c1,0,3,1,4,1c4-10,12-9,21-4c-1,3-2,5-3,8c-1,0-1,0-2,0Z"],
      ["#640a02", "M210,108c-11-5-21-6-32-2c-3,1-4,4-7,4c-8,1-11-7-11-13c6-3,13-2,19-4c3-2,4-6,8-6c0,0,1,0,1,0c0,1,0,1,0,2c1,0,2,0,3,0c-1-13,5-5,11-11c6,2,3,5,6,8c3,3,5,0,6,7c-2,1-3,1-5,2c0,5,3,9,1,13Z"],
      ["#8f4b3a", "M188,87c-3,0-11,0-12-5c0,0,2-4,2-6c0-4-1-7-3-12c-1-3,6-11,9-8c8,8,13-9,16-10c1,0,5,0,6,0c6,3,1,31-8,35c-2,1-4,2-6,2c0,2,0,4,0,6c-2,1-2,1-4,0c0-1,0-1,0-2Z"],
      ["#fcb9b6", "M321,213c-5,6-23,3-29,0c-5-1-9-4-13-7c-4-4-9-9-8-15c0-4,3-7,6-8c4-1,6,2,10,2c7,1,19-2,26,2c2,1,3,5,1,7c0,1-4,1-5,1c-7,1-14-2-21,0c4,11,15,7,21,10c6,3,2,6,12,8Z"],
      ["#630b02", "M264,270c-5,1-9,1-14-1c0-2,1-3,1-5c1,0,1,0,6-1c0-2-1-5-1-7c-3-1-5-1-8-2c-1-3-1-5-2-8c-2,0-4-1-6-1c0-2-2-8-3-9c-1-1-5-1-6-2c0,0,0-1,0-1c-1-2-1-5-2-7c-2-2-3-1-3-4c0-1,0-2,0-2c2-4,4-2,6-10c3-1,6-2,8,0c7,5-1,9-3,11c-1,1-1,3-1,4c3,2,5,2,9,2c3-7,8-13,11-20c2,0,5,1,7,1c1,2,1,5,1,7c-1,4-9,10-12,10c0,1-1,3-1,4c-1,0-1,0-2,0c-1,19,7,5,9,25c1,0,2,1,3,1c0,6,1,10,3,15Z"],
      ["#f8ca9e", "M94,185c-2-1-10-2-11-3c-1,0,0-2-1-3c-2-2-6-2-9-4c-1-2-2-3-3-5c-1-2-4-3-5-5c-5-7-7-17-7-26c6-3,4-12,13-12c1,2,2,4,3,6c-3,2-4,3-4,7c1,0,7,1,8,2c8,9-22,19,11,29c-2,9,2,7,5,14Z"],
      ["#aa653b", "M17,265c8-3,29-3,29-3c3-1,5-5,6-7c1-4-1-8,0-13c1-5,5-7,6-12c0-3,2-9,7-5c1,1,1,5,1,6c-1,6-3,13-4,19c-1,5,0,10-1,14c0,1-1,3-2,4c-4,3-12-3-16-2c-4,1-9,11-21,9c-1,0-3,0-4-1c-1-1-1-7-1-9Z"],
      ["#650a02", "M292,159c-5-2-10-4-15-4c0,1-1,2-1,3c-1,0-3,0-4,0c-1-6-4-11-1-16c5,1,22-1,27-2c1,0,2-2,4-2c3,0,5,1,8,0c3-1,6-5,9-4c3,1,3,4,4,6c-9,8-17,14-29,14c0,1,0,1-2,5Z"],
      ["#fbcca0", "M118,163c-2,16-24,16-23-7c-3-2-7-3-10-4c-1,1-2,2-3,3c2,5,2,8,1,13c-17-2-9-18-5-20c3-1,7,0,10-1c0-2,1-3,1-5c2,0,6,0,7,1c1,0,7,10,7,11c1,0,1,0,6,1c1,6,3,7,9,8Z"],
      ["#6e2016", "M94,58c2,1,5,2,7,3c3,0,4-1,7,0c4,2,13,7,15,11c4,10-8,16-16,15c-3,0-4-2-7-3c-1,0-5-1-6-3c-1-3,2-5,3-7c0-1,0-5,0-6c-3-2-3-6-3-10Z"],
      ["#fbf9f2", "M418,147c-8-8-11-11-4-22c12-19,38,15,16,22c-4,1-8,1-12,0Z"],
      ["#630b02", "M62,112c-2,0-6,2-7,1c-4-2-11-18-8-22c0-1,3-1,4-1c10-1,9,13,15,16c3,1,6-1,9,2c0,0,3,4,3,4c0,2-3,6-3,8c-12,24-26,5-19,2c1-1,5-1,7-1c0-3-1-6-1-9Z"],
      ["#59100c", "M364,164c-1,0-2,0-3,0c-2,4-5,5-7,9c-4,9-2,23-17,14c0-1,0-4,1-5c1-1,4-2,5-3c1-1,6-11,6-13c2-6-5-3-4-14c-11-5-6-8-4-16c0-3,0-3,3-3c8,1,7,17,9,24c3,1,7,1,10,2c0,2,1,3,1,5Z"],
      ["#b97146", "M37,141c3,0,5,0,8,0c4,11,1,16-10,20c1,6,3,11,0,17c-2,0-8-1-9-3c-2-2-2-8-2-11c-2-6-11-14,0-19c5,4,8,0,13-2c0-1,0-1,0-2Z"],
      ["#ed978f", "M351,194c-5-6-2-8,1-14c1-2,0-5,1-8c4-7,20-14,28-12c-2,13-8,23-20,29c-4,2-7,2-10,5Z"],
      ["#79491a", "M160,190c3,7-2,14,1,22c-1,0-3,0-4,0c0-2-1-4-1-6c-4-1-12-2-16-4c-13-6,7-22,18-14c1-5,9-15,15-9c2,2,2,19-13,11Z"],
      ["#4b5233", "M386,86c4,3,7,2,10,4c1,1,2,4,3,5c3,3,8,5,11,9c2,2,3,6,5,7c5,3,10,0,16,4c-5,12-11,1-17,11c-7-5-19,5-19-6c4-1,5-1,6-5c7-13-10-13-10-22c-1,0-3,0-4,0c0-2-1-5-1-7Z"],
      ["#c97151", "M46,150c6,5,5,12,9,17c2,2,4,3,5,5c1,2,0,6,0,8c15-3,23,3,16,18c-3,0-5,0-8,0c-3-6-5-7-9-11c-2-2-7-12-8-14c-2,0-8,0-9-3c-2-4,2-16,4-20Z"],
      ["#791219", "M199,181c0,4-5,14-10,7c0,0,0-5,0-6c-1-15,29,0,18-21c1-1,2-3,3-4c12,3,4,8,5,14c0,2,6,7,8,8c-1,4,0,14-2,17c-1,1-1,1-3,1c-8-2-4-7-5-12c0-1-2-3-2-4c-4,0-8,0-12,0Z"],
      ["#f9ca9f", "M123,133c1,4,4,6,7,8c10-7,25,1,23,11c-1,4-6,3-8,8c-1,0-2-1-3-1c0-1,0-1,0-2c-4-1-21,1-22-4c0-1,2-6,2-8c0-4-1-8,1-12Z"],
      ["#aa653b", "M55,193c-4-1-7-2-11-4c0-4,4-12,7-14c2,2,3,2,3,5c6,2,2,4,5,7c2,2,5,1,7,4c0,0,0,0,0,0c2,3-1,7,0,10c1,3,5,7,5,10c0,5-7,14-13,1c-6-13-6-6-3-19Z"],
      ["#eea88f", "M336,186c-2,6-2,10-9,11c-1-6-4-5-9-7c-4-1-8-3-12-3c-8-1-26,3-29-7c1-1,2-2,3-3c9,6,25-9,33,5c2,0,13-3,14-2c3,1,5,4,9,6Z"],
      ["#435234", "M296,113c-1,5-1,10-6,12c-2-2-4-3-4-6c-3-1-9-2-12-4c-1-1-3-18-1-19c3-3,10-2,13-3c7-2,11-8,17-10c0,1,1,2,1,3c-4,3-14,13-17,13c-2,9,0,12,9,14Z"],
      ["#6d2218", "M34,129c4-13,16,8,9,12c-1,0-5,0-6,0c0,3,0,2-3,4c-7,5-8,0-14,2c0-1,0-1,0-2c-9,0-1-16,1-20c6,0,8-1,13,4Z"],
      ["#fbcba0", "M74,90c4,4,7,7,3,13C67,120,47,85,56,76c6,2,20,6,20,14c-1,0-1,0-2,0Z"],
      ["#8f4d3b", "M84,57c0-1-1-6-1-7c1-3,8-3,10-2c1,1,3,4,4,5c-2,5-2,9-2,14c1,0,2,1,3,1c0,5,0,6-4,9c-4-2-7-4-11-6c0-1,0-1,0-2c-5-2-10-3-14-6c1-3,2-6,4-9c4,0,7,1,11,3Z"],
      ["#fabba1", "M176,129c2-14,22-13,25-16c1-1,0-4,3-4c2,0,7,5,8,7c-4,7-9,11-16,15c-3,2-18,4-18-2c-1,0-1,0-2,0Z"],
      ["#7c060a", "M178,129c0,1,0,1,0,2c9,2,34-8,24,9c-7,11-8,3-16,3c-1,5-3,13-10,8c-1-1-8-22,2-22Z"],
      ["#c97151", "M211,115c-1-1-5-5-6-5c-3,0-6,4-9,5c-3,2-7,2-10,2c-2-3-2-6-2-10c0-13,26,2,32,2c19,0,0,17-2,17c-8,0-5-7-3-11Z"],
      ["#700d07", "M261,148c1,1,2,1,3,3c1,2,9,44,9,47c-1,4-9,7-11,2c-1-2,1-6,1-8c0-2-1-3-2-5c-1-4,1-9,0-13c-1-2-2-3-3-5c-1-5,0-13-1-18c1-1,3-2,4-3Z"],
      ["#316f3a", "M312,229c-2,4-4,4-9,4c0,9-4,20,3,27c-2,0-8,2-10,1c-9-4-5-18-1-23c-2-2-2-3-2-6c-1,0-3-1-4-1c1-2,1-3,4-3c2-12,9-4,13,2c2,0,4-1,6-1Z"],
      ["#facb9f", "M103,107c2,4,6,22-4,19c-3-1-5-4-8-5c-3,0-7,0-10,1c-2-2-3-6-2-9c1-2,8-10,10-10c5,0,8,4,14,4Z"],
      ["#a23e1f", "M142,213c-10,3-5,9-20,10c0-11,5-17-3-26c3-4,13-11,16-3c1,2-1,9-1,12c5,0,6,2,8,7Z"],
      ["#a51620", "M381,241c0-2,0-4,0-6c-10-1-5-2-10-6c-2-1-8-2-10-2c1-6,0-7-5-10c1-3,2-2,3-4c1-2,0-7,2-9c4-5,30,9,8,12c1,14,24,15,12,25Z"],
      ["#791219", "M363,76c-1,0-2,1-3,1c-3-3-22-2-26-2c-6,1-11,4-18,4c2-3,2-8,4-11c3-3,27-5,31-3c5,3,7,8,12,11Z"],
      ["#316e3a", "M348,251c2-4,3-5,7-6c0-2-2-11-1-13c2-4,13-6,17-4c4,2,0,5,10,7c0,1,0,3,0,4c-13,1-20,13-33,12Z"],
      ["#640b03", "M83,69c0,1,0,1,0,2c15,5,8,7,13,11c2,2,9,2,10,5c4,13-19,8-25-2c-2-4-1-11-3-16c2-2,3-1,5,0Z"],
      ["#c97151", "M118,85c8-19,29,0,19,7c0,4,1,7,1,11c-3,2-12-1-14-4c-3-6,4-11-6-14Z"],
      ["#7a0709", "M24,167c5,15,8,23,19,36c-5,9-14-4-16-8c-1-1-4-3-6-5c-2-3-7-17-4-21c1-2,5-2,7-2Z"],
      ["#7c060a", "M376,174c1,0,4,0,5,1c1,1,2,8,1,9c-1,2-5,3-6,4c-2,1-2,5-4,6c-4,4-11,9-17,7c-5-1-4-7-2-10c2-2,7-3,10-4c5-3,9-8,13-13Z"],
      ["#6b271a", "M394,129c-4,7-4,8-10,13c-5,4-4,5-10,2c-1,0-4-2-5-3c-1-2,0-5-2-7c-4-2-9,1-11-1c-2-2-1-5-1-8c0-3-3-3-3-6c6,0,5,2,9,3c8,3,14,3,13,14c3,0,7,1,10,1c2-3,2-3,2-6c3-1,5-1,8-2Z"],
      ["#551712", "M398,125c6-1,10-4,15,1c-1,4-2,7-3,11c-2,0-5,1-7,1c-2-5-5-6-10-8c-7,7-12-5-15-10c6-8,16-3,20,5Z"],
      ["#a23d1f", "M96,219c-7-1-10-3-16-6c-2-1-6-1-8-2c-4-2-7-10-6-14c8,0,8,3,15,5c2,1,5-1,7,0c6,3,8,11,8,17Z"],
      ["#c87150", "M56,193c-1,3-4,7-2,10c1,3,8,10,6,13c-1,1-5,2-6,2c-2-1-19-23-18-25c2-8,16-2,20,0Z"],
      ["#710f08", "M315,225c0-3,1-7,2-9c4-5,20-9,26-12c11,10-2,12-9,15c-9,4-7,9-19,6Z"],
      ["#445233", "M390,272c-6,0-25,3-28,2c3-6,3-12,11-9c0-9,10-14,14-10c1,1,2,5,3,7c-1,1-2,3-3,4c1,2,2,4,3,6Z"],
      ["#fbfaf6", "M292,255c-20,6-15-14-8-24c5,1,13,1,12,8c0,2-3,4-4,6c-1,2,0,7,0,10Z"],
      ["#fcd0d4", "M242,218c-2-8,0-7,4-13c2-3,2-5,4-8c14,2,1,18-2,24c0,1-1,6-3,7c-2,1-7,0-9-1c-2-2-1-4,0-5c1-3,3-3,6-4Z"],
      ["#650c04", "M158,265c1,0,3,0,4,0c-3-29,8-9,19-1c-1,3-3,7-4,10c-6-1-17-2-19-9Z"],
      ["#fbcca1", "M66,265c-2,0-3,0-5,0c-2-6-1-13,0-19c1-5,4-11,10-7c1,1,2,4,3,5c2,1,6,2,8,2c0,1,0,2,0,3c-9,3-14,6-16,16Z"],
      ["#6c2518", "M205,270c0-2,0-4,0-6c-7-2-13-3-20-4c-1-11,8-8,15-12c4,2,1,5,3,8c1,1,3,1,4,2c1,0,1,2,2,3c5,4,10-3,9,8c-4,1-9,1-13,1Z"],
      ["#c97151", "M140,266c1,0,1,0,2,0c1-5,2-7,7-7c4-22,22,3,10,7c0,1,1,2,1,3c-7,2-17,5-20-3Z"],
      ["#8e250e", "M123,221c-6-1-6,0-11,1c-1,0-4-1-5-1c-5-1-12,0-13-7c0-3,1-6,4-8c3-3,6-2,9-1c3,12,16,3,16,16Z"],
      ["#fbc9a0", "M94,185c-2-1-10-2-11-3c-1,0,0-2-1-3c-1-1-6-2-8-3c-2-2-3-4-4-6c-2-3-11-9-3-14c2-1,4-1,6,0c1,12,6,12,16,15c-2,9,2,7,5,14Z"],
      ["#8f260f", "M113,140c3,2,6,3,8,6c-2,6-11,13-18,8c-1-1-2-4-3-5c-2-3-9-8-3-12c1,0,7,0,8,0c1,3,2,5,3,8c1,0,2,0,3,0c1-2,1-3,2-5Z"],
      ["#7c060a", "M49,213c2,1,5,3,6,5c0,1-13,32-21,24c-3-3-2-7,1-8c5-4,4-6,6-10c1-2,7-10,8-11Z"],
      ["#8b2318", "M317,119c-1-1-2-3-3-4c4-4,13-3,18-3c0-1,1-1,1-2c4,2,7,5,12,7c0,4-1,9-5,11c-12,8-10-10-16-12c-3-1-5,1-7,3Z"],
      ["#5b1610", "M103,156c0,1,0,1,0,2c5,1,10,3,15,5c-2,16-24,16-23-7c3,0,5,0,8,0Z"],
      ["#781117", "M214,93c-6,2-23,5-23-4c0-2-1-5,0-6c2-4,8-2,11-5c6,2,3,5,6,8c3,3,5,0,6,7Z"],
      ["#f5b499", "M140,266c0,1,0,1,0,2c-5,0-7,1-9,5c-14-2-9-27,14-15c-1,3-2,5-3,8c-1,0-1,0-2,0Z"],
      ["#ad7346", "M134,192c1,0,2,1,3,1c0,2,1,7,2,8c3,3,15,1,17,6c3,7-7,15-12,9c-4-5-4-8-10-10c-1-5-1-9,0-14Z"],
      ["#6f251a", "M122,245c1,0,6,0,7,1c4,3-2,15-5,16c-5,2-20-22-8-24c4-1,6,4,6,7Z"],
      ["#7c060a", "M155,83c2,1,5,2,5,5c0,4-4,7-8,6c-1,0-3-3-4-4c-5-3-9,1-12-7c0-1,0-3,0-4c3-5,19-2,19,4Z"],
      ["#f69c6e", "M60,187c0-1,1-6,2-7c5-2,16,0,17,7c0,3-2,8-3,11c-3,0-5,0-8,0c-2-5-3-8-8-11Z"],
      ["#6d0915", "M44,263c-2,6-21,18-26,11c-1-1-1-7-1-9c7-3,20-5,27-2Z"],
      ["#7b3e29", "M319,195c-1,4-3,6-6,8c-18,10-36-14-17-9c8,2,17-3,23,1Z"],
      ["#771118", "M303,83c0,1,1,2,1,3c-4,3-14,13-17,13c-1,6-8,9-13,9c-8-17,6-12,15-16c5-3,9-7,14-9Z"],
      ["#7c060a", "M168,85c0-6-1-12-5-17c9-21,29,16,5,17Z"],
      ["#56120f", "M389,262c-2-3-2-4-2-7c2-1,9-3,11-1c0,0,1,5,2,6c0,1,1,2,2,3c1,1-1,11-2,12c-5,5-13-6-14-10c1-1,2-2,3-3Z"],
      ["#f2996b", "M123,215c-32-6-11-27,0-14c3,4,2,10,0,14Z"],
      ["#c97151", "M26,150c1,8,12,12,11,22c0,3,0,5-4,6c-10,1-13-22-7-28Z"],
      ["#fcced2", "M230,178c0-4-1-20,0-23c5-9,20,5,4,24c-1,0-3-1-4-1Z"],
      ["#fbc5c7", "M236,200c-2-8,0-12,4-19c6-13,15,0,5,13c-3,4-3,6-9,6Z"],
      ["#7b060a", "M264,270c-5,1-9,1-14-1c0-2,1-3,1-5c2,0,4-1,6-1c0-2-1-5-1-7c-2,0-6-1-8-2c-7-6,7-28,10,0c1,0,2,1,3,1c0,6,1,10,3,15Z"],
      ["#be5f44", "M162,238c-3-1-3-1-4-5c4-1,4-3,5-7c9,2,22,8,21,19c0,1-1,4-2,4c-1,0-5-1-7-1c-3-9,9-9-12-14c0,1-1,3-1,4Z"],
      ["#fcced2", "M259,220c9,3,6,7,2,13c-2,4-2,10-9,9c-2-1-2-1-3-4c-1-1-2-5-1-7c1-2,3-2,3-4c1-3,5-5,8-7Z"],
      ["#bf624f", "M289,150c-2,0-4,1-6,1c0,1-1,2-1,3c-2,0-3,1-5,1c0,1-1,2-1,3c-1,0-3,0-4,0c-1-6-4-11-1-16c2,0,5,1,8,1c8-1,10-5,10,7Z"],
      ["#77531e", "M129,144c7-17,31,5,22,11c-2,1-4,1-6,0c0-2-1-5-1-7c-5-1-10-2-15-4Z"],
      ["#7b141a", "M249,231c-1-1-3-1-4-2c2-9,7-14,11-22c2,0,5,1,7,1c1,2,1,5,1,7c-1,4-9,10-12,10c0,1-1,3-1,4c-1,0-1,0-2,0c0,1,0,1,0,2Z"],
      ["#f49a6c", "M79,199c3-3,11-9,16-6c0,0,0,3,1,4c1,1,3,1,4,2c1,1,1,3,1,5c-5,12-9,1-13-1c-2-1-5,0-7,0c-1-1-1-3-2-4Z"],
      ["#be6145", "M173,157c-3,0-6,2-8,2c-5-1-4-17-1-20c4,2,5,3,9,0c8,11-2,11,0,18Z"],
      ["#ee9890", "M280,177c8,6,15-5,23,0c13,9-22,16-26,3c1-1,2-2,3-3Z"],
      ["#efab8f", "M79,149c0-2-1-5-1-7c-4,0-15-2-7-8c4-2,16,2,19,5c4,6-6,10-11,10Z"],
      ["#973635", "M161,67c11,4,9,24-1,21c-1,0-5-6-6-7c2-5,3-10,7-14Z"],
      ["#a55e38", "M77,91c4,1,15,6,13,11c0,2-4,5-5,6c-3,3-6,7-9,3c-1-1-2-3-2-3c0-6,5-5,3-17Z"],
      ["#7c060a", "M363,76c-1,0-2,1-3,1c-4-4-18,0-24-3c0-2,0-5,0-7c17-7,15,2,27,9Z"],
      ["#6c2518", "M348,169c1,0,5,2,5,3c2,5-3,19-10,18c-2,0-4-2-6-3c0-1,0-4,1-5c1-1,4-2,5-3c2-4,2-7,5-10Z"],
      ["#fcccd0", "M217,165c-1-2-2-4-3-5c-2-3-11-9-3-12c14-5,20,17,6,17Z"],
      ["#692c1f", "M381,241c0-2,0-4,0-6c-9,0-5-2-10-6c-1-1-8-2-10-2c1-9,1-9,2-12c1,0,4,0,5,1c2,2,5,11,14,16c2,1,3,1,3,3c0,3-2,4-4,6Z"],
      ["#7b060b", "M112,87c-3-6-5-10,0-16c10-12,19,12,0,16Z"],
      ["#fbdcb9", "M293,193c0-1,0-4,0-5c2-3,24-6,21,5c0,3-10,3-12,3c-3-1-6-2-9-3Z"],
      ["#7c060a", "M342,133c6,0,8,4,8,9c2,15-11,10-13,3c-1-2,2-5,3-7c1-2,0-3,2-5Z"],
      ["#fccfd4", "M195,176c-5-28,26-12,13-3c-3,2-10,2-13,3Z"],
      ["#41633b", "M305,107c9,3,17-4,28,3c0,1-1,2-1,3c-7,1-34,8-27-6Z"],
      ["#700d07", "M262,181c2,0,5,0,7,0c2,6,3,12,4,18c-12,8-10,1-10-8c-1-4-2-5-1-10Z"],
      ["#7c060a", "M252,158c-1,14-24-6-15-13c2-1,3-1,4-1c3,2,8,11,11,14Z"],
      ["#7c060a", "M52,108c-19-32,15-15,9-6c-1,2-7,4-9,6Z"],
      ["#88492f", "M338,176c-8-1-13-3-21-3c-1-2-2-6,1-8c5-3,24-1,20,11Z"],
      ["#7c060a", "M214,126c-1-1-6-2-6-4c0-3,4-11,6-12c4-2,13,0,10,6c-2,4-7,7-10,10Z"],
      ["#903330", "M69,63c-6-3-4-5-7-10c-1-1-3-2-3-3c0-1,1-3,1-4c8,0,8,1,13,6c2-1,4-3,6-4c1,1,2,1,3,2c-2,5-4,5-9,5c-1,3-3,5-4,8Z"],
      ["#7c060a", "M159,190c-3-14,20-17,14-3c-1,2-3,5-5,6c-2,1-7-2-9-3Z"],
      ["#a44846", "M266,223c2,0,4,0,6,0c1-4,1-8,7-7c6,1,8,8,3,11c-1,1-5,0-6,0c-10,0-10,2-16-8c1-1,2-1,3-2c3,4,3,4,3,6Z"],
      ["#7c060a", "M343,204c14,14-15,20-15,7c5-2,10-5,15-7Z"],
      ["#854631", "M339,164c-2-1-4-2-6-3c-5-2-12,0-17-2c5-12,16-7,24-2c0,2-1,5-1,7Z"],
      ["#791219", "M226,220c6-3,4-12,11-11c4,1,7,5,5,9c-1,1-4,2-5,3c-1,1-3,5-5,5c-1,0-4,0-5-1c0,0-1-5-1-5Z"],
      ["#95533c", "M81,130c0-3,0-5,0-8c9-3,12-3,18,5c-2,4-3,6-8,6c0-1,0-1,0-2c-7-2-7-2-10-1Z"],
      ["#475032", "M371,126c1-1,5-5,6-5c4-1,9,10,10,13c-1,1-3,4-4,4c-1,0-9-1-9-2c-1-1-2-8-3-10Z"],
      ["#f1c498", "M78,112c1,0,1,1,2,1c0,7,3,13,0,21c-1,0-5,0-6,0c-9-4,0-18,4-22Z"],
      ["#f1a583", "M56,90c-3-4-4-10,0-14c6,2,20,6,20,14c-5,0-7,0-10-5c-4,1-7,2-10,5Z"],
      ["#b97447", "M124,88c9,4,15,4,14,15c-3,2-12-1-14-4c-1-2-1-10,0-11Z"],
      ["#ad4629", "M120,152c-1,0-1-1-2-1c1-2,1-3,2-5c-2-2-4-3-6-5c-2,2-3,3-5,5c-4-3-4-5-4-10c6-1,6-1,8,0c3-2,2-2,6-1c7,4,4,11,1,17Z"],
      ["#fdd2d7", "M199,181c5-1,12-3,14,3c4,9-14,10-15,4c0-2,1-5,1-7Z"],
      ["#e68f8a", "M266,165c-1-4-6-20-2-22c1,0,5,0,6,0c1,5,6,22-4,22Z"],
      ["#eea38f", "M334,143c5,0,5,4,9,7c0,1,2,2,2,2c1,1,0,5,1,7c3,4,5,2,4,8c-4,0-6-3-11-4c0-2,0-4,0-6c-1-1-3-1-4-2c1-4,2-8-1-12Z"],
      ["#efc397", "M83,168c-13-1-12-11-5-20c5,3,6,15,5,20Z"],
      ["#6c2518", "M195,57c0,7,2,18-8,18c-4-9-4-18,8-18Z"],
      ["#882225", "M116,66c-2,4-4,7-6,10c-5-2-6-8-10-11c4-9,10-3,16,1Z"],
      ["#ac643c", "M140,266c1,0,1,0,2,0c1-5,3-8,8-6c0,1,0,2,0,3c5,1,8,1,10,6c-7,2-17,5-20-3Z"],
      ["#690613", "M414,119c0-1,0-6,1-7c5-6,34,11,1,9c0-1,0-1,0-2c-1,0-1,0-2,0Z"],
      ["#d17478", "M256,246c3-4,6-3,11-2c11,4-2,14-9,11c-2-1-2-7-2-9Z"],
      ["#6b3d28", "M333,110c4,2,7,5,12,7c0,6-2,14-10,11c0-4-3-16-2-18Z"],
      ["#9b3b39", "M178,72c-2-4-4-7-2-12c8-14,20,12,2,12Z"],
      ["#fbcca7", "M140,266c0,1,0,1,0,2c-5,0-7,1-9,5c-1,0-3-1-4-1c0-4,1-3,3-6c1-1,0-5,1-6c4-6,13-1,11,6c-1,0-1,0-2,0Z"],
      ["#efab8f", "M142,159c5,1,10,2,10,7c-8,3-20-1-20-10c3-2,7-1,10,1c0,1,0,1,0,2Z"],
      ["#914f3b", "M295,171c-4,1-9,3-14,2c-10-1-2-15,14-7c0,2,0,3,0,5Z"],
      ["#902810", "M75,175c-1,2-1,3-2,5c-4,0-9,0-13,0c-1-9,2-7,7-12c4,2,6,3,6,7c1,0,1,0,2,0Z"],
      ["#6c2518", "M206,94c-3,0-9,1-13,0c-4-1-5-14,5-13c0,2,0,3,0,5c3,1,5,3,8,4c0,1,0,3,0,4Z"],
      ["#710c07", "M362,189c11,16-18,15-10,3c3-3,6-3,10-3Z"],
      ["#9b3b39", "M92,47c2-2,2-7,4-9c0,0,3-1,3-1c11,0,5,14-3,15c-1-2-3-3-4-5Z"],
      ["#8a3f33", "M312,229c-4,8-8,4-14,2c-2-1-6,1-8,1c0-1,0-2,0-3c1,0,2-1,3-1c2-12,9-4,13,2c2,0,4-1,6-1Z"],
      ["#a51620", "M271,133c1-20,21-1,10,4c-4,1-8-1-10-4Z"],
      ["#435c37", "M366,227c7,1,6,6,15,8c0,1,0,3,0,4c-8,0-13,6-17,6c3-9,5-7,2-18Z"],
      ["#7b060b", "M189,188c0-3-1-8,0-10c1-2,2-2,4-2c11-2,8,19-4,12Z"],
      ["#efab8f", "M315,159c9,0,16-2,23,5c0,1-1,2-1,3c-3,0-18-1-20-2c-2-1-2-4-2-6Z"],
      ["#7c060a", "M72,79C62,89,46,65,60,68c3,1,9,8,12,11Z"],
      ["#b97447", "M62,218c5-1,5-1,7-3c4,2,3,5,1,9c-3,2-10,3-13,1c-6-3-1-9,4-9c0,1,1,1,1,2Z"],
      ["#6c2518", "M149,96c5-3,11-6,12,3c0,1,0,4,0,5c-1,2-7,1-8,1c-5-2-4-5-4-9Z"],
      ["#8c2414", "M129,255c1-6-2-10,0-15c2,0,3,0,5,0c0,4,3,5,6,7c-1,3-2,5-3,8c-3,0-5,0-8,0Z"],
      ["#51432b", "M352,119c6,0,8,3,13,5c0,2,1,6,0,7c-1,2-7,4-9,2c-2-2,0-7-1-9c-1-3-3-2-3-5Z"],
      ["#32140e", "M400,126c3-2,6-4,10-3c11,5-11,21-10,3Z"],
      ["#700d07", "M155,81c0,1,0,1,0,2c4,1,6,4,4,8c-5,12-20-10-4-10Z"],
      ["#6f0f08", "M168,85c0-4,0-7,0-11c8-2,8-2,11-2c1,9-2,13-11,13Z"],
      ["#fbdcb9", "M70,145c-1,0-1,0-2,0c-1,2-1,4-2,6c-19-2,0-24,4-6Z"],
      ["#7c060a", "M190,235c3-2,6-5,10-3c10,5-5,18-10,3Z"],
      ["#ab653b", "M158,188c4,4,4,10,2,15c-3,0-7-1-10-1c0-1,0-1-1-5c4-3,7-4,9-9Z"],
      ["#4b1010", "M264,270c-5,1-9,1-14-1c0-2,1-3,1-5c2,0,4-1,6-1c0-3,0-5,0-8c1,0,3,0,4,0c0,6,1,10,3,15Z"],
      ["#fbdcb9", "M129,142c-3-2-6-4-5-8c3-10,22,1,5,8Z"],
      ["#fbc7a0", "M58,141c0-1,0-1,0-2c6-3,4-12,13-12c1,2,2,4,3,6c-2,2-4,4-6,7c-4-1-6-1-10,1Z"],
      ["#c87a4f", "M76,94c-1-1-1-3-2-4c1,0,1,0,2,0c-4-6-4-6-7-9c4-4,18,3,16,12c-3-1-5-1-8-2c0,1-1,2-1,3Z"],
      ["#700d07", "M52,110c1-3,3-6,6-7c3-1,8,0,8,4c0,6-11,8-14,3Z"],
      ["#6e0a15", "M205,270c0-1-1-6,0-7c1-3,14-5,13,6c-4,1-9,1-13,1Z"],
      ["#f7b79c", "M72,220c-9-13,9-11,13-3c-3,3-9,2-13,3Z"],
      ["#731117", "M393,129c0,7-11,19-17,16c0-5,4-8,9-9c0-2,1-3,1-5c2-1,5-1,7-2Z"],
      ["#efab8f", "M351,194c-5-5-2-9,1-14c6,1,7,3,7,9c-3,1-6,3-8,5Z"],
      ["#7c060a", "M219,139c1,3,1,5-1,8c-10,9-17-12,1-8Z"],
      ["#7c231f", "M281,118c3-5,10-6,15-5c-1,5-1,10-6,12c-2-2-4-3-4-6c-2,0-3-1-5-1Z"],
      ["#425936", "M335,110c3-1,5-1,8-1c1,6,3,7,9,9c0,5-4,7-9,5c0-2,1-4,1-6c-4-1-6-3-9-7Z"],
      ["#fbcca0", "M73,235c-14-12,11-17,7-6c-2,3-4,5-7,6Z"],
      ["#fbbda3", "M349,169c-3,4-3,6-8,4c-9-2-3-19,8-4Z"],
      ["#7c060a", "M68,128c-2,3-3,4-7,4c-11-3-7-18,7-4Zm0-2c2,1,2,1,2,1Z"],
      ["#7f181d", "M208,262c-4,1-6,1-10,0c0-4,0-7-2-11c1-1,3-2,4-3c4,2,1,5,3,8c3,3,4,1,5,6Z"],
      ["#fbdcb9", "M74,165c-4,2-5,2-9,1c-2-7-1-13,8-10c0,3,1,6,1,9Z"],
      ["#eb948d", "M248,223c-4,9-13,5-13,2c0-11,9-7,13-2Z"],
      ["#7c060a", "M182,162c0,3,1,8-2,9c-12,6-7-18,2-9Z"],
      ["#fbdcb9", "M89,120c-1,0-7,3-8,2c-4-3-2-10,1-12c7,3,7,2,7,10Z"],
      ["#791219", "M370,222c2,2,15,11,15,13c1,2-2,5-4,6c0-2,0-4,0-6c-9,0-10-5-11-13Z"],
      ["#aa653b", "M43,157c1,3,2,7,1,9c-5,11-19-9-1-9Z"],
      ["#700d07", "M71,107c4,0,5,2,7,6c-1,1-2,2-3,3c-2-3-3-6-4-9Zm2,10c2,5-3,9-7,10c-1-1-3-3-4-4c4-5,7-2,11-6Z"],
      ["#f7b89c", "M281,190c4-1,4-1,5-4c4,0,5-1,8,2c-3,8-5,8-13,6c0-1,0-3,0-4Z"],
      ["#872426", "M20,147c0-1,0-1,0-2c-4,0-8-12,3-12c1,4,1,8,1,12c-1,0-1,0-4,2Z"],
      ["#710d0a", "M86,48c-1-4-2-6,1-10c6-7,15,10-1,10Z"],
      ["#41633b", "M364,78c8,1,15,3,22,7c0,1,0,3,0,4c-3-1-6-3-8-4c-6-2-11,2-14-7Z"],
      ["#a23e1f", "M137,255c1-3,2-5,4-8c1,0,3,1,4,1c0,2,1,4,1,6c1,0,2,1,3,1c0,1,0,3,0,4c-5,2-7-2-12-4Z"],
      ["#ca7c51", "M212,115c-3-3-8-8-11-2c-1,0-1,0-2,0c0-2-1-5-1-7c1-5,14,1,15,4c0,0-1,4-1,5Z"],
      ["#83130b", "M162,262c0-3-2-8-1-10c1-4,15,0,7,7c-2,3-3,3-6,3Z"],
      ["#8e250e", "M331,131c0,7,0,7-1,10c-6,0-8-1-10-7c4-2,7-3,11-3Z"],
      ["#9b3b39", "M128,246c-16-1-8-17-1-8c4,3,3,4,1,8Z"],
      ["#7c060a", "M270,191c1,3,2,5,3,8c-1,1-5,4-6,4c-7,0-8-9,3-12Z"],
      ["#f1a583", "M202,126c4-5,4-9-1-13c3-8,8-1,11,3c-3,5-4,9-10,10Z"],
      ["#882225", "M210,180c-5,3-13,2-13-5c4-2,7-2,11-2c1,2,1,5,2,7Z"],
      ["#7c060a", "M41,249c3,10-12,12-10,3c1-4,7-3,10-3Z"],
      ["#41633b", "M294,230c7,1,9,2,9,9c-7,2-11-2-9-9Z"],
      ["#f5af9a", "M166,178c0-6-3-17,2-22c1,1,3,1,4,2c-1,5-2,18-6,20Z"],
      ["#f7b79c", "M97,147c4,2,6,3,6,7c1,0,1,0,6,1c0,2,0,3,0,5c-2-1-4-1-6-2c0-1,0-1,0-2c-9,2-7-1-6-9Z"],
      ["#95443a", "M369,216c-2,0-3,0-5,0c-1,2-1,3-2,5c-4-2-5-2-5-7c3-1,3-3,4-5c4,1,6,3,8,7Z"],
      ["#c97251", "M67,212c0-1,0-1,0-2c-16-7-3-20,4,1c-1,0-3,1-4,1Z"],
      ["#6d0c05", "M351,150c1,3,2,6,3,9c-1,1-2,2-3,3c-1,0-6-2-6-3c-2-5,0-9,6-9Z"],
      ["#aa653b", "M152,146c1,2,2,5,0,7c-8,12-13-12,0-7Z"],
      ["#7c060a", "M272,152c-2-4-4-6-1-10c2,0,5,1,7,1c2,6,0,9-6,9Z"],
      ["#791219", "M41,129c1,0,2,1,3,1c4,19-15,12-3-1Z"],
      ["#fbcca0", "M91,131c-1,7-4,7-11,4c1-9,5-7,11-4Z"],
      ["#791309", "M178,129c0,1,0,1,0,2c1,0,2,1,3,1c-1,7-2,9-9,7c1-5,0-10,6-10Z"],
      ["#7d402a", "M282,153c1-1,4-4,5-4c7,0,9,6,4,10c-3-2-7-3-9-6Z"],
      ["#7c060a", "M249,189c0-3,0-5,0-8c9-4,11,8,6,9c-1,0-5-1-6-1Z"],
      ["#b97146", "M51,176c-1,0-1,0-2,0c0,2-1,4-1,6c-9,2-6-4-4-10c2,0,5,1,7,1c0,1,0,2,0,3Z"],
      ["#7c060a", "M265,159c-1,0-5,0-6,0c-5-3-1-9,2-11c4,3,4,6,4,11Z"],
      ["#553b28", "M282,117c-12-1-13-10-2-10c1,4,2,6,2,10Z"],
      ["#781118", "M387,255c4-2,7-2,11-1c0,2,0,3,0,5c-4,2-6,2-10,1c0-1,0-1-1-5Z"],
      ["#fab5b1", "M256,208c-3-1-6-2-9-4c1-3,1-4,3-7c6,1,6,5,6,11Z"],
      ["#630b02", "M262,181c0-1-1-6,0-7c2-5,11-2,7,7c-2,0-5,0-7,0Z"],
      ["#efab8f", "M63,102c13,3,9-5,16-5c-1,9-12,17-16,5Z"],
      ["#fbbda3", "M65,102c-4,0-4-1-6-4c-7-12,6-18,9-10c-10,3-9,7-3,14Z"],
      ["#efaa8d", "M88,201c0-1-1-6-1-6c3-6,14-3,5,7c-1,0-3-1-4-1Z"],
      ["#700d07", "M346,74c-3,2-7,2-10,0c0-13,6-8,10,0Z"],
      ["#a51620", "M126,230c4,2,6,4,9,7c0,1-1,2-1,3c-9-1-10-1-8-10Z"],
      ["#be5f44", "M78,186c-2-2-3-3-5-5c1-2,1-3,2-5c3,1,5,1,8,3c-1,4-2,5-5,7Z"],
      ["#efc397", "M69,89c6,0,7,3,9,8c-3,4-4,6-10,6c3-5,4-8,1-14Z"],
      ["#9b3b39", "M208,54c-4-1-7-2-11-2c0-1,0-4,1-5c2-3,10-3,10,7Z"],
      ["#efab8f", "M339,163c0-2,1-3,1-5c6-1,11,2,10,9c-4,0-6-3-11-4Z"],
      ["#ed968f", "M55,87c-3-5-2-7,1-11c7,3,7,3,8,5c-1,1-1,1-9,6Z"],
      ["#791219", "M34,271c1-8,1-12,10-8c-2,5-5,8-10,8Z"],
      ["#be5f44", "M22,159c-5-3-3-10,1-14c1,1,3,1,4,2c-1,4-4,8-5,12Z"],
      ["#791219", "M195,57c1,20-21,0,0,0Z"],
      ["#f3c69a", "M124,156c2,0,5,0,7,0c1,4,1,5,5,6c0,1-1,2-1,3c-1,0-3-1-4-1c0-1,0-1,0-2c-5-1-7-1-7-6Z"],
      ["#f8afab", "M231,161c0-2-1-4-1-6c7-6,8-1,12,5c-3,2-7,0-11,1Z"],
      ["#7c060a", "M36,196c6,5,6,5,7,8c-2,1-4,1-6,2c-1-1-3-3-4-4c1-2,2-4,3-6Z"],
      ["#a51620", "M350,144c-3-3-6-5-10-6c3-11,11-2,10,6Z"],
      ["#791219", "M346,74c6-7,11-3,17,2c-1,0-2,1-3,1c-2-2-11-3-14-3Z"],
      ["#7a3e28", "M87,73c3-1,6-3,8-6c1,0,2,1,3,1c1,11-4,9-11,5Z"],
      ["#700d07", "M240,245c0-1,0-3,0-4c2-1,5-3,7-4c7,6,0,10-7,8Z"],
      ["#fbfcf8", "M208,181c0,2,1,5,1,7c-1,0-1,0-4,2c-1-1-3-3-4-4c1-2,1-3,2-5c2,0,3,0,5,0Z"],
      ["#6d2719", "M97,167c-3-4-2-6-2-11c3,0,5,0,8,0c-1,4-4,7-6,11Z"],
      ["#700d07", "M238,228c-2,3-3,6-7,6c-1-3-1-5-1-8c1-1,3-1,4-2c1,1,3,3,4,4Z"],
      ["#882225", "M210,157c4,1,9,4,4,7c0,1-2,2-2,2c-7,0-4-6-2-9Z"],
      ["#be5f44", "M113,190c5,0,7-1,10,3c-1,1-2,3-3,4c-5-1-7-2-7-7Z"],
      ["#7c402a", "M338,182c4,1,10,3,10,7c-5,1-7,0-11-2c0-2,1-3,1-5Z"],
      ["#882225", "M35,134c-1-2-1-3-2-5c9-11,12,5,2,5Z"],
    ],
  },
  gifts: {
    x: 527, y: 554, k: 5,
    clip: "M0,275c112,0,223,0,335,0c0-16,0-31,0-47c-7,0-11,1-17-4c-1-1-2-3-3-4c-2-3,2-16,5-18c1-1,4-1,5-2c1-1,1-3,1-4c1-6-3-10-4-17c0-3,1-6,0-10c0-2-2-3-3-5c-1-5,6-6,5-10c-1-4-7-8-9-12c-1-3-1-5-3-7c-1-2-3-3-5-4c-3-2-7-1-10-3c-3-2-3-4-6-5c-7-1-12,7-19,6c-1-2-1-4-1-7c9-4,4-8-1-13c1-4,3-5,7-6c-2-10,0-10,9-10c1-3,2-27,1-28c-2-2-6-2-9-5c-2-3-1-8-4-10c-3-2-7,0-10,0c-6-1-10-6-16-7c0-7-2-13-2-19c0-6,3-8,3-13c-3-1-10-5-13-3c-5,3-3,12-13-1c-15,2-21,16-22,16c-8,2-14-16-22-17c-2,0-6,2-9,2c-9,0-10,0-16,7c-2,2-5,2-7,4c-4,7-2,12-3,18c-1,5-3,11-4,16c-2,0-4,0-6,1c-1,0-16,16-17,17c-1,2-2,7-4,8c-3,2-7-1-10-1c-3,1-5,4-8,4c-4,1-7,0-10,0c-3,0-4,2-6,2c-6,1-17,4-22,4c-4,0-8-5-12-2c-2,2-2,5-2,8c0,3-3,5-4,8c-1,9,7,14-5,21c0,2,1,5,1,7c0,2-4,3-4,5c-2,3-5,10-4,14c0,1,2,3,2,4c0,2,0,4,0,6c1,3,4,4,5,7c2,4,8,26,6,28c-2,1-14-1-18,0c-2,6-6,6-8,10c-3,9,3,6-5,18c-3,5-3,5-9,6c0,16,0,31,0,47Z",
    p: [
      ["#f6bc3e", "M0,275C0,183,0,92,0,0C112,0,223,0,335,0c0,92,0,183,0,275c-112,0-223,0-335,0Z"],
      ["#497047", "M165,179c-4,1-7,1-11,1c0-5,0-10-1-15c-1-5-8-23-8-28c1-3,5-5,6-8c0-1,0-2,0-3c-4-12-10-9-12-13c-8,0-23,4-29-1c-1,3-3,6-5,9c6,0,9,10,11,15c1,2-1,9-1,12c2,11,3,23,6,34c0,1,2,3,2,4c0,2-2,6-3,8c3,3,5,5,7,9c-5,2-16,9-21,5c-4-3-2-10-2-14c-2-9-6-18-7-27c-2-9-2-19-5-28c-1-5-4-10-7-15c-5,1-11,2-16,2c-11,0-29-2-33,12c-1,4-1,9-1,13c2,1,8,2,9,3c2,2,1,7,2,10c1,4,3,7,4,11c2,11-1,20,7,29c-1,3-3,5-4,8c-2,0-5,0-7,0c-2-5-6-9-11-9c-5,0-8,1-11,5c-3,3-3,6-2,10c0,2,0,4,1,6c2,3,13,4,16,7c2,3,3,9,3,12c0,3,1,6-2,7c-5,3-12,2-17,1c-2,3-5,12,0,14c5,2,13-5,22,1c0,3-2,8-5,9c-4,2-34,0-40,0c0-16,0-32,0-48c5,0,5,0,8-5c1,0,1,0,2,0c1-1,3-4,3-5c1-3-1-8,0-11c1-2,10-14,12-14c4-1,11,2,16,2c-3-8-3-16-6-24c-2-6-6-8-7-10c-1-2,0-5,0-7c0-1-2-3-2-4c0-4,3-13,5-16c0,0,4-1,4-1c-1-3-1-6-2-9c6-4,6-4,8-4c-5-24,0-14,3-34c8-2,7,2,13,2c5,0,8-2,12-3c3-1,6,0,8-1c2,0,4-2,5-2c3,0,8,2,11,1c3,0,5-3,7-4c4-1,10,0,14,0c0-3,1-5,2-7c1-1,18-18,18-18c2,0,5,0,7,0c0-7,2-12,3-19c1-6-2-10,3-16c2-2,6-3,8-5c2-2,2-4,5-5c4-2,8,0,12-1c20-4,15,14,27,15c6,1,6-7,9-10c1-1,11-6,12-6c1,0,4,1,5,1c0,2,1,4,1,6c-8,4-16,10-19,18c-2,5-2,8-5,13c-7-2-3-10-7-14c0,0-2-1-3-1c-5-4-6-9-12-12c-4-1-15-2-18,1c-2,2-8,12-9,15c-5,24,13,27,31,28c0,1,0,3,0,4c-9,2-17,5-24,12c-1,1-3,4-5,5c0,0-2,0-2,0c0,2,0,3,0,5c11-1,15,3,21,11c6-2,10-15,13-21c2,1,3,1,5,2c1,6,0,11,0,17c0,19-1,38-1,56c0,3-1,5-1,7c0,6,5,11,1,16c-5-1-8-1-13,1c-1,7-4,12-8,18c-2-1-3-1-5-2c0-4-2-9,0-13Z"],
      ["#fbfbf5", "M196,250c3-3,5-6,7-10c4,0,8,2,12,0c-3-14-4-16-17-22c0-1,0-3,1-4c2-4,24-14,28-13c6,1,10,7,17,8c0,1,0,1,0,2c1,0,2,1,3,1c0,5,0,17-3,21c0,0-1,1-1,1c-4,4-13,1-18,4c-9,7-15,22-26,24c0,2,0,3,0,5c21,9,14-13,27-13c1-4,11-18,16-12c1,1,1,4,1,5c1,10-2,16-12,18c0,2-1,3-1,5c4-1,9,0,13,0c2-1,4-3,6-4c3-1,8,2,11,2c9,0,19-1,27-3c2,0,3,0,5,1c2,1,5,5,8,3c4-3,5-24,5-29c9-3,21-2,30-1c0,12,0,24,0,36c-98,0-197,0-295,0c2-3,4-5,4-9c-7-3-33,5-24-12c4-6,15-2,21-4c0-4,0-14-2-17c0-1,0-1-1-1c-6-5-29-8-13-27c3-3,6-4,11-3c6,1,10,4,10,10c1,0,1,0,7-1c1-3,2-5,3-8c-10-8-4-20-8-30c-2-5-3-8-4-13c0-2,0-5-1-6c-1-1-7-2-8-3c-1-1-1-7-1-9c3-17,23-17,36-17c4,0,11-4,15-2c10,5,10,35,13,45c2,9,5,17,7,25c0,3-1,12,1,14c6,4,13-3,19-3c0,1,0,1,2,8c6,1,11,2,17,4c0,2,1,3,1,5c-17,7-11,13-18,18c-5,3-27-6-27,19c-1,0-2-1-3-1c0-1,0-1,0-2c-1,0-1,0-4-2c2-15-4-15-7-28c-8-1-15-5-20,5c-2,0-8-1-9,0c-3,2-3,18,0,20c5,4,34-9,33,4c-1,18-24,4-36,11c2,7,5,5,12,5c25,0,29,0,48-18c3-2,6-6,9-7c4-2,21-1,24,1c-6,15-14,9-19,22c4,0,10,1,14,0c5-1,7-8,12-8c2-7,2-10,10-8c0,5-4,12-2,16c2,5,15,2,18-2c1-2,0-6,1-8c1-6,9-13,15-10c0,1,0,1,0,2Z"],
      ["#da3735", "M105,121c1-3,3-6,5-9c9,4,22-3,29,0c0,0,2,3,2,3c0,0,3,1,4,1c4,2,9,11,6,16c-2,3-6,3-5,8c0,2,3,5,3,7c3,12,7,21,6,33c13-4,10,1,11,12c1,0,1,0,4,1c7-11,4-24,21-19c2-4,4-6,8-7c14-6,8,6,10,12c2,4,7,7,5,13c0,1-3,4-3,5c0,1,3,7,3,9c-5,3-15,6-15,12c12,5,30,28,4,23c-2,4-2,7-7,9c0-1,0-1,0-2c-21,0-8,18-22,23c-3,1-6,2-8,1c-9-1-5-8-3-13c1-2,1-5,1-7c-2,0-5,0-7,0c-4,15-15,18-29,17c0-4,5-12,9-13c2,0,5,0,6-1c1-1,2-6,3-8c-2-2-20-3-22-2c-8,3-13,13-20,18c-2,2-6,5-9,6c-6,2-41,5-42-1c-2-9,28-6,33-5c1-3,5-9,1-12c-7-7-22,4-30,0c-5-3-5-20,0-22c2-1,7,1,9,1c4-8,7-9,15-7c1,1,5,1,6,2c1,1,2,6,2,8c4,9,9,9,5,20c2,1,3,1,3,4c1,0,1,0,2,0c0-8,7-18,16-19c4,0,8,1,12,1c2-4,4-8,6-12c1,0,1,0,2,0c2-5,5-5,9-6c0-2-1-3-1-5c-4-1-14-1-17-4c-3-3,0-9-1-12c-1-2-4-3-5-5c-1-3,2-5,2-8c-1-2-2-4-3-6c0-1-5-33-5-36c0-3,1-5,1-8c-1-4-3-8-4-13c-1,0-2-1-3-1c0-1,0-1,0-2c-1,0-2,0-3,0Z"],
      ["#22481c", "M276,93c2,7,5,13-5,12c0,2-1,4-1,6c9,3,12,10,0,10c5,18,8-2,24,2c0,2,1,4,1,6c-9,5-16,10-21,19c-9-3-4-14-8-18c-4-5-21-1-25,3c-3,5-1,15-4,18c-1,1-21-1-28,3c-4-4-2-33-2-39c1-9,1-46,3-51c3-5,13-3,18-4c3-1,8-2,10-4c5-3,10-12,14-12c7-1,5,3,9,5c4,1,9-1,13,1c7,3,0,8,13,15c1,0,2,1,2,2c1,5-1,7-2,11c-1,6,3,10-1,16c-2,0-2,0-10-1Z"],
      ["#f5bc3d", "M100,258c-1,0-2-1-3-1c0-1,0-1,0-2c-1-1-3-1-4-2c2-15-4-15-7-28c-3,0-7,0-10-2c2-11-1-9-7-16c-5,3-2,7-1,11c-4,4-7,6-13,6c-2-6,0-10,6-13c-2-3-2-5-2-8c-12-2-9-18-10-27c-1-4-3-8-4-12c-1-2,0-8-2-10c-1-1-5-2-6-2c-1-1-2-1-2-2c-1-2-1-4-1-6c0-1,0-3,1-5c0,0,0-1,0-1c0,0,1-2,1-2c8-12,22-11,34-11c4,0,9-2,13-2c11,0,13,37,15,45c1,7,3,15,5,21c1,2,2,3,2,5c0,3-1,11,0,12c4,5,15-2,20-2c0,1,0,1,2,8c6,1,11,2,17,4c0,2,1,3,1,5c-17,7-11,13-18,18c-5,3-27-6-27,19Z"],
      ["#f9e4bc", "M187,77c-1,7-7,15-10,21c-10,0-5-11-24-10c-1-4-1-4,0-6c1,0,1,0,2,0c1-4,3-6,7-6c4-8,14-11,22-11c0-1,0-3,0-4c-6,0-19-1-24-4c-17-10-6-44,14-42c5,0,13,5,16,9c1,1,1,4,2,5c1,0,3,1,4,1c1,4,2,9,4,13c1,0,1,0,2,0c3-5,3-10,5-14c5-9,17-19,27-16c2,1,11,6,12,8c1,1,0,5,0,6c1,5,4,10,3,16c-1,13-22,20-33,19c-3-1-5,1-6,4c-2,6-1,11,0,17c0,7-1,14-1,21c-1,16,0,31-1,47c0,2-1,3-2,5c-1,2,0,7,0,10c-5,1-9,3-14,4c-1-3-3-6-3-9c0-6,3-81,3-82c-2-1-3-1-5-2Z"],
      ["#607822", "M295,241c10-7,9-14,8-26c-1,0-2,0-3,0c-2,9-10,5-16,3c-4-2-21-4-22-6c0-1,2-24,3-25c1-3,4-4,4-7c0-3-2-7-1-11c1-2,4-3,7-4c5-2,11,4,22,0c2-1,7-2,9-3c3-2,1-7,7-7c1-3,1-10,3-12c6,2,7,8,10,13c-2,2-3,2-6,3c0,2,0,5,0,7c1,0,3,1,3,1c0,0,1,2,1,3c0,3-1,5-1,8c1,6,7,15,4,21c-2,4-6,2-8,5c-6,6-5,18,3,22c4,2,9,2,13,2c0,4,0,7,0,11c-10,0-20,0-30,1c0,7,3,24-5,29c-6,4-7-4-12-3c-8,1-38,9-38-5c1,0,5-2,5-3c2-5-2-30,6-31c3,0,5,2,7,3c2,1,6,0,7,1c5,0,16,1,18,4c2,2,2,3,2,6Z"],
      ["#245432", "M165,179c-4,1-7,1-11,1c1-13-4-24-7-36c0-2-2-4-2-6c0-4,6-6,6-11c0-1-1-2-1-3c-4-10-5-5-10-9c-2-2,0-6,0-8c-1-3-3-12,3-13c6-1,6,4,9,7c5-4,13-4,13,4c4-1,5-3,8-6c1-1,3-1,4-2c4-5,7-14,10-20c1,0,1,0,5,2c1,6,0,11,0,17c0,19-1,38-1,56c0,3-1,5-1,7c0,6,5,11,1,16c-5-1-8-1-13,1c-1,7-4,12-8,18c-2-1-3-1-5-2c0-4-2-9,0-13Z"],
      ["#510f08", "M41,194c-3-8-3-16-6-24c-2-6-6-8-7-10c-1-2,0-5,0-7c0-1-2-3-2-4c0-4,3-13,5-16c0,0,4-1,4-1c-1-3-1-6-2-9c6-4,6-4,8-4c-1-5-3-10-3-15c0-5,4-7,5-12c0-1,0-6,1-7c1-1,4-1,5-1c14,2,1,11-1,17c-2,4-2,10-2,15c4,1,7,2,11,3c3,15-14,3-20,17c-2,5-2,10-2,15c2,1,8,2,9,3c2,2,1,7,2,10c1,4,3,7,4,11c2,11-1,20,7,29c-1,3-3,5-4,8c-2,0-5,0-7,0c-2-5-6-9-11-9c-5,0-8,1-11,5c-3,3-3,6-2,10c0,2,0,4,1,6c2,3,13,4,16,7c2,3,3,9,3,12c0,3,1,6-2,7c-5,3-12,2-17,1c-2,3-5,12,0,14c5,2,13-5,22,1c0,3-2,8-5,9c-3,2-35,0-40,0c0-16,0-32,0-48c5,0,5,0,8-5c1,0,1,0,2,0c1-1,3-4,3-5c1-3-1-8,0-12c1-3,4-3,5-6c2-3,3-6,7-7c4-1,11,2,16,2Z"],
      ["#255533", "M151,102c-2-5-3-8-9-8c-1,2-3,6-3,9c0,3,4,4,1,8c-2,2-4,2-7,3c-5,0-11-2-12-7c0-3,3-4,4-5c0-1,0-10-1-11c-1-6-9-9-10-13c-1-3,17-24,20-25c2,0,5,0,7,0c0-7,2-12,3-19c1-6-2-10,3-16c2-2,6-3,8-5c2-2,2-4,5-5c4-2,8,0,12-1c20-4,15,14,27,15c6,1,6-7,9-10c1-1,11-6,12-6c1,0,4,1,5,1c0,1,0,1,1,6c-8,4-16,10-19,18c-2,5-2,8-5,13c-7-2-4-9-7-14c-1-1-2,0-3-1c-3-2-5-8-12-12c-4-1-15-2-18,1c-2,2-8,12-9,15c-5,24,13,27,31,28c0,1,0,3,0,4c-9,2-17,5-24,12c-1,1-3,4-5,5c0,0-2,0-2,0c0,2,0,3,0,5c11-1,15,3,21,12c-3,4-3,6-9,6c-1-2-1-3-2-5c-9,0-9,0-12,2Z"],
      ["#f1c83b", "M266,184c0,9-1,18-4,27c-15,3-20-5-18-20c1-2,2-4,3-6c0-4-1-9,0-13c0-3,11-7,8-11c-2-3-7-1-10-3c-2-2-3-4-4-6c-1-1-3-1-3-2c-1-1-1-5-1-7c0-2,1-7,2-9c4-6,19-10,25-6c3,2,6,15,8,19c9-3,15-26,35-17c4,2,7,4,9,9c3,14-12,29-26,29c-5,0-12-4-16-2c-11,7,1,18-8,18Z"],
      ["#be2b23", "M193,217c-1-2-2-9-1-11c1-3,6-2,8-3c5-1,7-8,12-3c1,1,2,2,2,4c-1,8-15,5-15,14c12,5,30,28,4,23c-2,4-2,7-7,9c0-1,0-1,0-2c-21,0-8,18-22,23c-3,1-6,2-8,1c-9-1-5-8-3-13c1-2,1-5,1-7c-2,0-5,0-7,0c-4,15-15,18-29,17c0-4,5-12,9-13c2,0,5,0,6-1c1-1,2-5,3-7c7-12,15-9,21,1c2,3,4,3,5,7c1,0,3,0,4,0c0-4-1-7-1-11c-1,0-1,0-7-3c0-2,1-4,1-6c1,0,1,0,2,0c0-5,0-7-5-9c0,2-1,5-1,7c-5,2-8,2-13,1c-1-7,3-5,6-9c5-8,4-15,16-13c0-4-1-14,5-14c4-13,14-12,26-12c-1,9-14,15-22,16c-2,8,3,12,10,14Z"],
      ["#f9e4bc", "M166,43c5,6,23,9,19,16c-1,3-3,2-5,2c-5,0-8-1-12-2c-3-1-5,0-8-1c-8-5-9-17-8-25c1-6,5-9,9-13c8-9,23-6,29,4c1,1,1,4,2,5c1,0,3,1,4,1c1,4,2,9,4,13c1,0,1,0,2,0c3-5,3-12,6-17c8-10,21-19,33-9c0,1,5,3,5,4c1,1,0,5,0,6c1,5,4,10,3,16c-1,15-24,20-36,18c0-2,0-5,0-7c9-4,20-7,21-18c-5,1-10,2-15,5c-6,4-13,17-22,13c0-1,0-2,0-3c-12-4-16-14-31-8Z"],
      ["#6f882b", "M295,241c17-12,2-31,13-31c0-4-1-9-1-13c22-3,9-17,16-17c2,5,6,14,4,19c-2,4-6,2-8,5c-6,6-5,18,3,22c4,2,9,2,13,2c0,4,0,7,0,11c-10,0-20,0-30,1c0,7,3,24-5,29c-6,4-7-4-12-3c-8,1-38,9-38-5c1,0,5-2,5-3c2-5-2-30,6-31c3,0,5,2,7,3c2,1,6,0,7,1c5,0,16,1,18,4c2,2,2,3,2,6Z"],
      ["#e9bd59", "M105,121c1-3,3-6,5-9c8,4,25-3,29,0c1,1,1,2,2,3c1,1,3,0,4,1c4,2,9,11,6,16c-2,3-6,3-5,8c0,2,2,5,3,6c3,10,7,21,6,31c-1,0-1,0-4,1c-2-6-12-3-18-6c-3,5-6,10-8,15c-2-1-3-1-5-3c-1-3-5-34-6-39c0-3,1-5,1-8c-1-4-3-8-4-13c-1,0-2-1-3-1c0-1,0-1,0-2c-1,0-2,0-3,0Z"],
      ["#22481c", "M127,203c-5,2-16,9-21,5c-4-3-2-10-2-14c-2-9-6-18-7-27c-2-9-2-19-5-28c-1-5-4-10-7-15c-5,0-9,1-14,1c-2-9-3-10-12-11c-1-4-1-6,2-9c6-8,14,3,19,7c2,1,4,2,6,4c1,1,1,3,3,4c7,4,12-3,19,1c1,1,2,1,2,2c2,3,5,10,6,13c1,2-1,9-1,12c2,11,3,23,6,34c0,1,2,3,2,4c0,2-2,6-3,8c3,3,5,5,7,9Z"],
      ["#5e7622", "M245,158c3,0,9,0,11,3c3,6-8,7-8,11c0,4,0,9,0,13c-1,5-3,9-3,15c0,1,2,6,1,7c-1,3-6,2-9,1c-3-2-6-5-10-6c-5-1-16,8-17-3c0-5,3-6,3-12c-1-9-6-5-5-19c-3-2-3-6-3-9c0-13,24-7,31-8c1,0,3-1,4-1c5,6,5,6,5,8Z"],
      ["#265432", "M245,64c-3-3-5-5-7-8c1,0,5-5,6-5c3,0,7,5,7,8c3-1,8-6,10-6c1,3,2,7,3,10c2,0,4,1,6,1c0-2,1-3,1-5c4,1,5,1,6,5c-2,2-3,2-6,2c2,5,9,7,12,12c-2,4-5,4-8,7c-2,2-2,3-3,5c-1,1-3,2-3,3c-2,1-1,8-1,10c-4,2-6,2-10,0c1-8,2-14-8-14c0,4,0,9,0,13c-4-1-6-1-8-5c-3,0-5,1-8,1c0-1,0-1,0-2c-3-1-10-2-13-5c-2-4-2-15,2-17c6-3,8,2,11-7c2,0,3,0,5,0c0-1,1-2,1-3c2,0,3,0,5,0Z"],
      ["#f9dfba", "M196,250c3-3,5-6,7-10c4,0,8,2,12,0c-3-14-4-16-17-22c0-1,0-3,1-4c3-4,23-13,27-12c7,1,11,6,18,7c0,1,0,1,0,2c1,0,2,1,3,1c0,5,0,17-3,21c-3,5-11,2-16,3c-8,3-15,16-22,22c-2,2-6,3-7,4c0,0-1,3-1,4c-6,0-11,0-17,0c0-3-1-6,0-9c1-5,10-12,15-9c0,1,0,1,0,2Z"],
      ["#770a10", "M141,53c0-7,2-12,3-19c1-6-2-10,3-16c2-2,6-3,8-5c2-2,2-4,5-5c4-2,8,0,12-1c20-4,15,14,27,15c6,1,6-7,9-10c1-1,11-6,12-6c1,0,4,1,5,1c0,1,0,1,1,6c-8,4-16,10-19,18c-2,5-2,8-5,13c-7-2-4-9-7-14c-1-1-2,0-3-1c-4-3-6-11-16-13c-3-1-12,0-14,2c-1,1-1,3-2,4c-4,6-7,9-7,17c0,7,2,12,6,18c-9,12-7-3-18,1c-2,12-3,5-10,9c-6,4,1,16-10,15c-2,0-6-1-7-4c0-2,1-5,2-7c1-1,18-18,18-18c2,0,5,0,7,0Z"],
      ["#fcfcf6", "M228,275c0-2,1-3,1-5c5-1,10,0,14,0c2-1,4-4,6-4c3-1,8,2,11,2c9,0,19-1,27-3c2,0,3,0,5,1c2,1,5,5,8,3c4-3,5-24,5-29c10-3,20-2,30-1c0,12,0,24,0,36c-36,0-71,0-107,0Z"],
      ["#22481c", "M129,245c-15,1-21,19-34,24c-8,3-23,2-31,2c-4,1-7,1-10-1c0-1-1-2-1-3c-1-8,28-5,33-4c1-3,5-9,1-12c-7-7-22,4-30,0c-5-3-5-20,0-22c2-1,7,1,9,1c4-8,8-9,15-7c2,1,5,1,6,2c1,1,2,6,2,7c3,9,9,10,5,21c2,1,3,1,3,4c1,0,1,0,2,0c0-15,25-28,30-12Z"],
      ["#f5bc3e", "M81,191c0,1,1,4,0,5c-1,1-4,2-5,3c-4,3-9,7-13,1c-1-1,1-6,0-8c0,0-1-1-1-1c-2-2-3-2-4-3c3-3,4-3,8-3c0-1,0-1,0-2c-14-4-9-5-4-13c0-1,1-3,1-3c1-1,7-2,9-2c1-5,5-9,5-13c-5-2-10-1-15-1c-1,3-3,5-4,8c-5-1-7-5-11-8c0-1,1-3,1-4c4,0,20-3,21-6c-5-1-13,0-17-4c1-1,18-4,19-3c6,2,2,6,13,7c4,0,5-3,9-3c2,3,3,17,3,21c-2-1-5-1-7-2c0,5,0,5,1,7c-2,2-3,3-5,5c-1-2-1-3-4-3c0,3-2,8-1,11c1,3,3,2,3,5c8-2,13-1,13,8c0,1-1,5-1,5c0,0-4,1-4,1c-1,0-2-3-3-3c-2-1-5-2-7-2Z"],
      ["#fae5bd", "M99,219c0-6-1-9,3-14c10,6,14-1,23-1c1,3,1,5,2,8c6,1,11,2,17,4c0,1,0,1,1,5c-17,7-11,13-18,18c-5,3-27-6-27,19c-1,0-2-1-3-1c0-1,0-1,0-2c-1-1-3-1-4-2c0-3,1-8,1-11c-2-5-14-20-8-25c3-2,9,0,13,2Z"],
      ["#e8c053", "M86,168c4-5,1-6,3-11c1,0,5,0,6,1c1,1,11,38,10,42c0,6-3,5-5,9c-1,3,1,7-1,10c-7-1-15-5-14,5c-4,1-5,0-9-1c2-11-1-9-7-16c-5,3-2,7-1,11c-4,4-7,6-13,6c-2-6,0-10,6-13c-2-3-2-4-2-8c-6-1-7-3-8-9c4-1,6-1,7-5c7,2,6,6,7,12c7,2,15-3,16-10c6,1,9,4,13,4c1-4,1-8,0-12c-14,0-16-3-14-17c3,0,4,0,6,2Z"],
      ["#5b110d", "M261,53c-9,9-10,7-16-3c3-5,6-8,12-6c1,0,3,4,4,5c4,1,9-1,13,1c7,3,0,8,13,15c1,0,2,1,2,2c1,5-1,7-2,11c-1,6,3,10-1,16c-2,0-2,0-10-1c2,7,5,13-5,12c0,2-1,4-1,6c9,3,12,10,0,10c5,18,8-2,24,2c0,2,1,4,1,6c-9,5-16,10-21,19c-10-3-2-18-13-20c0-2,1-5,1-7c8-1,7-1,7-9c-5-2-7-2-8-7c2-1,4-1,6-2c0-5-2-13,5-13c1-9,8-6,10-13c-4-4-11-5-11-11c2-1,3-1,5-2c-1-1-1-3-2-4c-1,0-2,0-3,0c0,1-1,3-1,4c-2,0-4,0-6,0c-1-3-3-7-3-11Z"],
      ["#7b9c4e", "M304,190c-4,1-4,2-7,3c-2,1-5-2-7-2c-3-1-6,0-9-1c-3-1-3-4-5-6c-6-7,2-7,6-11c1-1,1-5,2-6c2-2,5,0,7,0c4-1,9-3,13-5c1,0,1,0,2,0c3-2,1-7,7-7c1-3,1-10,3-12c6,2,7,8,10,13c-2,2-3,2-6,3c0,2,0,5,0,7c0,0,3,1,3,1c1,1-2,23-2,24c-2,4-13,9-16,5c-1-1-1-5-1-6Z"],
      ["#22481c", "M12,252c6-1,7-2,8-8c-5-1-10-2-10-8c5-1,15-3,17-8c3,0,11,1,13,4c1,2,1,7,2,9c1,13-9,13-19,10c-2,4-5,11,0,14c2,1,14-4,22,1c0,3-2,8-5,9c-4,2-34,0-40,0c0-9,0-17,0-26c9,0,9,0,12,1c0,1,0,1,0,2Z"],
      ["#f9e4bc", "M192,170c-5-10-2-20-2-31c0-7-4-51,14-45c1,0,3,1,4,2c1,2,1,49,0,54c0,3-1,4-2,6c-1,2,0,8,0,10c-5,1-9,3-14,4Z"],
      ["#f9e4bc", "M197,37c-7-1-10-2-13,5c-6-2-12-1-18,1c5,6,11,7,17,10c3,1,4,6,1,8c-3,2-23-3-26-5c-5-5-7-12-6-18c0-11,10-24,22-23c12,1,16,14,22,15c0,1,0,1,1,7Z"],
      ["#fae5bd", "M54,240c-5-3-7-5-13-3c-3-11-23-7-21-23c2-15,26-17,26-2c7,0,9-2,11-9c1,0,1,0,2,0c1,3,2,5,3,8c-4,3-4,3-6,3c0,3-1,7-1,10c9-3,14-3,10-14c2-1,3-3,5-4c8,8,13,12,1,19c-2,1-3,4-5,5c-3,1-7-1-9,0c-2,1-3,8-3,10Z"],
      ["#f5bb3d", "M314,151c-4-5-7-4-13-3c0,2,0,4-1,5c-3,4-19,7-23,7c-4-1-3-3-7-4c-3,0-2,3-5,1c-6-1-11-6-16-9c0-2,1-5,1-7c3-1,5-2,9-2c2,3,2,3,3,5c5-5,8-4,10,3c10-3,11-22,31-18c5,0,9,4,12,7c2,4,1,11-1,15Z"],
      ["#f9f0c3", "M41,250c0-3-1-7-1-10c0-1,1-2,1-3c5-4,12,0,14,5c1,2,0,5,1,7c0,0,1,1,2,1c1,0,1,0,2,0c6,0,31-7,30,4c0,2-2,8-4,9c-3,2-17,0-22,0c-5,0-7,1-12,3c-5,2-13-1-19-1c-3,0-8,2-10,1c-4-2-4-6-3-10c0-1,2-4,3-5c4-2,12,1,18-1Z"],
      ["#bc2a22", "M176,256c0-3-2-8-1-12c1-5,11-6,15-3c2,1,3,4,4,6c-4,2-10,5-12,9c-1,3,0,7-1,10c-1,4-12,7-16,6c-8-2-4-9-2-13c1-2,1-5,1-7c-2,0-5,0-7,0c-4,15-15,18-29,17c0-4,5-11,9-13c2,0,5,0,6-1c1-1,2-6,3-7c7-11,16-9,21,1c1,3,4,3,5,7c1,0,3,0,4,0Z"],
      ["#1c390f", "M165,179c-4,1-7,1-11,1c0-5,0-10-1-15c-1-5-8-23-8-28c1-3,5-7,7-10c4,1,9,2,13,3c0,1,0,2,0,3c-7,1-9,6-7,13c0,1,2,2,3,4c1,3,0,6,1,9c1,2,4,5,4,6c0,1-1,3-1,4c14,1,12-3,24-7c3,5,5,8,2,13c-5-1-8-1-13,1c-1,7-4,12-8,18c-2-1-3-1-5-2c0-4-2-9,0-13Z"],
      ["#f5bc3e", "M105,121c1-3,3-6,5-9c8,4,25-3,29,0c1,1,1,2,2,3c5,3,6,1,9,8c1,3,3,6,1,9c-2,3-4,3-6,7c-7-2-10,2-17,3c-2,0-4-1-6-2c-9-3-10-7-11-16c-1,0-2-1-3-1c0-1,0-1,0-2c-1,0-2,0-3,0Z"],
      ["#5b0f0a", "M308,210c0-4-1-9-1-13c22-3,9-17,16-17c2,5,6,14,4,19c-2,4-6,2-8,5c-6,6-5,18,3,22c4,2,9,2,13,2c0,4,0,7,0,11c-6,0-33,2-37,1c0-3,4-6,5-10c1-5-1-12,0-16c1-3,2-4,5-4Z"],
      ["#255533", "M234,109c3-1,5-2,8-3c4-2,11-2,16-3c3,0,5,3,4,5c0,3-4,5-6,7c-3,1-2,4-5,5c-5,2-5-3-8-4c-5-2-13,10-14,14c0,3,0,7,0,10c0,5-7,5-10,3c-5-4-1-26-1-31c0-3-2-9-1-11c0-2,11,1,13,1c3,1,3,4,4,7Z"],
      ["#30511c", "M93,140c-2-6-5-11-8-16c-5,0-9,1-14,1c-2-9-3-10-12-11c-1-4-1-6,2-9c6-8,14,3,19,7c2,1,4,2,6,4c1,1,1,3,3,4c5,3,8,0,13-1c8-1,12,12,14,17c1,1-1,7-1,9c-4,0-7,0-10,3c-3-3-3-5-3-9c-4-1-6-1-9,1Z"],
      ["#7b9b4d", "M233,170c-2,2-2,8-5,9c-3,1-8-6-19-4c0-1,0-6-1-7c-1-2-2,0-2-3c-1-4-2-9,1-12c5-4,21-2,27-2c2,6,2,6,2,8c2,1,5,1,7,2c0,6-1,11,0,16c-7,6-10,1-10-7Z"],
      ["#3b3b1e", "M129,245c-15,1-21,19-34,24c-8,3-23,2-31,2c-4,1-7,1-10-1c0-1-1-2-1-3c-1-8,28-5,33-4c1-2,3-8,3-10c-2-8-2-6,4-13c1,0,1,1,2,1c0,9,0,9-1,12c2,1,3,1,3,4c1,0,1,0,2,0c0-15,25-28,30-12Z"],
      ["#f8e2bb", "M196,250c3-3,5-6,7-10c4,0,8,2,12,0c-1-6-5-16,6-16c2,8,8,4,14,1c4,3,4,5,4,10c-4,1-9,1-13,2c-7,4-13,16-20,21c-4,4-6,2-8,8c-6,0-11,0-17,0c0-3-1-6,0-9c1-5,10-12,15-9c0,1,0,1,0,2Z"],
      ["#799a4a", "M250,102c-4-1-6-1-8-5c-1,0-1,0-8,1c0-1,0-1,0-2c-3-1-10-2-13-5c-10-13,14-31,16-4c2,0,3-1,5-1c0-3,0-14,2-17c2-4,30,0,14,15c-3,3-4,5-8,5c0,4,0,9,0,13Z"],
      ["#f2c93c", "M291,233c-6,1-7,0-13-1c-7-1-16,1-16-10c-1-3,0-6,1-9c12-1,22,6,34,7c2-3,2-5,6-5c2,6,3,16-1,21c-3,3-4,1-5,5c-1,0-1,0-2,0c0-1,0-1-1-5c-1,0-2-1-3-1c0-1,0-1,0-2Z"],
      ["#1c390f", "M151,102c-2-5-3-8-9-8c-1,2-3,7-3,9c0,1,2,3,2,4c0,6-7,7-11,7c-4-1-8-3-9-7c0-3,3-4,4-5c1-2,0-10,0-12c2-1,4-1,6-2c2,4,8,4,12,4c1-2,2-5,3-7c2,0,4,0,6,0c0,1,1,1,1,2c11-1,15,3,21,12c-3,4-3,6-9,6c-1-2-1-3-2-5c-9,0-9,0-12,2Z"],
      ["#710a0e", "M41,119c-1-5-3-10-3-15c0-5,4-7,5-12c0-1,0-6,1-7c1-1,4-1,5-1c14,2,1,11-1,17c-2,4-2,10-2,15c4,1,7,2,11,3c0,1,1,2,1,4c0,5-13,4-19,10c-4,5-1,22-9,21c-2-1-3-2-4-5c0-3,3-13,5-16c0,0,4-1,4-1c-1-3-1-6-2-9c6-4,6-4,8-4Z"],
      ["#607822", "M256,256c11,2,25-1,34,5c10-8,1-27,15-20c0,7,3,23-5,28c-6,4-6-3-11-3c-11,0-28,9-37,0c-1-1-2-2-2-2c-2-4,4-5,6-8Z"],
      ["#6f1112", "M141,53c0-7,0-12,3-18c7,1,7,1,9,2c-1,8,2,13,6,20c-9,12-7-3-18,1c-2,12-3,5-10,9c-6,4,1,16-10,15c-2,0-6-1-7-4c0-2,1-5,2-7c1-1,18-18,18-18c2,0,5,0,7,0Z"],
      ["#5a0d0a", "M53,200c-1,0-5,4-5,4c-2,0-7-3-8-5c0-2,1-5,0-7c0-2-2-5-2-7c-1-6-1-12-3-17c-1-4-7-6-7-9c-1-2,0-4,1-5c1-1,2-2,3-2c4-2,12,1,13,5c1,7,3,11,4,17c2,4,1,7,1,11c1,5,2,10,3,15Z"],
      ["#f5ebbe", "M153,88c-1-4-1-4,0-6c1,0,1,0,2,0c1-4,3-6,7-6c6-15,26-6,26,0c0,6-8,17-11,22c-11,0-5-11-24-10Z"],
      ["#faf1c4", "M120,265c-1,2-1,4-2,6c-5-1-5-2-5-7c-3,0-6,0-7-3c15-19,15-19,26-16c2,0,4,0,6-1c4,0,6,0,9,2c-5,13-13,11-21,22c-2-1-4-2-6-3Z"],
      ["#fae5b6", "M99,236c5-2,11-7,14-8c5-2,9,1,13-4c2,0,5,1,6,3c1,2-3,11-5,12c-5,3-27-6-27,19c-1,0-2-1-3-1c0-1,0-1,0-2c-1-1-3-1-4-2c2-15-5-14-5-24c9-5,11-4,11,7Z"],
      ["#22481c", "M165,108c0-1,0-2,0-3c5-2,5-3,8-6c1-1,3-1,4-2c4-5,7-14,10-20c2,1,3,1,5,2c1,8,1,39-2,46c-1,0-6,1-7,0c-3-2-2-14-3-18c-11,0-11,0-15,1Z"],
      ["#30511c", "M101,182c-3-11-5-20-6-32c4,1,14,8,14,13c-1,3-4,5-5,8c-1,4,0,8-3,11Zm1,0c2,2,3,5,4,7c3,0,5,0,8,0c0,1,1,3,1,3c2,3,14,4,11,11c-1,3-10,5-13,5c-12,3-8-6-9-14c-1-4-2-7-2-12Z"],
      ["#f9f0c3", "M192,170c-2-3-3-7-3-10c0-4,7-27,9-29c10-4,12,17,10,22c0,1-2,2-2,3c-1,3,0,7,0,10c-5,1-9,3-14,4Z"],
      ["#faf1c4", "M228,275c-2,0-9,1-10,0c-9-6,0-21,8-21c2-5,6-10,10-12c2-1,6-1,6,1c2,7,2,16-5,20c-2,1-4,1-6,2c-2,2-2,7-3,10Z"],
      ["#4c5f27", "M210,255c5-11,14-21,27-19c0,1,1,4,1,5c-1,2-6,5-8,7c-2,2-2,4-4,6c-3,4-8,5-10,10c-1,1-2,4-3,5c-4,3-11,0-15-2c0-1,0-4,1-5c1-1,5-2,6-3c2-2,1-4,5-4Z"],
      ["#e6b02a", "M69,141c-5-1-13,0-17-4c1-1,18-4,19-3c6,2,2,6,13,7c4,0,5-3,9-3c1,3,1,5,1,8c-3,1-4-1-6,0c-2,1-4,4-6,5c-4,2-15,0-20,0c-1,3-3,5-4,8c-5-1-7-5-11-8c0-1,1-3,1-4c4,0,20-3,21-6Z"],
      ["#47452a", "M165,179c-4,1-7,1-11,1c0-3,1-5,1-8c3,0,6,1,9,1c0-1,1-3,1-4c14,1,12-3,23-7c4,4,6,8,3,13c-5-1-8-1-13,1c-1,7-4,12-8,18c-1,0-1,0-5-2c0-4-2-9,0-13Z"],
      ["#f1c73d", "M52,136c2-15,10-10,20-11c3-1,10-3,13-2c5,3,9,14,4,18c-7,4-15-1-18-7c-6,2-12,2-19,2Z"],
      ["#f0c83e", "M259,139c-3,1-6,1-9,2c0,5-2,14-8,11c-1,0-4-2-4-2c-1-1-1-5-1-6c0-11,6-16,17-17c11-1,13,3,15,13c-2,2-5,3-7,5c-3-4-3-4-3-6Z"],
      ["#60251a", "M261,53c-9,9-10,7-16-3c8-14,14-2,17-1c4,1,10-2,14,2c5,4,0,10,10,13c0,8-15,12-15,2c2-1,3-1,5-2c-1-1-1-3-2-4c-1,0-2,0-3,0c0,1-1,3-1,4c-2,0-4,0-6,0c-1-3-3-7-3-11Z"],
      ["#70892c", "M297,208c2-15,12-8,11,2c-1,0-1,0-2,0c-1,4-2,4-6,5c-2,9-11,6-16,1c2-1,3-3,3-5c0-10-22-1-14-14c1-1,2-1,3-1c4,0,9,0,13,2c5,2,2,8,8,10Z"],
      ["#770a10", "M42,193c0,2-1,4-1,6c2,1,3,3,5,4c3-1,5-2,8-3c1,1,2,3,3,4c-1,3-3,5-4,8c-2,0-5,0-7,0c-4-16-27-10-25,6c-2,0-5-1-7-1c-2-10-2-10,4-17c2-2,2-5,4-7c4-3,14,2,20,0Z"],
      ["#cda12e", "M250,261c1,2,1,3,2,5c-11,5-10,5-22,4c-3-8,9-7,12-14c1-3,0-9,0-13c-5-2-5-3-5-8c6-2,10-3,13,4c-2,2,0,8,0,11c8,2,9,11,0,11Z"],
      ["#fbf6ed", "M0,275c0-9,0-17,0-26c28,0,3,14,14,20c3,2,7,0,10,0c5,0,10,3,15,4c0,1,0,1,0,2c-13,0-26,0-39,0Z"],
      ["#2f4219", "M184,61c0,1,0,3,0,4c-8,2-16,4-22,10c-2,2-4,5-7,6c-2,0-6,0-7-2c-1-3,1-9,1-12c1,0,2,0,3,0c1-2,4-9,6-10c3-1,21,4,26,4Z"],
      ["#faceb5", "M25,224c-1,0-1,0-2,0c-10-20,16-30,23-15c2,4,0,10,1,15c-7,5-12-1-13-8c-6,1-9,1-9,8Z"],
      ["#fadc72", "M128,149c-5-8,1-9,7-11c12-4,19,13,12,18c-2,2-7,1-10,1c-5,0-9,0-13-2c1-4,1-4,4-6Z"],
      ["#6c842a", "M222,202c7-12-8-12,2-19c3-3,4,2,6,3c1,1,6,1,8,1c1,3,1,5,1,8c6,0,7,3,7,9c0,11-12,1-16-1c-3-1-5-1-8-1Z"],
      ["#f1ca45", "M279,159c5-1,15-3,19-6c3-2,2-7,8-7c0,0,1,0,1,0c19,1-5,24-23,21c-6-1-6-3-5-8Z"],
      ["#bf2b23", "M133,171c5,3,9,1,14,3c3,1,4,3,7,4c1,7,1,7-1,10c-22-5-17,5-27,5c-2-8,1-16,7-22Z"],
      ["#fce498", "M86,168c3-5,1-6,3-11c1,0,5,0,6,1c2,1,7,23,5,25c-1,1-3,2-4,2c-9-9-20,7-16-19c3,0,4,0,6,2Z"],
      ["#f8cfb3", "M247,33c-5-2-7-8-10-9c-7-2-14,14-16-2c-7,1-11,9-14,14c0,0-1,0-1,0c0-9,3-10,9-16c8-8,16-11,26-3c1,1,5,4,5,4c1,2,0,9,1,12Z"],
      ["#fce5a0", "M225,201c7,2,12,7,19,8c0,1,0,1,0,2c1,0,2,1,3,1c-1,7,1,23-8,23c-1-6-3-7-6-12c-1-2-1-4-2-6c-1-1-2-2-3-3c-2-4-2-9-3-13Z"],
      ["#be2b23", "M143,237c3,0,7,0,7,4c0,1,0,4-2,5c-4,1-13-1-18,0c-1-1-4-5-4-6c0-7,18-27,21-14c1,2-4,6-4,11Z"],
      ["#fce59c", "M99,219c0-6-1-9,3-14c3,1,7,3,9,4c4,4,2,13-2,15c-3,2-6,1-9,1c-3,1-7,4-10,4c0,0-3-1-3-1c-1-1-2-7-3-9c5-5,9-2,15,0Z"],
      ["#fcfcf6", "M169,275c1-5,3-5,8-7c7-3,13-4,22-2c2,1,4,2,6,3c3,0,7-2,10,0c3,1,3,3,3,6c-16,0-33,0-49,0Z"],
      ["#361605", "M125,90c4-2,4-2,6-2c2,4,8,3,10,7c1,3-2,6-2,8c0,1,2,3,2,4c1,5-7,7-11,7c-3-1-9-3-9-7c0-3,3-3,4-5c1-2,0-10,0-12Z"],
      ["#790b10", "M266,130c4-2,9-1,10-1c6-2,6-9,18-6c0,2,1,4,1,6c-9,5-16,10-21,19c-6-2-7-12-8-18Z"],
      ["#763f1b", "M208,179c1-2,1-5,3-5c5-2,16,1,13,9c0,1-3,2-3,3c-1,2,2,5,3,6c1,1,1,1,2,2c-1,4-3,8-7,10c-4,2-9,0-9-5c-1-5,8-12-2-20Z"],
      ["#21461a", "M86,116c0,1-1,2-1,3c-1,0-1,0-2,0c-2,6-6,6-12,6c-2-9-3-10-12-11c-1-4-1-5,1-8c7-10,19,6,26,10Z"],
      ["#1c390f", "M78,240c3-2,3-3,3-7c-3-1-22,4-13-8c4-4,15-4,19,0c1,1,2,5,2,7c3,9,8,6-2,17c-6-1-7-4-9-9Z"],
      ["#506029", "M129,245c-14,0-17,15-28,19c-1-4-2-9-1-12c2-11,13-15,22-13c1,0,4,0,5,1c1,1,2,4,2,5Z"],
      ["#f2c83c", "M89,157c0,5,0,5,1,7c-2,2-3,3-5,5c-1-1-1-2-2-3c-4,1-7-1-10,0c-2,1-4,4-5,4c-1,0-4-1-5-1c0-1,0-1,0-2c3-1,6-1,9-2c4-17,14-14,16-20c9,2,8,5,8,14c-2-1-5-1-7-2Z"],
      ["#2f501d", "M245,64c-3-3-5-5-7-8c1,0,5-5,6-5c8,0,8,12,7,17c-2,1-5,1-7,2c0,7,2,16-7,17c-3-7-12-20,2-20c0-1,1-2,1-3c2,0,3,0,5,0Z"],
      ["#60110c", "M302,163c7-1,5-8,11-8c1-3,1-10,3-12c6,2,7,8,10,13c-2,2-3,2-6,3c0,2,0,5,0,7c5,2,5,6,1,9c-5-6-10-7-17-7c-1-2-1-3-2-5Z"],
      ["#faf1c4", "M184,61c-11,1-15-2-24-8c-4-2-8-10-2-12c2-1,27,13,28,14c0,2-1,4-2,6Z"],
      ["#54100a", "M141,58c-2-8,0-16,3-23c7,1,7,1,9,2c-1,8,2,13,6,20c-9,12-7-3-18,1Z"],
      ["#22481c", "M239,134c-1-6,3-11,8-14c2-1,3,0,5-1c2-2,2-4,4-6c2-2,4-2,6-4c12,4,9,16,0,12c-1,2-1,5-2,7c-9-1-13,2-21,6Z"],
      ["#fadc72", "M70,205c-5,5-4,7-2,13c-4,4-7,6-13,6c-2-6,0-10,6-13c-2-3-2-4-2-8c-6-1-7-3-8-9c4-1,6-1,7-5c7,2,6,6,6,13c2,1,4,2,6,3Z"],
      ["#511f13", "M86,86c2,5,2,11,3,16c-11,4-8-8-14-11c-4-2-10-1-14-2c0-1,1-3,1-3c0,0,20-5,21-5c4,0,8,1,11,2c-1,4-4,4-8,3Z"],
      ["#7c9a4f", "M234,96c-4-1-8-1-11-4c-3-2-3-6-3-10c0-6,6-12,12-7c6,4,7,17,2,21Z"],
      ["#a92718", "M155,212c1,3,2,5-1,7c-7,7-8-3-14-4c-3-1-11,0-14-3c-3-3-2-11,5-10c3,1,5,2,8,3c7,4,7,6,16,7Z"],
      ["#361705", "M315,212c-3-1-7-1-7-5c-4-19,7-6,12-15c2-5-2-12,3-12c3,6,8,17,2,21c-2,2-5,1-6,3c-2,2-3,5-4,8Z"],
      ["#1d3c11", "M101,118c-1-1-4-3-5-4c-1-3,7-22,9-22c1,0,3,0,3,0c8,2,4,14,4,20c-5,1-9,0-11,6Z"],
      ["#393518", "M250,102c0-3-2-11,0-13c6-6,15,11,6,15c-2,1-6,1-8,2c-5,1-11,5-15,3c-1-3-2-8,0-10c8-8,11,2,17,3Z"],
      ["#30511c", "M305,241c0,6,2,17-1,23c-3,6-13,9-14,0c-1-4,3-5,5-9c2-6-3-20,10-14Z"],
      ["#40472d", "M135,91c-1,0-3-1-4-1c0-1,0-1,0-2c-2,1-4,1-6,2c-5-6-5-6-5-8c2-1,4-1,6-2c1-4,1-9,3-12c3-4,18-5,9,10c-2,3,0,4-5,6c1,2,1,5,2,7Z"],
      ["#8d865f", "M39,275c0-1,0-1,0-2c-5,0-11-3-15-3c-3,0-7,2-10,0c-8-3-1-25,9-5c8-1,15-4,22,1c0,4-3,6-6,9Z"],
      ["#3d200b", "M197,51c0,2-1,3-1,5c-5,2-28-6-30-11c0,0,0-2,0-3c14-6,20,2,31,9Z"],
      ["#fce394", "M125,187c-2-1-4-1-5-3c-1-2-3-21-2-23c1-1,4-2,6-2c3,1,6,7,10,9c-1,7-7,12-9,19Z"],
      ["#23481c", "M158,128c-3,0-3,0-7-1c-2-2-3-5-4-8c-1-2-1-2-4-3c-1,0-1,0-3-1c-1-2-1-2-1-4c3-2,5-2,8-3c10-5,6,4,11,7c3,1,6-1,9,1c-1,6-4,6-9,7c0,2,0,3,0,5Z"],
      ["#275332", "M23,244c3,12-10,21-10,8c5-1,6-3,7-8c-5-1-10-2-10-8c6-1,11-4,16-3c0,1,1,3,1,4c2,1,5,1,7,2c-2,7-5,5-11,5Z"],
      ["#eddaac", "M99,236c0-2,0-2-2-10c8-5,10,3,16-9c3,0,6,1,8,2c4,1,9,3,6,7c-5,5-13-1-17,3c-5,4-2,7-11,7Z"],
      ["#5f7722", "M248,180c-9-5-7-11-5-19c-2,0-5-1-7-1c-5-14,9-11,9-2c3,0,6-1,9,1c7,5-4,9-6,12c-1,2,0,7,0,9Z"],
      ["#fadc72", "M81,191c18,1,10,22,4,22c-4,0-8-8-13-9c0-7,9-5,9-13Z"],
      ["#a52616", "M167,202c-2,9-5,7-11,4c-5-2-15-1-15-8c-1-1-3-1-4-2c0-1,0-2,0-3c3-1,17,0,20,2c3,2,7,5,10,7Z"],
      ["#40240e", "M234,36c0,10-16,21-26,18c0-6,2-6,6-9c7-7,9-10,20-9Z"],
      ["#740a0f", "M35,132c-1-3-1-6-2-9c6-4,6-4,8-4c7,15-1,7-4,18c-2,4,0,18-7,17c-2-1-3-2-4-4c-1-3,1-7,2-10c2-5,2-7,7-8Z"],
      ["#faf1c4", "M221,224c2,8,8,4,14,1c4,3,4,5,4,10c-4,1-10,1-13,2c-3,2-4,4-7,3c-9-1-8-16,2-16Z"],
      ["#fadc72", "M78,152c-1,4-6,14-9,15c-18,3-13-28,9-15Z"],
      ["#a62616", "M205,187c-1,14-35,23-24,6c5-7,16-6,24-6Z"],
      ["#f0c73f", "M137,114c2,0,6,0,8,2c4,2,8,11,6,15c-2,3-4,4-6,8c-9-3-8-17-8-25Z"],
      ["#faf0c3", "M126,224c14,3,0,24-13,13c-2-1-4-3-4-5c0-8,11-3,15-5c0,0,2-3,2-3Z"],
      ["#8d865f", "M84,269c-4,4-18,2-23,2c-6,0-12-5-5-8c4-2,25-2,27,1c1,1,1,4,1,5Z"],
      ["#be881b", "M274,159c0-5,3-5,6-7c3-2,6-6,9-7c9-4,18,6,5,11c-6,2-14,5-20,3Z"],
      ["#e8c155", "M124,155c2,0,3,1,5,1c0,1-1,3-1,4c-3,0-8,1-10,1c-4-1-3-20-2-23c5-1,13,4,13,9c0,3-4,5-5,8Z"],
      ["#e3ae2a", "M133,133c0-5-2-6-7-8c0-1,0-2,0-3c12-6,13,7,16,15c-3,1-14,6-17,5c-1,0-4-4-5-5c2-2,3-3,5-5c3,1,5,1,8,1Z"],
      ["#faf1c4", "M213,61c0-2,0-5,0-7c5-2,11-7,16-7c8-1,8,18-16,14Z"],
      ["#fce5a0", "M226,253c2-3,11-16,16-11c4,5,1,21-7,21c-2-5-4-7-9-10Z"],
      ["#590e0a", "M0,236c16,1,9,5,20,8c1,7-1,9-8,8c0-1,0-1,0-2c-4,0-8-1-12-1c0-4,0-9,0-13Z"],
      ["#5c2b1d", "M276,64c-1-1-1-3-2-4c-1,0-2,0-3,0c0,1-1,3-1,4c-2,0-4,0-6,0c-1-2-1-5-2-7c4-2,10-6,14-4c4,2,1,8,10,11c0,8-15,12-15,2c2-1,3-1,5-2Z"],
      ["#1e3b10", "M187,77c1,1,4,1,5,2c1,1,6,31-14,18c2-7,7-13,9-20Z"],
      ["#f9cdb4", "M179,240c0-1-2-18-2-19c0-1,2-2,3-2c1,0,3,0,4,0c0,0,0,1,1,1c1,3,0,5,2,8c2,2,7,6,5,9c-3,5-8,4-13,3Z"],
      ["#eddaac", "M221,223c-14-2,11-27,13,3c-6,4-13,7-13-3Z"],
      ["#4f632e", "M128,269c0-5,2-6,5-9c2-2,4-4,6-5c9-1,20,16-11,14Z"],
      ["#faf1c4", "M195,75c3-1,7-1,9,1c13,10-12,24-13,6c0-2,3-5,4-7Z"],
      ["#3d3418", "M127,203c-7,3-14,9-19,0c-1-3-1-3,1-6c2-3,5-3,7-5c5,2,9,6,11,11Z"],
      ["#bd2a22", "M194,181c-9-12,10-19,15-13c1,1,0,5,0,7c0,5-11,5-15,6Z"],
      ["#f9e299", "M66,186c-8-1-6,6-15,8c-2-7-7-21,5-21c1,2,1,5,2,7c3,1,5,1,8,2c0,1,0,3,0,4Z"],
      ["#bf881b", "M269,154c-1,1-1,3-2,4c-7-1-12-6-18-10c1-4,0-7,4-8c10-3,10,8,16,14Z"],
      ["#2d5120", "M81,122c1-1,3-3,4-4c4,3,7,3,12,4c-5,7-1,11,7,9c0,2,1,5,1,7c-4,0-8,1-12,2c-3-6-5-16-12-18Z"],
      ["#69271a", "M165,179c-1,0-2-1-3-1c0-1,1-3,1-4c17,2,19,4,7,20c-1,0-1,0-5-2c0-4-2-9,0-13Z"],
      ["#23491d", "M155,62c4,3,6,7,9,11c-2,2-12,14-16,6c-1-2,1-10,1-12c1,0,2,0,3,0c1-2,2-4,3-5Z"],
      ["#763f1b", "M194,247c-5,2-8,5-12,9c-18-8,2-28,12-9Z"],
      ["#f2c93c", "M116,138c-3-4-5-8-5-13c0-2,2-3,3-4c10-8,18,17,2,17Z"],
      ["#30511c", "M198,267c0-7,6-6,10-12c15,1,9,22-10,12Z"],
      ["#cfa430", "M245,207c3,2,7,3,10,5c-3,9-1,16-6,24c-2-1-3-2-5-3c0-3,0-3,2-21c-1,0-1-1-2-1c0-1,1-3,1-4Z"],
      ["#938d65", "M252,265c-9,6-11,7-22,5c-2-7,4-6,8-9c7-5,9-3,14,4Z"],
      ["#70892c", "M269,182c-2-12,0-23,15-15c-1,10-7,6-10,14c-2,0-3,1-5,1Z"],
      ["#fadc72", "M244,153c-3-2-6-2-7-6c-3-24,27-6,7,6Z"],
      ["#faf1c4", "M111,208c4-1,10-4,14-4c2,6,3,10,0,16c-10-1-13-1-14-12Z"],
      ["#faf0c3", "M201,109c-4-1-7-3-7-8c0-13,18-8,14,2c-1,2-5,5-7,6Z"],
      ["#e6b02a", "M94,196c-5-1-9-4-14-6c-1-15,25-10,14,6Z"],
      ["#faf1c4", "M243,48c-3,0-7,0-9-3c-9-13,17-19,13-4c-1,2-3,5-4,7Z"],
      ["#763f1b", "M158,251c-2,5-5,15-11,9c-2-1-4-3-4-4c0-2,1-5,2-6c4-9,9-5,13,1Z"],
      ["#e6b02a", "M144,157c3,11-11,14-18,6c1-2,2-4,3-6c5,0,10,0,15,0Z"],
      ["#f9da70", "M289,233c1-4,4-7,7-10c5,3,11,7,6,13c-2,3-4,1-5,5c-1,0-1,0-2,0c0-1,0-1-1-5c-1,0-2-1-3-1c0-1,0-1,0-2c-1,0-1,0-2,0Z"],
      ["#eddaac", "M207,75c2,3,5,19,0,21c-2,0-7-2-9-3c-2,3-4,6-6,9c-3-3-1-11,1-14c11,7,15-4,14-13Z"],
      ["#7e5a32", "M234,98c0-2,2-10,3-11c2-2,5-1,6,1c7,4,8,6,7,14c-4,0-6-1-8-5c-3,0-5,1-8,1Z"],
      ["#361c09", "M58,120c0,2-1,4-1,6c-2,0-11,2-12,2c-1,0-3-4-4-5c-4-12,13-4,17-3Z"],
      ["#eddaac", "M195,59c1-8,12-6,18-4c1,6,0,8-5,12c-4-5-7-7-13-8Z"],
      ["#fae5bd", "M232,59c1-6,3-10-3-13c1-1,2-2,3-3c5,2,5,4,11,4c1-2,2-5,4-7c5,8-7,18-15,19Z"],
      ["#39371a", "M247,106c0-1,1-3,1-4c1,0,1,0,2,0c0-3-2-11,0-13c5-5,21,13-3,17Z"],
      ["#5d0d0a", "M323,180c2,5,5,10,4,16c0,2,0,4-2,5c-4,3-8,1-9-3c0-4,4-6,5-10c0-2-1-5-1-7c0-1,2-1,3-1Z"],
      ["#770a10", "M234,13c0-1,1-6,2-6c2-1,13,2,14,4c1,2-2,8-4,9c-4,1-9-4-12-7Z"],
      ["#8e855e", "M28,266c-3,9-20,7-17-5c0-1,1-4,2-4c6-3,8,9,15,9Z"],
      ["#632214", "M202,44c-8-3-10-25,5-15c-2,11-2,11-5,15Z"],
      ["#faecc1", "M160,268c-4-1-7-3-11-4c0-1,1-2,1-3c8-1,3-12,14-9c0,7-3,10-4,16Z"],
      ["#22481c", "M189,162c-2,1-6,4-8,3c-6-2-8-21,3-13c4,2,6,5,5,10Z"],
      ["#770a10", "M94,83c-3,9-8,0-13,2c-1,1-3,3-4,4c-4,3-12,1-16,0c0-1,1-3,1-3c0,0,20-5,21-5c4,0,8,1,11,2Z"],
      ["#faf1c4", "M194,49c-3-1-10-4-10-8c2-11,23-5,10,8Z"],
      ["#750a0f", "M127,61c3-6,6-8,13-8c1,8,1,8-1,13c-2,0-5,0-7,0c-1-3-2-4-5-5Z"],
      ["#f9deba", "M122,245c4-2,21-1,25,1c-3,6-2,9-9,10c-6-13-9-3-16-11Z"],
      ["#fde6a0", "M69,206c6,5,12,8,7,16c-9-1-9-4-11-12c1-1,3-3,4-4Z"],
      ["#7b9c4e", "M308,210c-1,0-1,0-2,0c-1,2-3,6-6,5c-4-2-5-21,5-14c3,2,3,5,3,9Z"],
      ["#770a10", "M0,227c5,1,6-1,8-5c8,0,4,11,2,15c-3,0-7-1-10-1c0-3,0-6,0-9Z"],
      ["#4c5f28", "M57,126c0-5-1-7,1-12c1,0,10,1,10,1c3,3,3,8,2,11c-5-1-8-1-13,0Z"],
      ["#34531e", "M112,208c-11,4-7-8-8-14c-1-3-2-5-2-9c1,0,1,0,2,0c1,1,1,3,2,4c3,0,5,0,8,0c1,1,1,3,2,4c-7,7-11,2-4,15Z"],
      ["#faf1c4", "M198,266c-3,0-7,0-10,0c-7-1-3-18,8-7c3,2,3,3,2,7Z"],
      ["#816239", "M33,214c10,0,13-1,14,10c-8,6-12-3-14-10Z"],
      ["#cda22e", "M48,147c11,1,19-8,10,12c-5-1-7-5-11-8c0-1,1-3,1-4Z"],
      ["#a32615", "M149,244c18-11,22,11,10,8c-4-1-6-6-10-8Z"],
      ["#816239", "M55,224c-2-6,4-18,11-12c1,0,2,5,2,6c-4,4-7,6-13,6Z"],
      ["#3f452a", "M269,91c-2,4-1,8-1,12c-5,2-6,2-10,0c0-4,1-7,1-11c6-2,6-2,10-1Z"],
      ["#1c390f", "M27,228c4,1,8,1,12,3c1,14-19,7-12-3Z"],
      ["#514f24", "M112,103c5-1,14,5,14,10c-13,4-14,2-14-10Z"],
      ["#a12816", "M196,248c-3,0-5-4-7-7c1-1,1-3,2-4c18-1,10,13,5,13c0-1,0-1,0-2Z"],
      ["#770a10", "M326,156c-4,4-11,4-13-2c0-1,2-10,3-11c6,2,7,8,10,13Z"],
      ["#e8c155", "M258,128c7-4,10,7,11,12c-2,2-5,3-7,5c-5-5-1-11-4-17Z"],
      ["#255533", "M82,233c-1,8-8,11-15,6c0-2,1-3,1-5c9-4,9-4,14-1Z"],
      ["#393518", "M238,56c1,0,5-5,6-5c7,0,9,9,6,14c-6-1-9-4-12-9Z"],
      ["#fbfbf5", "M36,223c-2,2-4,3-6,5c-13-6-1-16,4-12c1,1,2,6,2,7Z"],
      ["#e8c155", "M255,252c-2,0-3-1-5-1c-1-4-2-7-2-11c3-1,6-4,9-2c0,5,0,9-2,14Z"],
      ["#be2b23", "M156,213c0,4-1,7-5,8c-12,3-10-18,5-8Z"],
      ["#22481c", "M254,89c2-6,6-11,12-9c0,3,0,7,0,10c-5,3-7,2-12-1Z"],
      ["#361605", "M53,200c-1,1-4,4-5,4c-8,1-13-15,3-11c1,2,1,5,2,7Z"],
      ["#f2e6b9", "M100,258c-1,0-2-1-3-1c0-1,0-1,0-2c-1-1-3-1-4-2c1-5-1-12,6-11c3,0,4,2,5,4c-3,4-4,7-4,12Z"],
      ["#eddaac", "M73,223c-3,2-5,4-7,7c-6,0-9,0-10-6c7-4,11-7,17-1Z"],
      ["#40472d", "M262,109c4,1,8,2,8,7c1,11-19,4-8-7Z"],
      ["#faf1c4", "M93,239c-5-5-5-5-5-10c9-5,11-4,11,7c-2,1-4,2-6,3Z"],
      ["#1c390f", "M224,93c7,1,7,1,10,3c-1,9-6,10-13,4c2-5,2-5,3-7Z"],
      ["#1c390f", "M221,68c-3,7-6,7-12,3c1-10,6-12,12-3Z"],
      ["#30511c", "M239,134c-1-7,5-14,12-14c1,2,3,5,4,7c-6,2-11,4-16,7Z"],
      ["#2b5224", "M54,243c5,2,9,3,14,5c2-4,2-4,6-5c1,2,1,3,2,5c-3,3-18,5-21,1c-1-1-1-4-1-6Z"],
      ["#40472d", "M274,84c-7-12,1-18,9-6c-2,4-5,5-9,6Z"],
      ["#a32615", "M205,211c-4-7-3-9,4-13c8,7,4,9-4,13Z"],
      ["#f5d1b2", "M167,31c0-1,0-4,0-4c4-7,18,0,19,7c-7-1-12-5-19-3Z"],
      ["#6f802b", "M290,173c-1-15,26-8,8,2c-2,1-6-1-8-2Z"],
      ["#40472d", "M155,63c-4,7-9,4-15,0c2-13,9-4,15,0Z"],
      ["#a09a72", "M197,75c-1,0-1,0-2,0c-1,3,0,4-3,5c-2-1-3-3-5-4c2-3,3-8,6-11c1,1,3,1,4,2c0,3,0,5,0,8Z"],
      ["#514423", "M187,46c4,1,7,3,10,5c0,2-1,3-1,5c-4,1-8,0-12-2c0-4,0-5,3-8Z"],
      ["#23451b", "M139,93c5,0,6-4,7-8c2,0,4,0,6,0c2,5,0,7-3,11c-2-1-5-1-7-2c0,1,0,1,0,2c-1,0-1,0-2,0c0-1-1-2-1-3Zm10,3c1,1,3,2,4,3c0,1-1,2-1,3c-2-2-3-3-3-6Z"],
      ["#760a0f", "M286,64c5,3,4,10,1,14c-3,0-5-1-7-3c-5-5,4-6,6-11Z"],
      ["#faceb5", "M178,17c-20,1-17,14-25,17c1-10,15-27,25-17Z"],
      ["#cfa430", "M120,137c1-2,3-3,4-5c1,0,1,0,9,2c0,2,1,3,1,5c-1,0-1,0-9,3c-2-2-3-3-5-5Z"],
      ["#393518", "M125,90c-5-6-5-6-5-8c13-7,18,5,5,8Z"],
      ["#faf1c4", "M217,219c-3-1-6-1-6-5c-1-9,20-7,6,5Z"],
      ["#e6b02a", "M71,203c-3,0-5,0-7-2c-1-1-1-2-1-4c2-9,17-3,8,6Z"],
      ["#51622c", "M214,265c0,1-1,3-1,4c-6,1-9,1-15-2c0-4,1-6,5-7c4,4,5,6,11,5Z"],
      ["#fadc72", "M88,181c-1,0-4,1-5,1c-5-1-5-14-2-17c6,2,4,11,7,16Z"],
      ["#f3dfb4", "M118,271c-11-3-1-9,2-14c1,0,3,1,4,1c0,2-1,4-1,6c-4,1-4,3-5,7Z"],
      ["#443119", "M8,249c3-8,5-7,12-5c1,7-1,9-8,8c0-1,0-1,0-2c-1,0-3-1-4-1Z"],
      ["#af852c", "M237,235c6-2,10-3,13,4c-5,5-6,4-12,2c0-2-1-4-1-6Z"],
      ["#5a1811", "M271,119c0,3,0,7,0,10c-7,1-7,1-10-1c0-2,1-5,1-7c3,0,6-2,9-2Z"],
      ["#40472d", "M20,244c1,0,2,0,3,0c3,12-10,21-10,8c5-1,6-3,7-8Z"],
      ["#698228", "M235,159c-1-21,16,0,7,1c-3,1-5,1-7-1Z"],
      ["#22481c", "M104,130c-3,2-5,4-9,1c-7-6,10-16,9-1Z"],
      ["#e2ae2a", "M245,207c3,2,7,3,10,5c-1,3-3,6-4,9c-2,0-3-1-5-1c0-3,0-5,0-8c-1,0-1-1-2-1c0-1,1-3,1-4Z"],
      ["#e1b94b", "M105,121c1-3,3-6,5-9c8,3,7,6,2,12c-1,0-3-1-4-1c0-1,0-1,0-2c-1,0-2,0-3,0Z"],
      ["#1c390f", "M245,64c-3,0-5,0-6,3c-1,0-4,0-5,0c-4-2-1-14,8-8c2,1,3,2,3,5Z"],
      ["#3e4429", "M271,66c0,1,0,2,0,3c-6,0-6,0-9-2c0-1,1-3,1-4c2,0,5,1,7,1c0-2,1-3,1-5c4,1,5,1,6,5c-2,2-3,2-6,2Z"],
      ["#770a10", "M277,53c-7,0-9,3-15,4c0-1-1-5-1-6c2-6,14-1,16,2Z"],
      ["#22481c", "M113,103c-4-2-7-3-11-4c1-5,1-5,3-7c5,0,5,0,8,3c0,3,0,5,0,8Z"],
      ["#fae5bd", "M25,224c-1,0-1,0-2,0c-1-1-2-6-2-7c2-8,9-10,13-3c-2,2-5,3-8,4c0,2-1,4-1,6Z"],
      ["#fae1bb", "M190,155c3,4,6,8,10,12c-11,7-14-4-10-12Z"],
      ["#e3bb4d", "M305,228c-9,0-8-7-5-13c1,0,2,0,3,0c1,5,2,8,2,13Z"],
      ["#f39e83", "M179,229c-12-18,22-7,0,0Z"],
      ["#70892c", "M313,177c3,9-8,12-8,4c0-6,4-4,8-4Z"],
      ["#8d865f", "M313,169c17,2,6,20,1,10c-1-2,0-7-1-10Z"],
      ["#5c2b1d", "M46,212c0-6,4-8,8-11c1,1,2,2,3,3c-1,3-3,5-4,8c-2,0-5,0-7,0Z"],
      ["#590e0a", "M54,200c-1,4-4,6-7,8c-4-2-7-4-10-6c0-1,1-3,1-4c3,1,5,3,8,5c3-1,5-2,8-3Z"],
      ["#f2c83c", "M252,228c1,0,1,0,5,2c1,6-1,10-8,8c1-7,1-7,3-10Z"],
      ["#f4bc40", "M145,174c-6,0-11,2-11-6c6-3,11-1,11,6Z"],
      ["#fae0bb", "M125,210c-5,0-7,0-10,4c-1,0-2-1-3-1c0-1,0-1-1-5c4-1,10-4,14-4c0,2,0,4,0,6Z"],
      ["#d2c499", "M129,177c-1,3-3,7-4,10c-6-2-6-6-6-11c3,0,7,1,10,1Z"],
      ["#770a10", "M271,121c-1-3-3-8-1-10c8,2,13,10,1,10Z"],
      ["#274c1f", "M93,240c1,0,1,1,2,1c0,6,2,11-5,13c-5-5-1-9,3-14Z"],
      ["#5f7722", "M69,120c-4,0-8,0-12,0c-1-3,0-3,1-6c3,0,7,1,10,1c0,2,1,3,1,5Z"],
      ["#70892c", "M248,180c-6-3-8-6-6-13c7,1,6,7,6,13Z"],
      ["#5d3922", "M229,46c-1-3-2-6-5-7c0-1,0-1,0-2c3-2,6-1,10-1c0,5,0,7-5,10Z"],
      ["#4c5f28", "M237,87c0-2-1-5-1-7c6-4,6-4,8-4c0,7,1,10-7,11Z"],
      ["#f7c0a5", "M155,257c2-6,3-6,9-5c0,5,1,6-3,9c-2-1-4-3-6-4Z"],
      ["#f7bea4", "M137,224c0-3-1-6-1-9c1,0,6-1,7,0c2,1,3,6,1,7c-1,1-6,2-7,2Z"],
      ["#5c2b1d", "M270,112c-5-1-8-2-9-7c4-2,6-3,10,0c0,2-1,5-1,7Z"],
      ["#473718", "M155,172c3,0,5,1,8,1c0,6-3,9-9,7c0-3,1-5,1-8Z"],
      ["#e6b02a", "M57,176c-2-4-2-6-2-10c6,0,6,0,8,1c0,5-2,6-6,9Z"],
      ["#f2c93c", "M55,166c0,1,1,4,1,5c0,1-2,2-3,3c-8,4-7-11,2-8Z"],
      ["#70892c", "M296,184c-5,2-11,1-13-5c5-2,11,0,13,5Z"],
      ["#fce5a0", "M59,203c1,3,2,5,3,8c-2,2-9,6-9,0c0-2,3-6,4-8c1,0,1,0,2,0Z"],
      ["#f6bc3e", "M248,176c3,0,7,1,10,1c0,2,1,3,1,5c-4,1-7,1-11,0c0-2,0-4,0-6Z"],
      ["#e8c155", "M149,124c1,1,2,2,3,3c-2,5-5,7-7,12c-1,0-2-1-3-1c1-6,6-8,7-14Z"],
      ["#fadc72", "M96,166c-6-2-9-2-7-9c7,1,9,2,7,9Z"],
      ["#efc643", "M102,182c0,6,1,12-7,9c0-5,1-9,7-9Z"],
    ],
  },
};

const LETTERING = {
  title: {
    x: 122, y: 466, k: 8,
    p: [
      ["", "M1069,28c-47-1-89,25-101,72c-4,17,1,38,7,53c2,5,6,9,7,13c1,2,1,5-1,7c-1,0-1,0-1,1c-5,2-11-1-15-1c-33,3-58,3-86,22c-10,6-14,15-17,26c-3,10,0,18,1,28c0,2,1,4,1,5c16,52,104,59,118,94c16,39-25,60-58,47c-4-1-7-2-7-7c0-6,6-14,8-20c1-4-1-7-2-11c-6-16-19-25-36-19c-10,3-14,8-19,17c-4,9,1,24,8,30c3,2,5,5,8,7c30,20,66,22,101,11c5-2,11-1,17-3c5-2,10-6,15-8c12-6,24-23,24-37c0-10,0-21-4-30c-2-4-6-8-9-11c-7-9-15-18-26-24c-24-14-78-31-85-60c-2-5,0-7,0-12c2-23,15-28,36-32c7-1,19-2,25,1c2,1,7,2,8,5c4,8-21,36,8,50c5,2,10,5,16,5c8,0,15-6,21-11c10-10,6-27-2-37c-5-7-14-11-19-18c-31-42-40-72-6-116c16-21,44-29,69-26c9,1,16,0,24,3c28,8,41,34,24,60c-4,7-10,17-17,22c-10,6-19,12-29,17c-12,7-20,11-33,13c-7,1-15,1-14,10c3,17,35-2,38,18c1,9,0,19-1,28c0,29,0,58,0,87c0,15-1,32,0,47c1,8,5,22,9,29c9,16,20,23,35,31c13,7,33,7,47,3c11-4,23-9,29-20c5-10,9-19,6-30c-16-52-104-20-68,20c4,6,10,7,17,7c30-1,23-26,31-32c5,2,7,8,7,13c0,46-85,51-75-22c3-26,24-42,27-57c0-5-1-12-1-18c0-20-3-73,2-90c0,0,0,0,0,0c5-12,33-1,35-11c4-19-27-4-32-14c-2-5,7-23,9-29c9-47,0-87-53-95c-7-1-14-2-21-2c0,0,0,1,0,1Z"],
      ["", "M194,65c-31-1-58,13-82,32C48,150,37,244,69,319c3,8,10,19,15,27c2,2,5,4,6,6c14,23,41,41,67,49c33,11,54,11,86-3c16-7,41-30,41-49c-7,0-14,8-20,12c-20,13-45,22-69,15c-16-5-26-14-38-26c-56-57-47-156-15-223c6-11,10-20,19-29c6-6,11-13,18-18c3-2,6-2,8-3c16-6,23-6,39-1c7,2,12,2,18,6c29,18,30,72,8,66c6-42-48-49-51-11c-1,12,5,21,15,28c11,7,14,7,26,5c36-6,48-45,30-75c-3-4-8-12-12-15c-21-14-42-16-66-16c0,0,0,1,0,1Z"],
      ["", "M3191,64c0,0,0,1,0,1c-6,1-8,3-13,5c-9,4-19,7-29,8c-12,1-33-2-43,3c-1,1-2,1-3,2c-10,11,10,16,16,20c0,0,1,1,1,1c2,2,5,9,5,12c2,27,2,257-3,269c-2,7-22,15-14,23c2,3,82,3,92,2c13,0,7-11,1-16c-6-4-9-7-11-13c-2-9,0-24,0-34c0-33,0-66,0-99c0-33,0-66,0-99c0-15-2-32,0-47c1-9,12-24,10-32c0-1-1-1-1-2c-1-4-5-4-8-4Z"],
      ["", "M306,402c0,11,29,7,37,7c2,0,5,0,7,0c15,0,30,1,45,1c29,0-3-20-6-29c-3-10,0-35,0-47c0-16-2-99,1-108c6-17,40-27,56-20c10,5,17,17,20,28c3,12,4,133,1,146c-2,11-18,16-17,24c1,7,12,5,17,5c19,0,38,0,58,0c6,0,12,2,18,1c3-1,7-3,7-6c0-5-15-14-18-25c-2-9,0-23,0-32c0-22,0-44,0-66c0-14,2-32,0-46c-5-33-31-58-66-60c-23-1-36,0-55,12c-5,3-9,8-14,10c-3,2-6,0-8-3c-3-4,0-13,0-18c-2-20,0-38,0-58c0-4-1-8-1-13c0-6,2-12,5-18c2-5,12-18,2-22c0,0-2,0-2,0c-6,0-19,8-26,10c-8,2-18,4-26,4c-10,0-21-2-30,1c-2,0-7,2-8,4c-6,10,8,15,13,18c6,3,8,8,9,14c1,12-1,23-1,34c-1,11,0,22,0,33c0,5,1,9,1,14c0,11-1,21-1,32c0,31,0,61,0,92c0,17,3,43-1,60c-2,10-11,14-17,21Z"],
      ["", "M3068,408c4-12-8-11-13-17c-3-5-5-12-6-18c0-5,1-9,1-14c-3-36,0-73,0-109c-1-44,0-89,0-133c0-7,0-14,1-21c2-9,19-35-3-31c-6,1-11,6-17,8c-2,1-5,0-7,1c-6,2-11,4-17,4c-7,1-43,0-46,6c-4,9,11,16,17,20c3,2,6,7,6,11c2,17,0,36,0,53c0,37,0,74,0,111c0,20,0,40,0,60c0,15,1,27,0,42c-2,11-27,20-17,28c3,3,94,2,101-1Z"],
      ["", "M674,204c-5-8,4-22-6-28c-3-1-12,2-14,4c-17,13-54,5-67,11c-2,1-3,2-4,3c-8,10,18,18,21,29c1,5-1,9-1,14c2,26,1,53,1,79c0,18,4,52-2,68c-3,7-25,20-13,26c3,1,86,1,93,0c0,0,3-1,4-2c6-8-14-18-16-26c-3-11-1-27-1-39c0-18-1-36,1-54c3-32,15-62,26-92c4-11,23-55,33-58c4-1,7,4,9,7c5,6,7,12,14,17c11,7,35,4,43-6c8-8,11-22,8-33c-1-2-2-8-4-10c-7-10-23-20-35-15c-7,3-14,3-20,7c-23,12-39,36-50,59c-2,4-6,8-7,13c-2,7-8,22-13,26Z"],
      ["", "M2145,106c-6,2-10,9-12,14c-11,34,26,63,55,39c6-5,7-9,9-16c11-30-28-61-52-37Z"],
      ["", "M3293,98c0,0,0,1,0,1c-14,2-23,10-28,23c-7,20,6,44,29,46c18,1,37-15,37-34c0-22-16-36-38-36Z"],
      ["", "M3475,199c1-8,9-25-6-23c-13,2-23,11-36,12c-14,2-38-3-50,5c-1,1-2,1-3,2c-5,10,16,17,20,24c6,10,3,35,3,47c0,23,4,101-2,118c-3,8-19,14-18,21c1,9,60,5,69,5c7,0,27,2,32-3c6-6-12-16-15-24c-2-8,0-114-1-134c0-3,2-8,3-11c5-11,15-23,26-28c20-11,36-1,42,20c5,14,2,34,2,49c0,56-7,145,15,195c8,19,18,36,34,49c15,12,42,23,61,27c49,10,125,4,171-14c17-6,36-21,47-35c12-17,16-34,10-54c-12-39-46-57-85-61c-9-1-18,0-28-1c-7-1-14,0-21,0c-14,0-29-2-43-5c-4-1-8-2-12-4c-8-4-23-12-15-24c1-1,4-4,6-5c6-2,22,6,28,8c43,14,92-2,124-31c16-14,28-31,29-54c1-30-17-40-20-59c16,0,28,0,39-14c8-9,7-16,6-28c-2-27-40-34-60-25c-9,5-22,12-28,21c-2,4-6,13-11,14c-7,1-13-3-19-4c-20-2-40-2-59,3c-37,8-83,45-84,85c0,11,4,31,10,41c5,7,25,23,25,30c0,2-1,6-3,7c-5,3-11,5-16,9c-16,14-19,31-12,50c2,4,3,8,6,12c23,24,73,25,104,27c8,0,18-1,25,1c30,8,55,35,34,65c-14,21-29,28-53,34c-10,3-22,6-33,5c-16-1-35-4-49-11c-11-6-25-18-31-28c-36-53-27-159-27-222c0-21,2-43-4-64c-4-16-18-36-35-41c-28-8-51-5-74,11c-6,4-10,9-18,10Zm379-43c-3,4-8,4-11,7c-13,9-14,22-11,36c-5,3-8,1-12-2c-5-3-12-7-14-12c-7-16,35-45,48-29Zm-74,80c5,5,11,26,12,33c3,17,8,40,1,56c-3,7-11,14-17,17c-14,7-31,5-42-6c-4-4-6-8-9-12c-7-7-13-16-16-24c-9-20-21-56-18-77c2-15,7-25,20-32c23-11,41,1,54,20c6,8,12,15,15,25Z"],
      ["", "M1901,174c-28,0-64,7-83,30c-9,11-9,19-9,33c0,8,3,15,6,22c25,56,140,58,116,120c-4,9-13,15-22,18c-9,1-41,3-44-9c-1-5,11-15,8-30c-4-17-21-26-37-21c-8,2-16,10-20,18c-2,6-1,11,1,17c8,27,49,38,74,38c32,0,70-8,91-33c9-10,9-22,8-34c-5-71-141-70-123-129c3-10,5-18,14-23c11-6,26-6,37-4c5,0,15,1,17,6c4,6-6,15-7,21c-2,14,10,29,23,33c8,2,14-1,20-5c16-10,21-23,10-40c-19-25-51-29-80-29c0,0,0,1,0,1Z"],
      ["", "M1312,406c-1-5-3-9-8-11c-4-3-8-8-9-13c-2-9-1-138,1-146c4-13,14-22,24-28c10-6,21-3,29,5c5,5,10,15,11,22c3,15,0,43,0,60c0,5,1,10,1,15c0,14,4,75-7,82c-5,2-15,8-13,14c2,5,30,4,37,3c11-2,57,5,64-1c2-1,1-9-1-10c-7-6-15-9-17-19c-2-14,0-33,0-48c0-27-2-55,0-81c0-5,2-11,3-15c4-12,15-25,26-28c9-3,13-4,22,2c6,4,11,13,13,21c3,12,4,140,2,151c-3,10-19,20-19,22c0,2,1,4,2,6c2,2,67,1,75,1c6,0,37,3,23-11c-3-5-9-7-12-11c-7-10-4-36-4-48c0-34,7-122-16-147c-24-25-70-25-96-4c-5,5-14,19-20,21c-6,2-16-25-36-32c-14-5-41-6-54,0c-6,3-17,11-22,11c-9,0-4-11-11-13c-6-1-30,12-42,13c-11,1-43-4-49,7c-2,3-1,5,1,7c6,10,17,8,21,23c2,9,1,138-1,152c-1,5-3,9-6,13c-3,3-12,7-13,11c-1,4,2,7,5,8c5,1,42-2,51-1c9,1,39,3,45-3Z"],
      ["", "M1671,175c-12,0-28,1-39,7c-12,7-23,15-30,26c-14,22-11,58,19,62c7,1,16-4,21-8c15-13,11-34-4-45c-6-5-16-3-16-12c0-6,13-12,18-14c13-7,31-7,45-3c9,3,15,13,17,22c3,10,4,54-3,61c-8,9-26,7-37,10c-20,5-45,13-61,27c-18,17-29,50-15,73c4,9,16,17,24,21c16,9,34,9,51,3c10-3,22-13,29-21c2-3,4-8,7-10c1-1,3-2,4-2c2,0,5,1,6,3c3,4,4,10,7,15c7,15,24,23,40,19c13-4,31-12,35-26c3-8-10-12-14-18c-3-4-8-19-8-24c-2-45,13-113-21-149c-4-4-9-5-13-8c-3-2-7-5-10-6c-16-6-36-4-52-4c0,0,0,1,0,1Zm24,182c-13,9-27,10-41,3c-3-2-4-4-6-7c-20-29,37-67,50-60c6,3,3,17,3,22c0,9,3,19,0,29c-1,5-4,8-6,13Z"],
      ["", "M2404,380c4-12,11-19,11-33c-1-74-156-76-124-142c6-11,18-17,29-19c8-1,33-1,38,6c1,1,1,4,1,6c-2,4-5,7-7,11c-7,16,8,36,24,38c5,1,12,0,16-3c10-5,18-15,17-25c-1-18-12-23-24-32c-31-24-109-15-138,10c-11,10-17,26-15,41c2,11,4,22,10,32c9,12,30,26,44,33c26,14,77,28,70,67c-2,11-6,18-17,24c-8,4-47,7-51-5c-1-4,7-14,8-19c7-32-37-47-54-19c-4,6-4,12-3,19c1,1,1,1,1,1c1,5,3,7,5,12c0,1,1,2,2,3c29,24,55,26,90,21c16-2,30-4,44-11c9-4,15-11,23-16Z"],
      ["", "M2699,245c-4-9-5-16-13-22c-14-11-35-2-41,13c-6,17,12,37,27,39c11,2,24-2,33-9c13-11,18-30,14-44c-1-3,0-6-1-9c-5-15-18-30-33-36c-13-6-35-3-49-1c-59,8-104,52-105,113c0,9,2,19,3,28c3,16,9,28,19,42c2,3,2,6,5,9c31,35,116,64,150,20c3-5,7-9,5-15c-9,0-25,13-37,15c-32,7-68-28-74-58c-3-10-6-20-7-31c-3-38,13-89,46-108c15-9,28-8,42,1c14,9,20,19,23,36c1,6,0,15-7,17Z"],
      ["", "M2787,210c-9-21,50-32,68-19c2,2,5,4,6,6c7,13,12,69-2,78c-5,3-15,1-21,3c-23,7-52,11-71,28c-3,3-5,7-8,10c-8,9-13,17-15,29c-5,32,12,50,40,61c8,3,20,6,29,3c12-3,29-12,38-21c3-4,6-9,10-13c2-2,6-5,9-2c5,5,3,12,6,17c16,22,44,26,65,8c8-7,17-17,6-26c-3-2-7-3-9-6c-3-5-3-13-5-18c-4-12-2-26-2-38c0-49,9-120-52-134c-10-3-22-2-32-2c-24,0-55,3-72,22c-6,7-14,19-16,28c-12,42,42,63,54,28c1-6,3-8,2-14c-2-9-8-18-16-24c-4-2-8-2-12-4Zm27,110c6-7,41-38,49-24c4,7,1,13,1,20c3,29,1,54-36,48c-18-3-22-19-19-34c1-4,4-7,5-10Z"],
      ["", "M2113,402c0,3,1,7,4,8c6,2,57,0,68,0c1,0,2,0,3,0c1,0,2,0,3,0c6,0,22,2,25-5c2-7-14-13-16-21c-4-18-2-37-2-56c0-24,0-48,0-73c0-12-1-24,0-36c1-5,1-12,2-16c3-7,9-13,9-19c0-2,0-3-1-5c-1-2-2-3-4-4c0,0-1,0-1,0c-10-1-19,8-29,10c-7,2-15,4-22,4c-12,1-26-3-37,3c-2,1-4,3-5,6c-2,10,21,12,24,30c1,7-2,152-3,155c-2,8-13,13-18,19Z"],
      ["", "M3246,402c0,12,11,8,19,8c19,0,39,0,58,0c5,0,9,1,14,1c2,0,9-1,10-3c6-9-15-15-17-32c-1-11,0-22,0-33c0-22,0-45,0-67c0-23-3-50,3-72c2-8,13-21,4-28c-1,0-1,0-1,0c0-1-1-1-1-1c-4-2-7,2-11,4c-12,5-29,9-42,10c-10,1-24-3-33,2c-1,1-5,4-6,5c-5,11,19,13,22,29c2,11,1,149-1,157c-3,9-12,13-18,20Z"],
      ["", "M726,402c0,3,1,6,4,8c6,3,63,0,75,0c4,0,22,2,24-4c1-4-3-9-7-11c-15-9-10-21-11-35c0-10-1-20-1-30c0-6,1-11,1-17c0-8-1-16-1-25c0-12,1-24,1-36c0-10-2-30-1-39c1-4,2-10,3-14c2-5,10-11,7-18c-1-2-3-4-5-5c-7-3-30,11-40,12c-12,1-42-3-50,5c-8,7,5,16,10,19c5,3,9,7,10,13c2,10,1,148-1,157c-2,10-12,13-18,20Z"],
    ],
  },
};

const IMG = {
  santa: SANTA_FACE,
};
