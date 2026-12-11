/**
 * Post-purchase survey: the birthday is personal data, so it is range-checked, never accepted without the
 * shopper's consent, and reduced to an age group for analytics.
 */
import { ageOn, parseDob, ageGroupOf, SURVEY_SOURCES } from "../../utils/orderSurvey.util.js";
import { orderSurveySchema } from "../../validation/orderSurvey.validation.js";

const NOW = new Date("2026-12-08T10:00:00Z");

describe("ageOn / parseDob", () => {
  test("counts whole years, not yet had birthday this year", () => {
    expect(ageOn("2000-12-09", NOW)).toBe(25);
    expect(ageOn("2000-12-08", NOW)).toBe(26);
    expect(ageOn("2000-01-01", NOW)).toBe(26);
  });
  test("rejects malformed and impossible dates", () => {
    expect(ageOn("2000-02-31", NOW)).toBeNull();
    expect(ageOn("08-12-2000", NOW)).toBeNull();
    expect(ageOn("", NOW)).toBeNull();
    expect(ageOn(null, NOW)).toBeNull();
  });
  test("only ages 10-90 are kept", () => {
    expect(parseDob("2026-12-01", NOW)).toBeNull(); // newborn / future-ish
    expect(parseDob("2027-01-01", NOW)).toBeNull(); // future
    expect(parseDob("2016-12-08", NOW).age).toBe(10); // 10 is the (inclusive) floor
    expect(parseDob("2016-12-09", NOW)).toBeNull(); // 9
    expect(parseDob("1936-12-08", NOW).age).toBe(90); // 90 is the (inclusive) ceiling
    expect(parseDob("1935-12-08", NOW)).toBeNull(); // 91
    expect(parseDob("1900-01-01", NOW)).toBeNull();
  });
  test("a valid birthday gives a UTC-midnight date and the age", () => {
    const p = parseDob("1998-05-17", NOW);
    expect(p.age).toBe(28);
    expect(p.date.toISOString()).toBe("1998-05-17T00:00:00.000Z");
  });
});

describe("ageGroupOf", () => {
  test("buckets", () => {
    expect(ageGroupOf(17)).toBe("under_18");
    expect(ageGroupOf(18)).toBe("18-24");
    expect(ageGroupOf(24)).toBe("18-24");
    expect(ageGroupOf(25)).toBe("25-34");
    expect(ageGroupOf(34)).toBe("25-34");
    expect(ageGroupOf(35)).toBe("35-44");
    expect(ageGroupOf(54)).toBe("45-54");
    expect(ageGroupOf(55)).toBe("55+");
    expect(ageGroupOf(NaN)).toBeNull();
  });
});

describe("orderSurveySchema", () => {
  const run = (body) => orderSurveySchema.validate(body, { abortEarly: false, stripUnknown: true });
  test("a source alone is fine", () => {
    expect(run({ source: "instagram" }).error).toBeUndefined();
  });
  test("every listed source is accepted, an unknown one is not", () => {
    SURVEY_SOURCES.forEach((s) => expect(run({ source: s }).error).toBeUndefined());
    expect(run({ source: "tiktok" }).error).toBeDefined();
  });
  test("an empty answer is refused", () => {
    expect(run({}).error).toBeDefined();
    expect(run({ source: "", dob: "" }).error).toBeDefined();
  });
  test("a birthday needs the shopper's consent", () => {
    expect(run({ dob: "1998-05-17" }).error).toBeDefined();
    expect(run({ dob: "1998-05-17", marketingConsent: false }).error).toBeDefined();
    expect(run({ dob: "1998-05-17", marketingConsent: true }).error).toBeUndefined();
  });
  test("the birthday must be a YYYY-MM-DD string", () => {
    expect(run({ dob: "17/05/1998", marketingConsent: true }).error).toBeDefined();
  });
  test("contact fields in the payload are ignored, not trusted", () => {
    const { value } = run({ source: "google", mobile: "9999999999", email: "x@y.z" });
    expect(value.mobile).toBeUndefined();
    expect(value.email).toBeUndefined();
  });
});
