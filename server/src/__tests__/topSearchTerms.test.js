import { describe, it, expect, beforeEach } from "@jest/globals";
import SearchTerm from "../modules/content/searchTerm.model.js";
import { topSearchTermsV2 } from "../modules/content/searchTerm.controller.js";

// The words shown to every shopper who opens the search box, so the rules that
// keep junk out of that row are what this file guards.
const istDay = (daysAgo = 0) => new Date(Date.now() + 5.5 * 36e5 - daysAgo * 864e5).toISOString().slice(0, 10);

const run = () =>
  new Promise((resolve, reject) => {
    const res = { set: () => res, status: () => res, json: (b) => { resolve(b); return res; } };
    topSearchTermsV2({}, res, reject);
  });

const terms = async () => (await run()).data.map((x) => x.term);

describe("GET /api/v2/search-terms/top", () => {
  beforeEach(async () => { await SearchTerm.deleteMany({}); });

  it("returns the most searched first, at most three", async () => {
    await SearchTerm.insertMany([
      { day: istDay(1), term: "zoro", count: 30, results: 9 },
      { day: istDay(1), term: "naruto", count: 20, results: 21 },
      { day: istDay(1), term: "lamp", count: 10, results: 8 },
      { day: istDay(1), term: "kunai", count: 6, results: 5 },
    ]);
    expect(await terms()).toEqual(["zoro", "naruto", "lamp"]);
  });

  it("adds up a term across days", async () => {
    await SearchTerm.insertMany([
      { day: istDay(1), term: "lamp", count: 4, results: 8 },
      { day: istDay(2), term: "lamp", count: 4, results: 8 },
      { day: istDay(3), term: "zoro", count: 7, results: 9 },
      { day: istDay(1), term: "once", count: 2, results: 3 },
    ]);
    expect(await terms()).toEqual(["lamp", "zoro"]);
  });

  it("never shows a search that found nothing", async () => {
    await SearchTerm.insertMany([
      { day: istDay(1), term: "bedsheet", count: 500, results: 0 },
      { day: istDay(1), term: "zoro", count: 6, results: 9 },
    ]);
    expect(await terms()).toEqual(["zoro"]);
  });

  it("ignores a word too few people searched", async () => {
    await SearchTerm.insertMany([
      { day: istDay(1), term: "zoro", count: 2, results: 9 },
      { day: istDay(1), term: "lamp", count: 3, results: 8 },
    ]);
    expect(await terms()).toEqual(["lamp"]);
  });

  it("ignores anything older than the window", async () => {
    await SearchTerm.insertMany([
      { day: istDay(40), term: "diwali", count: 900, results: 4 },
      { day: istDay(2), term: "zoro", count: 6, results: 9 },
    ]);
    expect(await terms()).toEqual(["zoro"]);
  });

  it("returns an empty list rather than failing when there is nothing", async () => {
    expect((await run()).data).toEqual([]);
  });
});
