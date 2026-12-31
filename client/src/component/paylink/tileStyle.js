export const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
export const addButton = "min-h-11 px-4 border border-ink rounded-xl text-xs font-bold uppercase tracking-widest text-ink hover:bg-ink hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 disabled:opacity-40 disabled:pointer-events-none";
/** "UrbanNook Gift: Poster Set (choose one)" -> "Poster Set" */
export const giftName = (name) => String(name).replace(/^UrbanNook Gift:\s*/i, "").replace(/\s*\(choose[^)]*\)/i, "");
