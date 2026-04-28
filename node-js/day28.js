// Interview Questions - Answers
// Day 28 (Hard) - Deployment & CI/CD

// Q: 1. How do you containerize a Node.js app with Docker?
// A: Use a multi-stage Dockerfile: build stage installs deps and builds; runtime stage copies only what's needed. Use a small base image (`node:20-alpine`), run as non-root, and use `npm ci` for reproducible installs.
// E: Multi-stage cuts image size dramatically. Use `.dockerignore` to skip `node_modules`, `.git`, etc.
// code:
// Dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]

// .dockerignore
node_modules
.git
.env
*.log

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you write a CI pipeline for a Node app?
// A: Steps: checkout, setup Node + cache deps, install (`npm ci`), lint, test, build, security scan, build/push image, deploy. Run on every push and PR.
// E: Cache `~/.npm` between runs. Run jobs in parallel where possible. Fail fast — quick checks (lint) before slow ones (E2E).
// code:
// .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env: { POSTGRES_PASSWORD: pass }
        ports: ["5432:5432"]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
      - run: npm audit --audit-level=high
      - uses: docker/build-push-action@v5
        with: { tags: myapp:${{ github.sha }} }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you handle environment-specific configuration?
// A: 12-factor: read all config from env vars. Use different values per env (dev, staging, prod). Validate at startup. Inject via container env, k8s ConfigMaps/Secrets, or hosted platforms.
// E: Don't ship a `config.prod.json` — leaks secrets in source. Use ENV everywhere; let the platform inject values.
// code:
// app.js — reads env
const env = require("./config").parse(process.env);

// docker-compose.yml
services:
  app:
    image: myapp
    environment:
      NODE_ENV: production
      DATABASE_URL: postgres://...
      JWT_SECRET: ...

// k8s
apiVersion: v1
kind: Deployment
spec:
  template:
    spec:
      containers:
        - name: app
          envFrom:
            - configMapRef: { name: app-config }
            - secretRef:    { name: app-secrets }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are health checks and why do you need them?
// A: Endpoints the orchestrator probes to decide if your container is alive (`/live`) and ready for traffic (`/ready`). Failed liveness → restart. Failed readiness → remove from load balancer.
// E: Liveness: process responsive. Readiness: dependencies (DB, Redis) reachable. Don't fail liveness on DB down — restarting won't help.
// code:
app.get("/live", (req, res) => res.status(200).json({ ok: true }));

app.get("/ready", async (req, res) => {
  try {
    await Promise.all([
      pool.query("SELECT 1"),
      redis.ping(),
    ]);
    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

// k8s
livenessProbe:
  httpGet: { path: /live, port: 3000 }
  initialDelaySeconds: 10
  periodSeconds: 10
readinessProbe:
  httpGet: { path: /ready, port: 3000 }
  periodSeconds: 5

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you implement graceful shutdown?
// A: On SIGTERM, stop accepting new requests, finish in-flight, close connections, then exit. Tracks active requests and waits up to a deadline. k8s sends SIGTERM and waits before SIGKILL.
// E: Without graceful shutdown, in-flight requests are dropped — users see errors during deploys. Match `terminationGracePeriodSeconds` to your shutdown deadline.
// code:
let shuttingDown = false;
const server = app.listen(3000);

app.use((req, res, next) => {
  if (shuttingDown) {
    res.set("Connection", "close");
    return res.status(503).end();
  }
  next();
});

async function shutdown(signal) {
  console.log("shutting down:", signal);
  shuttingDown = true;
  server.close();

  const deadline = Date.now() + 25_000;
  while (server.listening && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 100));
  }

  await pool.end();
  await redis.quit();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));

// k8s — give it 30s to clean up
spec:
  terminationGracePeriodSeconds: 30

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle zero-downtime deployments?
// A: Rolling deploys: gradually replace old pods with new. Health checks gate progress. Combined with graceful shutdown, no requests drop. Strategies: rolling, blue-green, canary.
// E: Backwards-compatible API/DB changes are essential. Add columns before reading them; deprecate before removing. "Expand and contract" pattern.
// code:
// k8s rolling deploy
spec:
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0   // never reduce capacity
      maxSurge: 1         // add 1 extra pod during rollout

