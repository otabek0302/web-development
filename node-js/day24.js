// Interview Questions - Answers
// Day 24 (Hard) - Microservices Patterns

// Q: 1. What is a microservice architecture?
// A: An application composed of many small, independent services, each owning a specific domain. They communicate over the network (REST, gRPC, message queues). Each can be deployed, scaled, and developed independently.
// E: Trade-offs vs monolith: better team autonomy, scaling, fault isolation; worse latency, complexity, debugging, and operational burden.
// code:
// Monolith — single deploy
app.use("/users", usersRouter);
app.use("/payments", paymentsRouter);
app.use("/orders", ordersRouter);

// Microservices — separate deploys
// users-service:    POST /users
// payments-service: POST /charges
// orders-service:   POST /orders → calls users + payments

// API gateway routes externally
gateway.use("/users", proxy("http://users-svc"));
gateway.use("/payments", proxy("http://payments-svc"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. When should you NOT use microservices?
// A: Small teams, MVPs, low traffic, unclear domain boundaries. Microservices add operational overhead (k8s, service mesh, distributed tracing). Start with a modular monolith and split when team and scale demand it.
// E: "Premature decomposition" is a top failure mode. The monolith is fine for years for most products. Split based on observed pain, not preemptive design.
// code:
// Modular monolith — same process, separate modules
src/
  modules/
    users/    (own API, own DB schema)
    orders/
    payments/
  shared/

// Each module exposes a clean API; modules call each other in-process
import { usersService } from "./modules/users";
const u = await usersService.find(id);   // direct call, no network

// Splitting later — replace import with HTTP/gRPC client

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do microservices communicate?
// A: Synchronous: REST (HTTP+JSON), gRPC (HTTP/2+protobuf, fast/typed), GraphQL. Asynchronous: message queues (RabbitMQ, NATS, Kafka), event streams. Sync = direct request-response; async = decoupled events.
// E: Combine: sync for "I need an answer now"; async for "tell others this happened". Async reduces coupling and improves resilience.
// code:
// Sync REST
const res = await fetch("http://users-svc/users/1");
const user = await res.json();

// Sync gRPC
const client = new UsersClient("users-svc:50051");
const user = await client.getUser({ id: 1 });

// Async event (Kafka)
await producer.send({ topic: "user.created", messages: [{ value: JSON.stringify(user) }] });

// Other services subscribe
consumer.run({
  eachMessage: async ({ message }) => {
    const event = JSON.parse(message.value);
    if (event.type === "user.created") sendWelcomeEmail(event.userId);
  },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is service discovery?
// A: Mechanism for services to find each other dynamically. In k8s, internal DNS (`http://users-svc`) resolves to current pod IPs. Other systems use Consul, etcd, Eureka.
// E: Hardcoded URLs break under autoscaling and pod restarts. Service discovery is a foundation primitive — you usually get it from your orchestrator.
// code:
// k8s — service DNS
fetch("http://users-svc.default.svc.cluster.local/users");
fetch("http://users-svc/users");   // shorter, same namespace

// Consul example
const consul = require("consul")();
const services = await consul.health.service("users");
const url = `http://${services[0].Service.Address}:${services[0].Service.Port}`;

// Client-side load balancing
const instances = await discover("users-svc");
const target = instances[Math.floor(Math.random() * instances.length)];

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the API Gateway pattern?
// A: A single entry point that routes external traffic to internal services. Handles auth, rate limiting, response aggregation, protocol translation, and CORS. Hides internal architecture from clients.
// E: Don't put business logic in the gateway. Use products like Kong, Traefik, AWS API Gateway, or build a thin gateway with Express/Fastify.
// code:
// Simple gateway with http-proxy-middleware
const { createProxyMiddleware } = require("http-proxy-middleware");

app.use(authenticate);
app.use(rateLimit);

app.use("/api/users", createProxyMiddleware({ target: "http://users-svc", changeOrigin: true }));
app.use("/api/orders", createProxyMiddleware({ target: "http://orders-svc" }));

// Aggregation
app.get("/api/dashboard", async (req, res) => {
  const [user, orders] = await Promise.all([
    fetch(`http://users-svc/users/${req.user.id}`).then(r => r.json()),
    fetch(`http://orders-svc/orders?userId=${req.user.id}`).then(r => r.json()),
  ]);
  res.json({ user, orders });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the Circuit Breaker pattern?
// A: Wraps a remote call. If it fails repeatedly, the breaker "opens" — short-circuiting subsequent calls (fast-fail). After a cooldown, it tries again ("half-open"). Prevents cascading failures.
// E: Library: `opossum`. Configure thresholds (error rate, timeout) and fallbacks. Pair with retries and bulkheads for resilience.
// code:
const CircuitBreaker = require("opossum");

const breaker = new CircuitBreaker(callPaymentService, {
  timeout: 3000,
  errorThresholdPercentage: 50,
  resetTimeout: 30_000,
});

breaker.fallback(() => ({ status: "fallback" }));

breaker.on("open",     () => console.warn("circuit OPEN"));
breaker.on("halfOpen", () => console.warn("HALF-OPEN"));
breaker.on("close",    () => console.warn("CLOSED"));

const result = await breaker.fire(args);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you implement retries with exponential backoff?
// A: On retryable errors (network, 5xx, timeout), retry with increasing delays + jitter. Cap attempts and total time. Distinguish retryable from non-retryable (4xx — fixing won't help).
// E: Retries amplify load — combine with circuit breakers. Idempotency is a requirement — POSTs must be safe to retry (use idempotency keys).
// code:
async function retry(fn, { tries = 3, baseMs = 200, maxMs = 30_000 } = {}) {
  for (let i = 0; i < tries; i++) {
    try { return await fn(); }
    catch (err) {
      if (!isRetryable(err) || i === tries - 1) throw err;
      const wait = Math.min(baseMs * 2 ** i + Math.random() * 100, maxMs);
      await new Promise(r => setTimeout(r, wait));
    }
  }
}

function isRetryable(err) {
  if (err.code === "ECONNREFUSED" || err.code === "ETIMEDOUT") return true;
  if (err.status >= 500) return true;
  return false;
}

// Idempotency for POSTs
const idempotencyKey = crypto.randomUUID();
await retry(() => fetch("/charge", {
  method: "POST",
  headers: { "Idempotency-Key": idempotencyKey },
  body: JSON.stringify(payload),
}));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is distributed tracing?
// A: Tracking a single request across many services. Each service propagates a trace ID; spans are recorded with timing. Visualize as a flame graph showing where time was spent.
// E: Standards: OpenTelemetry (vendor-neutral). Backends: Jaeger, Tempo, Datadog APM. Critical for debugging latency and errors in distributed systems.
// code:
// OpenTelemetry setup
const { NodeSDK } = require("@opentelemetry/sdk-node");
const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");
const { getNodeAutoInstrumentations } = require("@opentelemetry/auto-instrumentations-node");

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: "http://otel-collector:4318/v1/traces" }),
  instrumentations: [getNodeAutoInstrumentations()],
});
sdk.start();

// Trace context propagation
import { trace, context } from "@opentelemetry/api";

const tracer = trace.getTracer("orders");

async function placeOrder(req) {
  return await tracer.startActiveSpan("placeOrder", async (span) => {
    try {
      span.setAttribute("user.id", req.user.id);
      const result = await processOrder(req);
      span.end();
      return result;
    } catch (err) {
      span.recordException(err);
      span.end();
      throw err;
    }
  });
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you handle distributed transactions (saga pattern)?
// A: A saga is a sequence of local transactions; if one fails, run compensating actions to undo the previous ones. Two styles: choreography (events trigger next steps) and orchestration (a coordinator drives the flow).
// E: True ACID across services is rare and expensive. Sagas trade consistency for availability — eventual consistency with explicit compensation.
// code:
// Orchestration — orchestrator service drives flow
async function placeOrder(order) {
  try {
    await ordersSvc.create(order);
    try {
      await paymentsSvc.charge(order.payment);
      try {
        await inventorySvc.reserve(order.items);
      } catch (err) {
        await paymentsSvc.refund(order.payment);
        throw err;
      }
    } catch (err) {
      await ordersSvc.cancel(order.id);
      throw err;
    }
  } catch (err) {
    /* fail */
  }
}

// Choreography — events
// orders.created → payments.charge listener
// payments.charged → inventory.reserve listener
// inventory.reserve_failed → payments.refund listener

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the Bulkhead pattern?
// A: Isolate resources between operations to prevent failures in one from exhausting capacity for others. Like ship compartments — flooding in one doesn't sink the whole ship.
// E: In Node: separate connection pools per critical dep, separate worker pools per task type, separate Node processes for noisy-neighbor isolation.
// code:
// Separate DB pools by criticality
const criticalPool = new Pool({ ..., max: 30 });   // payment writes
const reportingPool = new Pool({ ..., max: 5 });   // analytics queries

// Separate worker pools
const fastPool = new Piscina({ filename: "./fast.js", maxThreads: 4 });
const slowPool = new Piscina({ filename: "./slow.js", maxThreads: 2 });

// Concurrency limit per upstream
const limit = pLimit(10);
async function callExternal(req) {
  return limit(() => fetch(`http://other-svc${req.path}`));
}

// k8s — separate deployments per workload
// kind: Deployment
// metadata: { name: orders-api }       resources: cpu/mem
// kind: Deployment
// metadata: { name: orders-worker }    different resources
