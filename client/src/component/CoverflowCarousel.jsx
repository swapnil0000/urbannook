import { useEffect, useRef, useState } from 'react';

const onImgErr = (e) => { e.currentTarget.src = '/assets/logo.webp'; };

/** 3D curved coverflow carousel - ported from the reference: cards on a curved
 *  plane, center flat & forward, sides angled/blurred, auto-scrolls right→left,
 *  pauses on hover, click a card to focus it. Responsive (sizes scale to width). */
const CoverflowCarousel = ({ images, aspect = 0.74 }) => {
  const N = images.length;
  const [active, setActive] = useState(Math.min(2, Math.max(N - 1, 0)));
  const [paused, setPaused] = useState(false);
  const stageRef = useRef(null);
  const [stageW, setStageW] = useState(360);

  useEffect(() => {
    const measure = () => { if (stageRef.current) setStageW(stageRef.current.offsetWidth); };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  useEffect(() => {
    if (N <= 1 || paused) return undefined;
    const id = setInterval(() => setActive((a) => (a + 1) % N), 3000);
    return () => clearInterval(id);
  }, [N, paused]);

  const cardW = Math.min(stageW * 0.74, 380);
  const cardH = cardW * aspect;        // default ~4:3 (reference 380×280); pass 1 for square product shots
  const shift = Math.min(stageW * 0.5, 280);

  return (
    <div
      ref={stageRef}
      className="relative w-full flex items-center justify-center select-none"
      style={{ perspective: '1500px', height: cardH + 56 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative" style={{ transformStyle: 'preserve-3d', width: cardW, height: cardH }}>
        {images.map((src, i) => {
          let offset = i - active;
          if (offset < -Math.floor(N / 2)) offset += N;
          if (offset > Math.floor(N / 2)) offset -= N;
          const abs = Math.abs(offset);
          return (
            <div
              key={i}
              onClick={() => setActive(i)}
              className="absolute inset-0 overflow-hidden border border-white/10 shadow-2xl bg-ink cursor-pointer"
              style={{
                transform: `translateX(${offset * shift}px) translateZ(${-abs * 140}px) rotateY(${-offset * 15}deg) scale(${abs === 0 ? 1.05 : 1 - abs * 0.1})`,
                opacity: abs === 0 ? 1 : abs === 1 ? 0.8 : 0.4,
                filter: abs === 0 ? 'none' : 'blur(1px) brightness(0.85)',
                zIndex: 10 - abs,
                display: abs <= 2 ? 'block' : 'none',
                transition: 'transform 0.7s cubic-bezier(0.25,1,0.5,1), opacity 0.7s ease, filter 0.7s ease',
              }}
            >
              <img src={src} alt="" loading="lazy" className="w-full h-full object-cover pointer-events-none" onError={onImgErr} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CoverflowCarousel;
