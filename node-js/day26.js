// Interview Questions - Answers
// Day 26 (Hard) - Message Queues

// Q: 1. What is a message queue and why use one?
// A: A buffer between producers and consumers — producers enqueue messages; consumers process them async. Decouples services, smooths load spikes, enables retries and ordering, and improves resilience.
// E: Examples: RabbitMQ (AMQP), Redis (lightweight queues, e.g., BullMQ), NATS, Kafka (event log, high throughput), AWS SQS, Google Pub/Sub.
// code:
// Conceptually
producer.send(queue, { task: "send-email", to: "a@b.com" });
// ...
consumer.on("message", async (msg) => {
  await sendEmail(msg.to);
  msg.ack();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is BullMQ and how do you use it?
// A: A Redis-backed job queue for Node. Provides queues, scheduled jobs, retries, rate limiting, priorities, and a UI dashboard. Uses Lua scripts for atomicity.
// E: Best when you already have Redis. For pure messaging, RabbitMQ or NATS may be simpler. For event streams, Kafka.
// code:
const { Queue, Worker } = require("bullmq");

const connection = { host: "redis" };

// Producer
const queue = new Queue("emails", { connection });
await queue.add("send", { to: "a@b.com", subject: "Hi" });

// Consumer
new Worker("emails", async (job) => {
  await sendEmail(job.data);
}, { connection, concurrency: 10 });

// Scheduled
await queue.add("digest", { userId: 1 }, { delay: 60_000 });
await queue.add("daily", {}, { repeat: { pattern: "0 9 * * *" } });

// Retries
await queue.add("flaky", data, {
  attempts: 5,
  backoff: { type: "exponential", delay: 1000 },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is RabbitMQ?
// A: A mature broker implementing AMQP. Supports queues, exchanges (routing), publishers, consumers, acknowledgments, durable queues, dead-letter queues. Strong delivery guarantees and routing flexibility.
// E: Use for traditional message-passing patterns, work queues, RPC, fan-out. Heavier than Redis-based queues but battle-tested.
// code:
const amqp = require("amqplib");

const conn = await amqp.connect("amqp://rabbit");
const ch = await conn.createChannel();
await ch.assertQueue("tasks", { durable: true });

// Producer
ch.sendToQueue("tasks", Buffer.from(JSON.stringify({ task: "x" })), {
  persistent: true,
});

// Consumer
ch.prefetch(10);   // max in-flight
ch.consume("tasks", async (msg) => {
  try {
    await process(JSON.parse(msg.content.toString()));
    ch.ack(msg);
  } catch {
    ch.nack(msg, false, false);   // → dead-letter
  }
});

// Dead-letter exchange
await ch.assertQueue("tasks", {
  durable: true,
  arguments: { "x-dead-letter-exchange": "dlx" },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is Apache Kafka?
// A: A distributed, partitioned, replicated commit log. Producers write to topics; consumers read at their own pace. Optimized for high throughput, durable storage, and event streaming.
// E: Use for event sourcing, log aggregation, stream processing, audit trails. Different model than queues — messages stay in topic for retention period.
// code:
const { Kafka } = require("kafkajs");

const kafka = new Kafka({ clientId: "app", brokers: ["broker:9092"] });

// Producer
const producer = kafka.producer();
await producer.connect();
await producer.send({
  topic: "user-events",
  messages: [{ key: String(userId), value: JSON.stringify(event) }],
});

// Consumer
const consumer = kafka.consumer({ groupId: "email-svc" });
await consumer.connect();
await consumer.subscribe({ topic: "user-events", fromBeginning: false });

await consumer.run({
  eachMessage: async ({ topic, partition, message }) => {
    const event = JSON.parse(message.value.toString());
    if (event.type === "user.created") await sendWelcome(event);
  },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What's the difference between queues and pub/sub?
// A: Queue: one message → one consumer (load-balanced workers). Pub/Sub: one message → all subscribers (broadcast). Kafka topics are log-based (durable, replayable); Redis/NATS pub/sub are typically transient.
// E: Pick based on use case: work queue (process once), event broadcast (every interested service reacts), event log (replayable history).
// code:
// Queue (BullMQ) — work distribution
new Worker("emails", processEmail, { concurrency: 10 });   // 1 message → 1 worker

// Redis pub/sub
const pub = redis.duplicate();
const sub = redis.duplicate();

await sub.subscribe("user-events");
sub.on("message", (channel, message) => { /* every subscriber gets it */ });

await pub.publish("user-events", JSON.stringify(event));

// Kafka — durable log; consumers track offsets
// All subscribers see all messages, can replay from any offset

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle failed jobs?
// A: Retry with backoff up to a limit. Persist failures to a dead-letter queue (DLQ) for manual investigation. Log structured errors with context. Alert on DLQ growth.
// E: Distinguish transient (retry) from permanent failures (skip). Idempotency lets you retry safely. Don't retry forever — hard cap.
// code:
// BullMQ
await queue.add("send", data, {
  attempts: 5,
  backoff: { type: "exponential", delay: 2000 },
  removeOnFail: { age: 24 * 3600 },     // keep failed jobs for 1 day
});

new Worker("send", async (job) => {
  try {
    await doIt(job.data);
  } catch (err) {
    if (err.code === "VALIDATION") throw new UnrecoverableError(err.message);
    throw err;   // retryable
  }
});

// RabbitMQ — DLX
await ch.assertQueue("tasks", {
  arguments: {
    "x-dead-letter-exchange": "dlx",
    "x-dead-letter-routing-key": "failed",
    "x-max-retries": 5,
  },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is idempotency in message processing?
// A: A message can be processed multiple times safely without changing the result beyond the first time. Required because most queues are at-least-once delivery — duplicates happen.
// E: Use a unique message ID stored in DB; check before applying side effects. Or design operations to be naturally idempotent (set state, not increment).
// code:
// Idempotency via DB record
new Worker("payments", async (job) => {
  const { messageId, payload } = job.data;
  const existing = await db.processed.find(messageId);
  if (existing) return existing.result;     // already done

  const result = await chargeCard(payload);
  await db.processed.insert({ messageId, result });
  return result;
});

// Naturally idempotent
async function setUserStatus(id, status) {
  // Multiple times same effect
  await db.users.update(id, { status });
}

// NOT idempotent
async function incrementCount(id) {
  await db.users.update(id, { count: db.raw("count + 1") });   // duplicates apply twice
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you ensure ordering of messages?
// A: Most queues are unordered or partition-ordered. Kafka guarantees order WITHIN a partition (key-routed). Use a consistent partition key (e.g., user ID) so per-entity events stay ordered.
// E: Cross-partition ordering requires special handling (single consumer, sequence numbers). Often eventual consistency + idempotency is good enough.
// code:
// Kafka — partition by user ID, order preserved per user
await producer.send({
  topic: "user-events",
  messages: [{ key: String(userId), value: JSON.stringify(event) }],
});

// BullMQ — FIFO with priority
await queue.add("task", data, { priority: 1 });

// Single-consumer pattern (slow but ordered)
new Worker("ordered", processOne, { concurrency: 1 });

// Sequence number with reordering buffer
let nextSeq = 0;
const buffer = new Map();
function process(msg) {
  buffer.set(msg.seq, msg);
  while (buffer.has(nextSeq)) {
    handle(buffer.get(nextSeq));
    buffer.delete(nextSeq);
    nextSeq++;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you scale message consumers?
// A: Run multiple consumer instances. Most queues distribute work across consumers (queues) or use consumer groups (Kafka). Tune `concurrency` per worker; tune `prefetch` to balance fairness vs throughput.
// E: Watch lag (how many messages waiting). Auto-scale based on lag (k8s HPA + custom metric). Avoid over-provisioning — high concurrency can starve DBs.
// code:
// BullMQ — many workers, each with concurrency
new Worker("emails", processEmail, { connection, concurrency: 50 });
// Run multiple pods → each handles a portion

// RabbitMQ — prefetch
ch.prefetch(20);   // each consumer processes up to 20 in-flight

// Kafka — partitions = max parallelism
// 10 partitions → up to 10 consumers in same group
const consumer = kafka.consumer({ groupId: "email-svc" });
await consumer.subscribe({ topic: "user-events" });

// k8s autoscaling on queue depth
// kind: HorizontalPodAutoscaler
//   metric: queue_lag

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you use a message queue vs direct API call?
// A: Queue when work is async, slow, or non-critical to request flow (emails, reports, image processing). Direct API when caller needs immediate result/error (read-after-write, payments confirmation).
// E: Common pattern: synchronous quick path returns ID; queued long path does the work; client polls or listens for completion.
// code:
// Direct — sync answer needed
app.post("/login", async (req, res) => {
  const token = await authenticate(req.body);
  res.json({ token });
});

// Queue — slow non-critical
app.post("/uploads", async (req, res) => {
  const id = await db.uploads.insert({ ...req.body, status: "pending" });
  await queue.add("process-upload", { id });
  res.status(202).json({ id, status: "pending" });   // accepted
});

// Worker
new Worker("process-upload", async (job) => {
  await processVideo(job.data.id);
  await db.uploads.update(job.data.id, { status: "done" });
});

// Client polls
app.get("/uploads/:id", async (req, res) => {
  const upload = await db.uploads.find(req.params.id);
  res.json(upload);
});
