// Interview Questions - Answers
// Day 14 (Medium) - Error Handling in Express

// Q: 1. How does Express handle errors by default?
// A: If a route or middleware throws (sync) or calls `next(err)`, Express looks for the next error-handling middleware (4-arg signature). If none is found, Express's default handler returns a 500 with the stack (in dev) or generic message (in prod, when NODE_ENV=production).
// E: Always define a custom error handler — better logging, sanitized responses, monitoring integration.
// code:
// Default behavior
app.get("/sync-throw", (req, res) => {
  throw new Error("oops");           // Express catches sync throws
});

// Manual forward
app.get("/explicit", (req, res, next) => {
  next(new Error("oops"));
});

// Custom handler — at the END
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you create a custom error class?
// A: Extend `Error`, set `name` and any custom fields (status, code). Use `instanceof` in the error handler to dispatch behavior.
// E: A small hierarchy (HttpError, ValidationError, NotFoundError) keeps handlers clean. Don't put sensitive details in `message` — they may end up in client responses.
// code:
class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

class NotFoundError extends HttpError {
  constructor(resource) {
    super(404, `${resource} not found`, "NOT_FOUND");
    this.name = "NotFoundError";
  }
}

class ValidationError extends HttpError {
  constructor(errors) {
    super(422, "validation failed", "VALIDATION");
    this.errors = errors;
  }
}

// Usage
app.get("/u/:id", async (req, res, next) => {
  const u = await db.find(req.params.id);
  if (!u) throw new NotFoundError("user");
  res.json(u);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you handle async errors?
// A: Express 4 doesn't auto-catch promise rejections. Wrap handlers in try/catch + `next(err)`, use a wrapper, or `express-async-errors` library. Express 5 (alpha) handles them automatically.
// E: Forgetting this is the most common Express bug. The request hangs until the client times out.
// code:
// Manual try/catch
app.get("/u/:id", async (req, res, next) => {
  try {
    const u = await db.find(req.params.id);
    res.json(u);
  } catch (err) {
    next(err);
  }
});

// Wrapper helper
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

app.get("/u/:id", wrap(async (req, res) => {
  const u = await db.find(req.params.id);
  if (!u) throw new NotFoundError("user");
  res.json(u);
}));

// Library — patches Express to auto-catch
require("express-async-errors");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you structure a centralized error handler?
// A: One handler maps known error types to status codes and response bodies; logs unknown errors as 500. Hides stack traces in production. Optionally reports to monitoring (Sentry, Datadog).
// E: Keep the handler pure — accept err, return response. Side effects (logging, reporting) go through helpers for testability.
// code:
function errorHandler(err, req, res, next) {
  // Known error types
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, code: err.code });
  }
  if (err instanceof ValidationError) {
    return res.status(422).json({ error: err.message, details: err.errors });
  }
  if (err.name === "ZodError") {
    return res.status(422).json({ error: "validation", details: err.issues });
  }

  // Unknown — server error
  reportError(err, req);   // monitoring
  const dev = process.env.NODE_ENV !== "production";
  res.status(500).json({
    error: "internal server error",
    ...(dev && { message: err.message, stack: err.stack }),
  });
}

app.use(errorHandler);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you handle 404s for unmatched routes?
// A: Place a middleware AFTER all routes that creates a "not found" error and forwards it to the error handler. Or directly send a 404 response.
// E: Going through the error handler keeps response shape consistent and lets you log 404s with the same pipeline as other errors.
// code:
// 404 handler — after all routes
app.use((req, res, next) => {
  next(new HttpError(404, `${req.method} ${req.path} not found`, "NOT_FOUND"));
});

// Error handler — after 404
app.use(errorHandler);

// Or direct response
app.use((req, res) => {
  res.status(404).json({ error: "not found", path: req.path });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you validate request data and return useful errors?
// A: Use a schema validator like `zod`, `joi`, `express-validator`, `ajv`. Validate at the route boundary; return 422 with structured details on failure.
// E: Validate body, params, query, and headers separately. Reject early — never trust user input.
// code:
const { z } = require("zod");

const createUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  age: z.number().int().min(0).optional(),
});

