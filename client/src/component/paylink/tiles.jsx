import { useState } from "react";

// A missing file falls back to the next picture, then to a blank tile.
const Picture = ({ sources }) => {
  const list = [...new Set(sources.filter(Boolean))];
  const [failed, setFailed] = useState(0);
  return list[failed]
    ? <img src={list[failed]} alt="" width="126" height="126" loading="lazy" onError={() => setFailed((n) => n + 1)} className="w-full aspect-square rounded-lg object-cover bg-gray-100" />
    : <span className="w-full aspect-square rounded-lg bg-gray-100" />;
};

export const Tile = ({ sources, name, price, children }) => (
  <li className="w-36 shrink-0 snap-start flex flex-col gap-2 border border-gray-100 rounded-xl p-2">
    <Picture sources={sources} />
    <p className="text-xs text-ink line-clamp-2 flex-1">{name}</p>
    <p className="text-[13px] sm:text-sm font-semibold text-ink">{price}</p>
    {children}
  </li>
);

/** Tiles in one sideways-scrolling row. */
export const Row = ({ label, children }) => (
  <ul aria-label={label} className="flex gap-3 overflow-x-auto snap-x overscroll-x-contain py-2">{children}</ul>
);
