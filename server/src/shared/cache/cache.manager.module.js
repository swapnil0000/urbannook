import env from "../config/envConfigSetup.js";

// An entry read in the last 20% of its life is refreshed in the background, so a
// busy key never makes a shopper wait for the database. Nothing older than the
// TTL is ever served.
const REFRESH_AT = 0.8;

class CacheManager {
  constructor(ttl = 600, maxMemoryMB = 4) {
    this.cache = new Map();
    this.ttl = ttl * 1000;
    this.maxMemoryBytes = maxMemoryMB * 1024 * 1024;
    this.currentMemoryUsage = 0;
    this.inFlight = new Map();
    this.isDev = env.NODE_ENV !== "production";
  }

  estimateSize(obj) {
    return JSON.stringify(obj).length * 2;
  }

  generateKey(key) {
    return JSON.stringify(key);
  }

  // Concurrent misses on one key share one fetch. A result that was being read
  // when clear() ran is returned but not stored: it may predate the change.
  load(key, fetcher) {
    const cacheKey = this.generateKey(key);
    const running = this.inFlight.get(cacheKey);
    if (running) return running;
    const run = Promise.resolve().then(fetcher).then((data) => {
      if (this.inFlight.get(cacheKey) === run) this.set(key, data);
      return data;
    }).finally(() => {
      if (this.inFlight.get(cacheKey) === run) this.inFlight.delete(cacheKey);
    });
    this.inFlight.set(cacheKey, run);
    return run;
  }

  async handle(key, fetcher) {
    const cacheKey = this.generateKey(key);
    const label = `🚀 Cache [${cacheKey.substring(0, 20)}]`;

    if (this.isDev) console.time(label);

    const cachedEntry = this.cache.get(cacheKey);
    if (cachedEntry && Date.now() < cachedEntry.expiresAt) {
      if (this.isDev) console.log("--- ✅ HIT: Serving from Memory ---");

      const { data, expiresAt, size } = cachedEntry;
      this.cache.delete(cacheKey);
      this.cache.set(cacheKey, { data, expiresAt, size });

      if (Date.now() > expiresAt - this.ttl * (1 - REFRESH_AT)) {
        this.load(key, fetcher).catch((err) => console.error("[WARN] Cache refresh failed:", err.message));
      }

      if (this.isDev) console.timeEnd(label);
      return data;
    }

    if (this.isDev) console.log("--- 🐢 MISS: Fetching from DB ---");
    const freshData = await this.load(key, fetcher);

    if (this.isDev) console.timeEnd(label);
    return freshData;
  }

  set(key, data) {
    const cacheKey = this.generateKey(key);
    const itemSize = this.estimateSize(data);

    if (this.cache.has(cacheKey)) {
      this.currentMemoryUsage -= this.cache.get(cacheKey).size;
      this.cache.delete(cacheKey);
    }

    // LRU: Delete oldest until enough space for new item
    while (
      this.currentMemoryUsage + itemSize > this.maxMemoryBytes &&
      this.cache.size > 0
    ) {
      const oldestKey = this.cache.keys().next().value;
      const oldestItem = this.cache.get(oldestKey);

      this.currentMemoryUsage -= oldestItem.size;
      this.cache.delete(oldestKey);

      if (this.isDev) console.log(`--- 🧹 Memory Full: Evicting LRU item ---`);
    }

    this.cache.set(cacheKey, {
      data,
      expiresAt: Date.now() + this.ttl,
      size: itemSize,
    });
    this.currentMemoryUsage += itemSize;

    if (this.isDev) {
      const usageKB = (this.currentMemoryUsage / 1024).toFixed(2);
      console.log(
        `--- 📦 Cache: ${usageKB}KB / ${this.maxMemoryBytes / 1024}KB ---`,
      );
    }
  }

  clear() {
    if (this.isDev) console.log("--- 🔥 Manual Cache Flush ---");
    this.cache.clear();
    this.inFlight.clear();
    this.currentMemoryUsage = 0;
  }
  
}

// Cache driver factory. Only "memory" (this file's in-process LRU) exists;
// CACHE_DRIVER lets a shared driver be added later without touching callers,
// which only use handle / set / clear. All keys optional; defaults = previous
// fixed values (10 min TTL, 4 MB) - System Guide section 7.
const positive = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const DRIVERS = {
  memory: ({ ttlSeconds, maxMB }) => new CacheManager(ttlSeconds, maxMB),
};

export const createCache = ({
  driver = env.CACHE_DRIVER || "memory",
  ttlSeconds = positive(env.CACHE_TTL_SECONDS, 600),
  maxMB = positive(env.CACHE_MAX_MB, 4),
} = {}) => {
  const name = String(driver).trim().toLowerCase();
  if (!DRIVERS[name]) {
    console.warn(`[WARN] Unknown CACHE_DRIVER "${driver}", using "memory"`);
    return DRIVERS.memory({ ttlSeconds, maxMB });
  }
  return DRIVERS[name]({ ttlSeconds, maxMB });
};

export const apiCache = createCache();
