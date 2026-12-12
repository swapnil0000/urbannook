import { useMemo } from 'react';
import { useSiteCampaign } from '../../hooks/useSiteCampaign';

// Deterministic spread so SSR/hydration and re-renders never reshuffle flakes.
const FLAKES = 28;
const flake = (i) => {
  const r = (n) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    left: `${Math.round(r(1) * 100)}%`,
    size: 3 + Math.round(r(2) * 4),
    dur: 9 + Math.round(r(3) * 9),
    delay: -Math.round(r(4) * 18),
    sx: Math.round(r(5) * 60 - 30),
  };
};

/**
 * Light CSS-only snowfall for the Christmas theme: transform-only, no canvas,
 * off for reduced-motion, and on phones only where the admin allowed "heavy"
 * effects. Sits above the page but never intercepts a tap.
 */
const FestiveSnow = () => {
  const { themeKey, can } = useSiteCampaign();
  const flakes = useMemo(() => Array.from({ length: FLAKES }, (_, i) => flake(i)), []);
  if (themeKey !== 'christmas' || !can('sparkles', { heavy: true })) return null;
  return (
    <div className="un-snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="un-snowflake"
          style={{ left: f.left, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, '--sx': `${f.sx}px` }}
        />
      ))}
    </div>
  );
};

export default FestiveSnow;
