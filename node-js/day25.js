// Interview Questions - Answers
// Day 25 (Hard) - Caching Strategies

// Q: 1. What are the main types of caching in Node apps?
// A: In-memory (per-process Map/LRU), distributed (Redis, Memcached), HTTP (CDN, browser, reverse proxy), database query cache, computed/memoized values.
// E: Combine layers: HTTP cache → CDN → Redis → DB. Each layer reduces load on the next.
// code:
// In-memory
const cache = new Map();

// LRU library
const LRU = require("lru-cache");
const cache2 = new LRU({ max: 1000, ttl: 60_000 });

// Redis (distributed)
const Redis = require("ioredis");
const redis = new Redis(process.env.REDIS_URL);
await redis.set("key", "val", "EX", 60);

// HTTP
res.set("Cache-Control", "public, max-age=300");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between cache-aside, read-through, and write-through?
// A: Cache-aside: app checks cache, falls back to DB on miss, populates cache. Read-through: cache library does the lookup-and-fill. Write-through: writes go to cache AND DB synchronously. Write-back: writes go to cache; DB written later.
// E: Cache-aside is most common — flexible, simple. Write-through ensures cache and DB stay consistent but slower writes.
// code:
// Cache-aside
async function getUser(id) {
  const cached = await redis.get(`user:${id}`);
  if (cached) return JSON.parse(cached);
  const user = await db.users.find(id);
  await redis.set(`user:${id}`, JSON.stringify(user), "EX", 300);
  return user;
}

// Write-through
async function updateUser(id, patch) {
  const user = await db.users.update(id, patch);
  await redis.set(`user:${id}`, JSON.stringify(user), "EX", 300);   // sync
  return user;
}

// Write-back (write to cache; later flush to DB)
// Riskier — crashes lose data

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you implement HTTP caching headers?
// A: Set `Cache-Control` (max-age, public/private, no-cache, no-store, immutable). Use `ETag` + `If-None-Match` for revalidation (304 Not Modified). `Last-Modified` + `If-Modified-Since` is the older equivalent.
// E: Strong caching for immutable assets (`max-age=31536000, immutable`). No-store for sensitive data. Use stale-while-revalidate for fresh+fast.
// code:
// Static immutable
app.use("/assets", express.static("dist", {
  maxAge: "1y",
  immutable: true,            // Cache-Control: immutable
}));

// Dynamic with ETag (Express does this for json/send)
app.set("etag", "strong");

// Manual
app.get("/users/:id", async (req, res) => {
  const user = await getUser(req.params.id);
  const etag = `"${user.version}"`;
  res.set("ETag", etag);
  res.set("Cache-Control", "private, max-age=60");
  if (req.headers["if-none-match"] === etag) return res.status(304).end();
  res.json(user);
});

// stale-while-revalidate
res.set("Cache-Control", "public, max-age=10, stale-while-revalidate=60");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is a CDN and how does it integrate with Node?
// A: Content Delivery Network — geographically distributed edge servers that cache and serve content close to users. Node app sets `Cache-Control` headers; CDN respects them.
// E: Configure CDN to cache by path, query string, or vary by header. Purge cache on deployments. Examples: Cloudflare, Fastly, AWS CloudFront.
// code:
// Server sets headers — CDN caches
app.get("/api/products", (req, res) => {
  res.set("Cache-Control", "public, s-maxage=300, max-age=60");
  // s-maxage = CDN; max-age = browser
  res.json(products);
});

// Vary by header (multiple cache entries)
res.set("Vary", "Accept-Language, Accept-Encoding");

