import { createCache } from "../../shared/cache/cache.manager.module.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

describe("apiCache", () => {
  it("shares one fetch between requests that miss at the same time", async () => {
    const cache = createCache({ ttlSeconds: 60 });
    let calls = 0;
    const fetcher = async () => { calls += 1; await wait(20); return calls; };
    expect(await Promise.all([cache.handle("k", fetcher), cache.handle("k", fetcher), cache.handle("k", fetcher)])).toEqual([1, 1, 1]);
    expect(calls).toBe(1);
  });

  it("refreshes a busy key before it expires, without making the reader wait", async () => {
    const cache = createCache({ ttlSeconds: 0.5 });
    let calls = 0;
    const fetcher = async () => { calls += 1; return calls; };
    await cache.handle("k", fetcher);
    await wait(430);
    expect(await cache.handle("k", fetcher)).toBe(1); // still the cached one
    await wait(150); // past the first entry's life
    expect(await cache.handle("k", fetcher)).toBe(2);
    expect(calls).toBe(2);
  });

  it("never serves an entry past its TTL", async () => {
    const cache = createCache({ ttlSeconds: 0.05 });
    let calls = 0;
    const fetcher = async () => { calls += 1; return calls; };
    await cache.handle("k", fetcher);
    await wait(80);
    expect(await cache.handle("k", fetcher)).toBe(2);
  });

  it("does not store a read that started before clear()", async () => {
    const cache = createCache({ ttlSeconds: 60 });
    const old = cache.handle("k", async () => { await wait(30); return "old"; });
    cache.clear();
    expect(await cache.handle("k", async () => "new")).toBe("new");
    expect(await old).toBe("old");
    expect(await cache.handle("k", async () => "unused")).toBe("new");
  });

  it("a failed read is not cached and the next one tries again", async () => {
    const cache = createCache({ ttlSeconds: 60 });
    await expect(cache.handle("k", async () => { throw new Error("db"); })).rejects.toThrow("db");
    expect(await cache.handle("k", async () => "ok")).toBe("ok");
  });
});