// Blue-green
// blue and green environments live in parallel
// switch DNS / load balancer to green; rollback = switch back

// Canary
// deploy new version to 5% of traffic
// observe; if good, ramp to 100%

// DB migrations: expand-then-contract
// 1. Add new column (deploy code that writes BOTH)
// 2. Backfill
// 3. Switch reads to new column
// 4. Remove old column (later deploy)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle secrets in CI/CD?
// A: Store secrets in CI provider's encrypted secret store (GitHub Secrets, GitLab CI variables). Never echo them. Use OIDC to assume cloud roles instead of long-lived keys.
// E: Rotate any leaked secret immediately. Audit logs to detect leaks. Use short-lived tokens (OIDC) over static keys.
// code:
// GitHub Actions
- run: deploy.sh
  env:
    AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}     // bad — long-lived
    AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}

// Better — OIDC (no static creds)
- uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::123:role/GitHubActions
    aws-region: us-east-1
- run: aws s3 sync ...

// Don't echo secrets
- run: echo "$SECRET"   // BAD
- run: echo "::add-mask::$VAL"   // mask in logs

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is observability and what should you instrument?
// A: Three pillars: metrics (numeric, time-series — Prometheus), logs (events — ELK, Loki), traces (request flows — Jaeger). Standard: OpenTelemetry. Instrument: HTTP requests, errors, latency, business events.
// E: Without observability, production is a black box. Add it from day one — retrofitting is painful.
// code:
// OpenTelemetry — auto-instrument
const { NodeSDK } = require("@opentelemetry/sdk-node");
const { getNodeAutoInstrumentations } = require("@opentelemetry/auto-instrumentations-node");

new NodeSDK({
  instrumentations: [getNodeAutoInstrumentations()],
}).start();

// Prometheus metrics
const promClient = require("prom-client");
const register = promClient.register;
promClient.collectDefaultMetrics();

const httpDuration = new promClient.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration",
  labelNames: ["method", "route", "status"],
});

app.use((req, res, next) => {
  const end = httpDuration.startTimer();
  res.on("finish", () => end({ method: req.method, route: req.route?.path, status: res.statusCode }));
  next();
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you do structured logging?
// A: Output JSON logs with consistent fields: timestamp, level, message, request ID, error code. Use `pino` (fast) or `winston`. Send to a centralized log system (Loki, ELK, Datadog).
// E: Avoid `console.log`. Include correlation IDs to trace requests across services. Don't log secrets — sanitize sensitive fields.
// code:
const pino = require("pino");
const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  formatters: {
    level: (label) => ({ level: label }),
  },
});

logger.info({ userId: 1 }, "user signed in");
// {"level":"info","time":..., "userId":1, "msg":"user signed in"}

// Request-scoped child logger
const { randomUUID } = require("crypto");
app.use((req, res, next) => {
  req.id = req.headers["x-request-id"] || randomUUID();
  req.log = logger.child({ requestId: req.id });
  next();
});

// Redact sensitive fields
const logger2 = pino({
  redact: ["req.headers.authorization", "*.password", "*.creditCard"],
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you implement feature flags / staged rollouts?
// A: Use a flag service (LaunchDarkly, Unleash, GrowthBook) or a simple DB-backed table. Flags can be percentage-based, user-specific, or environment-specific. Decouple deploys from releases.
// E: Plan removal — flags accumulate as tech debt. Wrap features behind flags so you can disable them without redeploying.
// code:
// Simple flag service
async function isEnabled(flag, context) {
  const config = await getFlagConfig(flag);
  if (!config) return false;
  if (config.users?.includes(context.userId)) return true;
  return Math.random() * 100 < config.percentage;
}

// In code
if (await isEnabled("new-checkout", { userId: req.user.id })) {
  return newCheckout(req);
}
return oldCheckout(req);

// LaunchDarkly
const ld = require("launchdarkly-node-server-sdk").init(SDK_KEY);
const enabled = await ld.variation("new-checkout", { key: req.user.id }, false);

// Cleanup planning — TODO/follow-up to remove old code
// "Remove `new-checkout` flag and old code by 2025-06-01"
