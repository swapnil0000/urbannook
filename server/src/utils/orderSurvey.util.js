/**
 * Post-purchase survey helpers ("where did you hear about us" + optional birthday).
 *
 * The date of birth is personal data: it is only accepted as a plain YYYY-MM-DD, must be a real past date
 * giving an age of 10-90, and is stored together with the shopper's own consent flag. Analytics events never
 * carry it - only the age group.
 */

export const SURVEY_SOURCES = ["instagram", "facebook", "youtube", "google", "friend", "whatsapp", "other"];
export const MIN_AGE = 10;
export const MAX_AGE = 90;

/** Whole years between a YYYY-MM-DD birthday and `now` (UTC calendar days). */
export function ageOn(dobStr, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dobStr || ""));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  // reject 2026-02-31 style dates that JS silently rolls over
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  let age = now.getUTCFullYear() - y;
  const hadBirthday = now.getUTCMonth() > mo - 1 || (now.getUTCMonth() === mo - 1 && now.getUTCDate() >= d);
  if (!hadBirthday) age -= 1;
  return age;
}

/** { date, age } for a valid birthday, or null when it is malformed, in the future, or outside 10-90. */
export function parseDob(dobStr, now = new Date()) {
  const age = ageOn(dobStr, now);
  if (age === null || age < MIN_AGE || age > MAX_AGE) return null;
  const [y, mo, d] = String(dobStr).split("-").map(Number);
  return { date: new Date(Date.UTC(y, mo - 1, d)), age };
}

export function ageGroupOf(age) {
  if (!Number.isFinite(age)) return null;
  if (age < 18) return "under_18";
  if (age <= 24) return "18-24";
  if (age <= 34) return "25-34";
  if (age <= 44) return "35-44";
  if (age <= 54) return "45-54";
  return "55+";
}