// Purge on deploy (Cloudflare API)
await fetch(`https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`, {
  method: "POST",
  headers: { Authorization: `Bearer ${TOKEN}` },
  body: JSON.stringify({ purge_everything: true }),
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you use Redis effectively for caching?
// A: Use `EX` for TTL on every key. Pipeline multiple commands for fewer round-trips. Use Lua scripts for atomic multi-step ops. Use cluster mode for horizontal scaling.
// E: Don't use Redis as a database — use as a cache (eviction OK). Watch memory; configure `maxmemory-policy` (e.g., `allkeys-lru`).
// code:
const Redis = require("ioredis");
const redis = new Redis({ host: "redis", maxRetriesPerRequest: 3 });

// Pipeline
const pipe = redis.pipeline();
pipe.get("a"); pipe.get("b"); pipe.set("c", "v");
const results = await pipe.exec();

// Lua atomic
const script = `
local val = redis.call("GET", KEYS[1])
if val then return val end
redis.call("SETEX", KEYS[1], ARGV[1], ARGV[2])
return ARGV[2]
`;
await redis.eval(script, 1, "key", 60, "value");

// Cluster
const cluster = new Redis.Cluster([
  { host: "node1", port: 7000 },
  { host: "node2", port: 7000 },
]);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is cache invalidation and why is it hard?
// A: Removing or updating cache entries when underlying data changes. Hard because: stale reads, eventual consistency, distributed caches, multiple writers. "There are only two hard problems in CS: cache invalidation and naming things."
// E: Strategies: TTL (acceptable staleness), event-driven invalidation (publish on writes), versioned keys (immutable cache, key changes when data changes), tag-based purging.
// code:
// TTL — eventual consistency
await redis.set("user:1", json, "EX", 60);

// Event-driven — invalidate on write
async function updateUser(id, patch) {
  const user = await db.users.update(id, patch);
  await redis.del(`user:${id}`);
  pubsub.publish("user.updated", { id });
  return user;
}

// Versioned — immutable cache
const v = await db.users.getVersion(id);
const cached = await redis.get(`user:${id}:v${v}`);
// Old versions naturally expire by TTL

// Tag-based (cache lib feature)
cache.set("user:1", data, { tags: ["user", "user:1"] });
await cache.invalidateTag("user:1");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the cache stampede / thundering herd problem?
// A: When a cached value expires, many concurrent requests miss simultaneously and all hit the DB. Each then writes back to cache — wasted work, DB overload.
// E: Mitigations: probabilistic early refresh, lock/single-flight (only one request rebuilds), stale-while-revalidate, request coalescing.
// code:
// Single-flight pattern
const inFlight = new Map();

async function getUser(id) {
  const cached = await redis.get(`user:${id}`);
  if (cached) return JSON.parse(cached);

  if (inFlight.has(id)) return inFlight.get(id);

  const promise = (async () => {
    try {
      const user = await db.users.find(id);
      await redis.set(`user:${id}`, JSON.stringify(user), "EX", 300);
      return user;
    } finally {
      inFlight.delete(id);
    }
  })();
  inFlight.set(id, promise);
  return promise;
}

// Distributed lock (Redis)
const lock = await redis.set("lock:user:1", "1", "NX", "EX", 5);
if (!lock) { /* wait or retry */ }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you cache database queries?
// A: Cache by query + params hash. Invalidate on writes affecting that table. ORMs (Prisma, TypeORM) and Redis-backed query caches automate this.
// E: Don't cache user-specific queries with the same key. Include user/tenant in cache key.
// code:
const crypto = require("crypto");

function cacheKey(sql, params) {
  return "q:" + crypto.createHash("md5")
    .update(sql + JSON.stringify(params))
    .digest("hex");
}

async function cachedQuery(sql, params, ttl = 60) {
  const key = cacheKey(sql, params);
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  const rows = await pool.query(sql, params);
  await redis.set(key, JSON.stringify(rows), "EX", ttl);
  return rows;
}

// User-scoped — include user in key
const key = `user:${userId}:dashboard`;

// Invalidate by tag
await redis.del(`user:${userId}:dashboard`);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is computed-value memoization?
// A: Caching the result of an expensive pure function for given inputs. The cache lives in memory (per-process) or distributed (Redis).
// E: Use for deterministic, expensive computations — image transforms, heavy serialization, math. Bound the cache (LRU) to prevent leaks.
// code:
// In-process LRU
const LRU = require("lru-cache");

function memoize(fn, opts = { max: 1000, ttl: 60_000 }) {
  const cache = new LRU(opts);
  return async (...args) => {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const v = await fn(...args);
    cache.set(key, v);
    return v;
  };
}

const compute = memoize(async (a, b) => expensiveCalc(a, b));

// Distributed
async function memoRedis(fn, prefix, ttl = 60) {
  return async (...args) => {
    const key = `${prefix}:${crypto.createHash("md5").update(JSON.stringify(args)).digest("hex")}`;
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached);
    const v = await fn(...args);
    await redis.set(key, JSON.stringify(v), "EX", ttl);
    return v;
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you monitor cache effectiveness?
// A: Track hit ratio (hits / (hits + misses)), latency, eviction rate, and memory use. Below ~80% hit ratio usually means cache is poorly sized or TTL too short.
// E: Expose metrics to Prometheus/Datadog. Tune TTL/size based on real data, not guesses. Investigate cold caches (deploys, pod restarts) — pre-warm if needed.
// code:
let hits = 0, misses = 0;

async function getCached(key, factory) {
  const v = await redis.get(key);
  if (v) { hits++; return JSON.parse(v); }
  misses++;
  const fresh = await factory();
  await redis.set(key, JSON.stringify(fresh), "EX", 300);
  return fresh;
}

// Expose metrics
app.get("/metrics", (req, res) => {
  res.json({
    hits, misses,
    hitRate: hits / (hits + misses || 1),
  });
});

// Redis info
const info = await redis.info("stats");
// keyspace_hits, keyspace_misses, evicted_keys, used_memory