const validate = (schema, where) => (req, res, next) => {
  const result = schema.safeParse(req[where]);
  if (!result.success) {
    return res.status(422).json({
      error: "validation",
      details: result.error.issues,
    });
  }
  req[where] = result.data;     // typed/coerced
  next();
};

app.post("/users",
  validate(createUserSchema, "body"),
  async (req, res) => {
    const u = await db.users.create(req.body);
    res.status(201).json(u);
  });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle errors from third-party services?
// A: Wrap external calls; map their errors to your HttpError types. Distinguish retryable (network, 5xx) from non-retryable (4xx, validation). Add timeouts.
// E: Don't leak third-party error messages directly. Translate to your error vocabulary so clients see consistent shapes.
// code:
async function fetchUser(id) {
  let res;
  try {
    res = await fetch(`https://crm.com/users/${id}`, {
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    throw new HttpError(503, "CRM unreachable", "CRM_DOWN");
  }
  if (res.status === 404) throw new NotFoundError("user");
  if (res.status >= 500) throw new HttpError(502, "CRM error", "CRM_ERROR");
  if (!res.ok) throw new HttpError(res.status, "CRM bad response", "CRM_BAD");
  return res.json();
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle process-level errors (uncaught/unhandledRejection)?
// A: Listen to `process.on("uncaughtException")` and `process.on("unhandledRejection")`. Log, then exit (your state is unknown). A supervisor (pm2, systemd, k8s) restarts the process.
// E: Don't try to "recover" — the only safe action is to log and crash. Continuing risks corrupted state and data.
// code:
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT:", err);
  reportError(err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED:", reason);
  reportError(reason);
  process.exit(1);
});

// In Node 16+, unhandledRejection causes exit by default

// Dockerfile
// HEALTHCHECK ...
// k8s restarts on non-zero exit

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you implement graceful shutdown with error handling?
// A: On SIGTERM/SIGINT, stop accepting new requests, finish in-flight requests with a timeout, close DB connections, then exit. Track active requests so you can wait on them.
// E: Set a max wait time. If shutdown takes too long, force exit. k8s sends SIGKILL after grace period — better to exit cleanly first.
// code:
let shuttingDown = false;
const server = app.listen(3000);

app.use((req, res, next) => {
  if (shuttingDown) {
    res.set("Connection", "close");
    return res.status(503).json({ error: "shutting down" });
  }
  next();
});

async function shutdown(signal) {
  console.log("shutting down:", signal);
  shuttingDown = true;
  server.close();              // stop accepting

  // wait up to 30s for inflight to complete
  const deadline = Date.now() + 30_000;
  while (server.listening && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 100));
  }

  await db.close();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you log errors for observability?
// A: Use a structured logger (`pino`, `winston`). Include correlation IDs, request context, error details. Send to a centralized system (Datadog, ELK, Sentry).
// E: Avoid `console.log` in production. Structured (JSON) logs are queryable. Always log a request ID with each line so you can trace one request's full lifecycle.
// code:
const pino = require("pino");
const logger = pino();
const { randomUUID } = require("crypto");

// Request context
app.use((req, res, next) => {
  req.id = req.headers["x-request-id"] || randomUUID();
  req.log = logger.child({ requestId: req.id });
  res.set("X-Request-ID", req.id);
  next();
});

app.get("/u/:id", async (req, res, next) => {
  try {
    req.log.info({ id: req.params.id }, "fetching user");
    const u = await db.find(req.params.id);
    res.json(u);
  } catch (err) {
    req.log.error({ err }, "fetch failed");
    next(err);
  }
});

// Error handler
app.use((err, req, res, next) => {
  req.log.error({ err }, "error response");
  res.status(err.status || 500).json({ error: err.message });
});
