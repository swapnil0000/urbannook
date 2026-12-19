/**
 * The flying Santa (the same sleigh picture the offer and checkout flights use) trotting beside the
 * "Christmas Offers" heading, with a "Ho ho ho!" bubble. The picture is a 12-frame strip, so stepping through it
 * makes the reindeer run. Decorative: the heading already says everything. For people who asked for less motion
 * it stands still on the first frame.
 */
const SantaGreeting = ({ className = '' }) => (
  <div className={`relative shrink-0 ${className}`} aria-hidden="true">
    <style>{`
      @keyframes xm-trot { to { background-position: 0 100%; } }
      @keyframes xm-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
      .xm-sleigh { aspect-ratio: 600 / 280; background: url(/christmas/assets/santa-flight.webp) 0 0 / 100% 1200% no-repeat; animation: xm-trot 0.95s steps(11) infinite, xm-bob 1.9s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .xm-sleigh { animation: none; } }
    `}</style>
    <span className="absolute -top-3 right-[34%] whitespace-nowrap bg-paper px-2.5 py-1 text-[11px] font-bold leading-none text-[#b3303f] shadow-md" style={{ borderRadius: 999 }}>
      Ho ho ho!
    </span>
    <div className="xm-sleigh w-[118px] sm:w-[190px]" />
  </div>
);

export default SantaGreeting;
