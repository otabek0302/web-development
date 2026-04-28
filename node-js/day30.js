// Interview Questions - Answers
// Day 30 (Hard) - System Design with Node.js

// Q: 1. How would you design a high-throughput URL shortener with Node?
// A: API: POST `/links` returns short ID; GET `/:id` redirects to long URL. Storage: Redis (fast hot path) + SQL (durable). Generate IDs via base62 of an autoincrement, or hash the URL. Cache hot links in memory (LRU) per node.
// E: Hot path is `GET /:id` — every microsecond counts. Use Redis for fast lookups; SQL for analytics and persistence; CDN-style edge cache for popular links.
// code:
// POST — create
app.post("/links", async (req, res) => {
  const id = await db.links.insert({ url: req.body.url });
  const short = base62Encode(id);
  await redis.set(`l:${short}`, req.body.url, "EX", 86400);
  res.json({ short, url: `${BASE}/${short}` });
});

// GET — redirect (hottest path)
const lru = new LRU({ max: 10_000 });
app.get("/:id", async (req, res) => {
  let url = lru.get(req.params.id);
  if (!url) {
    url = await redis.get(`l:${req.params.id}`);
    if (!url) {
      const id = base62Decode(req.params.id);
      const link = await db.links.find(id);
      if (!link) return res.status(404).end();
      url = link.url;
      await redis.set(`l:${req.params.id}`, url, "EX", 86400);
    }
    lru.set(req.params.id, url);
  }
  // Async analytics — don't block redirect
  setImmediate(() => analytics.record(req.params.id, req.ip));
  res.redirect(301, url);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How would you design a real-time chat application?
// A: WebSockets (Socket.IO) for client connections, Redis pub/sub for cross-instance broadcasting, message storage in DB (Postgres for users/rooms; Mongo/Cassandra for messages). Sticky sessions on load balancer.
// E: Scale connections horizontally. Persist messages async. Show optimistic UI on client. Handle reconnects with message replay since last seen.
// code:
const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");

const io = new Server(httpServer, { cors });
io.adapter(createAdapter(pub, sub));

io.use(async (socket, next) => {
  socket.user = await authenticate(socket.handshake.auth.token);
  next();
});

io.on("connection", (socket) => {
  socket.on("join", async (roomId) => {
    if (!await canAccess(socket.user, roomId)) return;
    socket.join(roomId);
    const recent = await db.messages.recent(roomId, 50);
    socket.emit("history", recent);
  });

  socket.on("message", async ({ roomId, text }) => {
    const msg = await db.messages.insert({ roomId, userId: socket.user.id, text });
    io.to(roomId).emit("message", msg);    // broadcast across all instances via Redis
  });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How would you design a rate limiter?
// A: Use Redis with a sliding-window or token-bucket algorithm. Key = user/IP + endpoint. INCR + EXPIRE for fixed window. For accuracy, use Lua scripts atomically.
// E: Layer limits: global, per-IP, per-user, per-endpoint. Return 429 + `Retry-After`. Distribute across instances via Redis.
// code:
// Sliding window with Redis sorted set
async function check(key, max, windowMs) {
  const now = Date.now();
  const start = now - windowMs;
  const k = `rl:${key}`;
  const tx = redis.multi();
  tx.zremrangebyscore(k, 0, start);
  tx.zadd(k, now, `${now}-${Math.random()}`);
  tx.zcard(k);
  tx.pexpire(k, windowMs);
  const [, , count] = await tx.exec();
  return count[1] <= max;
}

app.use(async (req, res, next) => {
  const ok = await check(req.ip, 100, 60_000);
  if (!ok) return res.status(429).set("Retry-After", "60").end();
  next();
});

// Token bucket — Lua atomic
const luaScript = `
local key = KEYS[1]
local capacity = tonumber(ARGV[1])
local refillRate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])
-- ...
`;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How would you design a job-processing system?
// A: Queue (BullMQ on Redis or RabbitMQ), worker pools, idempotency, retries with backoff, dead-letter queue, monitoring (lag, throughput, failure rate).
// E: Auto-scale workers on lag. Make jobs idempotent — at-least-once delivery means duplicates. Audit failures. Provide CLI/UI for ops to inspect and retry.
// code:
const { Queue, Worker } = require("bullmq");
const queue = new Queue("emails", { connection });

// Producer (in API)
await queue.add("welcome", { userId }, {
  attempts: 5,
  backoff: { type: "exponential", delay: 1000 },
  jobId: `welcome:${userId}`,    // idempotency
});

// Worker
new Worker("emails", async (job) => {
  // Check idempotency
  if (await db.processed.exists(job.id)) return;

  await sendEmail(job.data);
  await db.processed.insert(job.id);
}, {
  connection,
  concurrency: 20,
  limiter: { max: 100, duration: 60_000 },   // rate limit
});

// k8s autoscale on queue depth
// HorizontalPodAutoscaler with custom metric "queue_lag"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How would you design a notification service?
// A: Single async API: producers POST notifications. Service fans out via channels (email, SMS, push). Per-channel queues with retries + DLQ. Per-user preferences. Deduplication (don't send same alert twice).
// E: Critical service — failures shouldn't block user actions. Buffer with a queue. Provide a "delivery status" endpoint.
// code:
// Producer
app.post("/notifications", async (req, res) => {
  const { userId, type, payload } = req.body;
  const id = await db.notifications.insert({ userId, type, payload, status: "queued" });
  await queue.add("dispatch", { id });
  res.status(202).json({ id });
});

// Dispatcher — picks channels per user prefs
new Worker("dispatch", async (job) => {
  const n = await db.notifications.find(job.data.id);
  const prefs = await db.userPrefs.find(n.userId);

  if (prefs.email)  await emailQueue.add("send", { id: n.id });
  if (prefs.sms)    await smsQueue.add("send", { id: n.id });
  if (prefs.push)   await pushQueue.add("send", { id: n.id });
});

// Each channel worker handles retries + DLQ separately

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How would you design a search service?
// A: Use a search engine (Elasticsearch, Meilisearch, Typesense, Algolia) — not your primary DB. Index relevant fields async on writes. Provide fuzzy, ranked results with filters and facets.
// E: Keep search index eventually consistent — async update on writes. Reindex tools for backfills. Cap result sizes.
// code:
// On write — push to search index async
async function createProduct(data) {
  const p = await db.products.create(data);
  await indexQueue.add("index-product", { id: p.id });   // async
  return p;
}

new Worker("index-product", async (job) => {
  const p = await db.products.find(job.data.id);
  await search.index({
    index: "products",
    id: p.id,
    body: { title: p.title, body: p.description, tags: p.tags },
  });
});

// Search endpoint
app.get("/search", async (req, res) => {
  const result = await search.search({
    index: "products",
    body: {
      query: { multi_match: { query: req.query.q, fields: ["title^3", "body"] } },
      size: 20,
    },
  });
  res.json(result.hits.hits.map(h => ({ id: h._id, score: h._score, ...h._source })));
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How would you handle high-volume file uploads?
// A: Don't proxy uploads through your Node app — issue a pre-signed S3 URL; client uploads directly. Receive a webhook or callback to register the file. Stream large files; never buffer in memory.
// E: Reduces server load drastically. Validate after upload (size, type, virus scan). Use multipart upload for >100MB files.
// code:
// Issue pre-signed URL
app.post("/uploads", async (req, res) => {
  const key = `uploads/${req.user.id}/${randomUUID()}.${ext}`;
  const url = await s3.getSignedUrl("putObject", {
    Bucket: BUCKET,
    Key: key,
    Expires: 300,
    ContentType: req.body.contentType,
  });
  await db.uploads.insert({ key, userId: req.user.id, status: "pending" });
  res.json({ url, key });
});

// Client uploads directly to S3
// PUT <signed-url> with file body

// Confirm via webhook or callback
app.post("/uploads/confirm", async (req, res) => {
  await db.uploads.update({ key: req.body.key }, { status: "uploaded" });
  await scanQueue.add("scan", { key });
  res.json({ ok: true });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How would you scale a Node app to handle millions of requests?
// A: Horizontally — many small instances behind a load balancer. Each is stateless (state in DB/cache/queue). Auto-scale on CPU/queue depth. Optimize hot paths (Fastify, no unnecessary middleware). CDN for static + cacheable. Read replicas + sharding for DB.
// E: Bottleneck is rarely Node — usually DB. Profile before optimizing. Cache aggressively. Push slow work to queues.
// code:
// Stateless Node — sessions in Redis, files in S3
app.use(session({
  store: new RedisStore({ client: redis }),
  secret: SECRET,
  resave: false,
}));

// Connection pooling
const pool = new Pool({ max: 20 });   // per instance

// Read replicas
const readPool = new Pool({ host: REPLICA_URL });
const writePool = new Pool({ host: PRIMARY_URL });

// CDN for assets
res.set("Cache-Control", "public, max-age=86400");

// Async heavy work
await queue.add("video-process", { id });
res.status(202).end();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How would you design a logging/audit trail system?
// A: Application logs → centralized log aggregator (ELK, Loki, Datadog). Audit events for compliance → durable, immutable store (Postgres, append-only log, S3). Distinguish ops logs (debugging) from audit (compliance).
// E: Audit events should be tamper-evident — no edits, additions are append-only. Retention policies driven by regulatory requirements. Don't log secrets/PII unless masked.
// code:
// Ops logging
const pino = require("pino");
const logger = pino({ redact: ["password", "token", "*.creditCard"] });

logger.info({ userId, action: "login" }, "user signed in");

// Audit
async function audit(req, action, target, meta = {}) {
  await db.auditLog.insert({
    userId: req.user?.id,
    ip: req.ip,
    ua: req.headers["user-agent"],
    action,
    target,
    meta,
    timestamp: new Date(),
  });
}

app.post("/users/:id/delete", async (req, res) => {
  await db.users.delete(req.params.id);
  await audit(req, "user.delete", req.params.id);
  res.status(204).end();
});

// Append-only — DB constraint
// ALTER TABLE audit_log REVOKE UPDATE, DELETE FROM app_user;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you design for resilience and graceful degradation?
// A: Timeouts on every external call. Circuit breakers. Retries with backoff + idempotency. Bulkheads. Caching with stale fallback. Feature flags to disable unhealthy features.
// E: Plan for failure. Every dependency WILL fail eventually. Decide ahead of time how each failure mode degrades user experience.
// code:
// Timeouts everywhere
const res = await fetch(url, { signal: AbortSignal.timeout(3000) });

// Circuit breaker
const breaker = new CircuitBreaker(callRecommendations, {
  timeout: 2000, errorThresholdPercentage: 50, resetTimeout: 30_000,
});
breaker.fallback(() => []);   // empty recommendations on failure

// Stale-while-error
async function getRecs(userId) {
  try {
    const fresh = await breaker.fire(userId);
    await redis.set(`rec:${userId}`, JSON.stringify(fresh), "EX", 300);
    return fresh;
  } catch {
    const stale = await redis.get(`rec:${userId}`);
    return stale ? JSON.parse(stale) : [];   // degraded but not broken
  }
}

// Feature flags as kill switches
if (await isEnabled("recommendations")) {
  page.recs = await getRecs(req.user.id);
}

// Bulkhead — separate pools/services per criticality
const criticalPool = new Pool({ max: 30 });
const reportingPool = new Pool({ max: 5 });
