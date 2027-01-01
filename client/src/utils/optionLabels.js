/**
 * Names of the options side by side: "Single/Double/Triple Katana Sword Display Stand" -> "Single / Double / Triple
 * Katana". The words every option shares at the END are dropped (the Add button still names the full product), so
 * the part that tells them apart is never cut off with "...". One option, or nothing in common: names unchanged.
 */
export const shortOptionLabels = (names) => {
  const words = names.map((n) => String(n || "").trim().split(/\s+/));
  if (words.length < 2) return names;
  let common = 0;
  const min = Math.min(...words.map((w) => w.length));
  while (common < min - 1 && words.every((w) => w[w.length - 1 - common].toLowerCase() === words[0][words[0].length - 1 - common].toLowerCase())) common += 1;
  // the tile must keep at least 2 words ("Single Katana", never just "Single")
  const minKept = Math.min(...words.map((w) => w.length));
  common = Math.min(common, minKept - 2);
  return words.map((w, i) => (common > 0 ? w.slice(0, w.length - common).join(" ") : names[i]));
};
