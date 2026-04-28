// Interview Questions - Answers
// Day 29 (Hard) - Advanced Express/Fastify Patterns

// Q: 1. What is Fastify and how does it compare to Express?
// A: Fastify is a Node web framework focused on speed and developer experience. Schema-based validation/serialization, plugin system, async-first. Benchmarks ~2-3x faster than Express for JSON APIs.
// E: For new performance-sensitive APIs, prefer Fastify. Express's ecosystem is bigger but slower. Both can serve identical patterns; Fastify has stricter contracts.
// code:
const Fastify = require("fastify");
const app = Fastify({ logger: true });

app.get("/users/:id", {
  schema: {
    params: { type: "object", properties: { id: { type: "integer" } } },
    response: {
      200: {
        type: "object",
        properties: { id: { type: "integer" }, name: { type: "string" } },
      },
    },
  },
}, async (req) => {
  return await db.users.find(req.params.id);
});

await app.listen({ port: 3000 });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the Fastify plugin system?
// A: A way to encapsulate functionality (routes, hooks, decorators) into self-contained modules. Plugins can register other plugins, building a hierarchical structure. Encapsulated by default — local changes don't leak.
// E: Use plugins for feature modules (users, auth, payments). Register at the right scope. The `fastify-plugin` wrapper opts out of encapsulation when shared decorators are needed.
// code:
// users-plugin.js
async function usersPlugin(fastify, opts) {
  fastify.get("/users/:id", async (req) => db.users.find(req.params.id));
  fastify.post("/users", async (req) => db.users.create(req.body));
}
module.exports = usersPlugin;

// app.js
app.register(usersPlugin, { prefix: "/api/users" });

// Shared decorator (skips encapsulation)
const fp = require("fastify-plugin");
const dbPlugin = fp(async (fastify) => {
  fastify.decorate("db", db);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you do schema validation with Fastify?
// A: Define JSON Schema for request body, params, query, headers, and response. Fastify validates inputs and serializes outputs (using `fast-json-stringify`). Errors auto-return 400.
// E: Schema-driven serialization is FAST and prevents accidental field leaks. Pair with `@sinclair/typebox` or `zod-to-json-schema` for TypeScript integration.
// code:
app.post("/users", {
  schema: {
    body: {
      type: "object",
      required: ["email", "name"],
      properties: {
        email: { type: "string", format: "email" },
        name: { type: "string", minLength: 1 },
        age: { type: "integer", minimum: 0 },
      },
      additionalProperties: false,
    },
    response: {
      201: {
        type: "object",
        properties: { id: { type: "integer" }, email: { type: "string" } },
      },
    },
  },
}, async (req, reply) => {
  const user = await db.users.create(req.body);
  reply.code(201);
  return user;
});

// Typebox (typed JSON Schema)
const { Type } = require("@sinclair/typebox");
const UserSchema = Type.Object({
  email: Type.String({ format: "email" }),
  name: Type.String({ minLength: 1 }),
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are Express vs Fastify hooks?
// A: Fastify hooks fire at specific points: `onRequest`, `preParsing`, `preValidation`, `preHandler`, `preSerialization`, `onSend`, `onResponse`, `onError`. Express has middleware (one-stage) and `app.on("...")`.
// E: Hooks give finer-grained control. Use `preHandler` for auth, `onSend` for response transformation, `onError` for centralized error handling.
// code:
// Auth via hook
app.addHook("preHandler", async (req, reply) => {
  if (req.routerPath?.startsWith("/admin") && !req.user?.isAdmin) {
    reply.code(403).send({ error: "forbidden" });
    return;
  }
});

// Logging
app.addHook("onResponse", async (req, reply) => {
  app.log.info({ duration: reply.elapsedTime }, "request done");
});

// Express equivalent
app.use(authMiddleware);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you implement request validation in Express?
// A: Express has no built-in validation. Use `zod`, `joi`, `express-validator`, `ajv`. Wrap as middleware that validates and rejects with 422 on errors.
// E: Validate at the boundary, not deep in handlers. Reject extra fields to prevent bypassing checks.
// code:
const { z } = require("zod");

const validate = (schema, where = "body") => (req, res, next) => {
  const result = schema.safeParse(req[where]);
  if (!result.success) {
    return res.status(422).json({ errors: result.error.issues });
  }
  req[where] = result.data;
  next();
};

const createUser = z.object({
  email: z.string().email(),
  name: z.string().min(1),
}).strict();   // reject extra keys

app.post("/users", validate(createUser), async (req, res) => {
  const u = await db.users.create(req.body);
  res.status(201).json(u);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you structure a large Node.js app?
// A: Feature-based modular structure — group by domain, not by type. Each feature module contains its routes, services, repos, and types. Shared code in `src/lib`. Single composition root wires it all up.
// E: Avoid `src/controllers/`, `src/services/`, `src/models/` (technical layering) — leads to scattered features. Prefer `src/users/`, `src/orders/`.
// code:
src/
  users/
    user.controller.js
    user.service.js
    user.repo.js
    user.schema.js
    index.js
  orders/
    order.controller.js
    ...
  shared/
    db.js
    auth.js
  app.js          // composition

// app.js
const { usersRouter } = require("./users");
const { ordersRouter } = require("./orders");

app.use("/users", usersRouter);
app.use("/orders", ordersRouter);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you implement dependency injection?
// A: Pass dependencies via constructor or factory. Or use a DI container (`tsyringe`, `awilix`). Improves testability — swap real deps for mocks.
// E: Don't go overboard. Plain constructor injection works for most apps. Containers help when graphs are large or you want lifecycle management.
// code:
// Manual DI (preferred for most apps)
class UserService {
  constructor({ db, logger, mailer }) {
    this.db = db; this.logger = logger; this.mailer = mailer;
  }
  async create(data) {
    const u = await this.db.users.create(data);
    await this.mailer.sendWelcome(u.email);
    return u;
  }
}

// Composition root
const userService = new UserService({ db, logger, mailer });

// awilix container
const { createContainer, asClass, InjectionMode } = require("awilix");
const container = createContainer({ injectionMode: InjectionMode.CLASSIC });
container.register({
  userService: asClass(UserService).singleton(),
  db: asValue(db),
});
const svc = container.resolve("userService");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle async-context (e.g., request ID, user) in handlers?
// A: Pass through req object (simple, explicit) or use Node's `AsyncLocalStorage` to access from anywhere in the call chain (logger, DB layer) without threading through every function.
// E: AsyncLocalStorage is performant and supported across `await`. Use for cross-cutting concerns; don't use as a global state replacement.
// code:
const { AsyncLocalStorage } = require("async_hooks");
const als = new AsyncLocalStorage();

app.use((req, res, next) => {
  als.run({ requestId: req.id, user: req.user }, () => next());
});

// Anywhere downstream
function dbQuery(sql, params) {
  const ctx = als.getStore();
  logger.info({ requestId: ctx?.requestId }, "db query");
  return pool.query(sql, params);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you implement API versioning?
// A: URL prefix (`/v1/...`), header (`API-Version: 2`), or media type (`Accept: application/vnd.app.v2+json`). URL prefix is the most discoverable and tooled-friendly.
// E: Plan migration: keep old version alive while new stabilizes. Add `Sunset` header to deprecated versions. Document the timeline.
// code:
// URL prefix
const v1 = require("./api/v1");
const v2 = require("./api/v2");
app.use("/api/v1", v1);
app.use("/api/v2", v2);

// Header
app.use("/api", (req, res, next) => {
  const v = req.headers["api-version"] || "1";
  if (v === "1") return v1Router(req, res, next);
  if (v === "2") return v2Router(req, res, next);
  res.status(400).json({ error: "unsupported version" });
});

// Sunset deprecated
app.use("/api/v1", (req, res, next) => {
  res.set("Sunset", "Sat, 01 Jan 2025 00:00:00 GMT");
  res.set("Deprecation", "true");
  res.set("Link", "</api/v2>; rel=successor-version");
  next();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you handle long-running requests?
// A: For quick tasks (<30s), keep the request open. For longer jobs, accept the request, return a job ID immediately, and process async. Client polls or subscribes for completion.
// E: HTTP timeouts (load balancer, proxy) often kill connections after 30-60s. Long-running requests are fragile — use queues/jobs.
// code:
// Async job pattern
app.post("/jobs/import", async (req, res) => {
  const id = await db.jobs.insert({ status: "queued" });
  await queue.add("import", { id, ...req.body });
  res.status(202).json({ id, status: "queued", checkUrl: `/jobs/${id}` });
});

app.get("/jobs/:id", async (req, res) => {
  const job = await db.jobs.find(req.params.id);
  if (!job) return res.status(404).end();
  res.json(job);
});

// Worker
new Worker("import", async (job) => {
  await db.jobs.update(job.data.id, { status: "running" });
  try {
    const result = await processImport(job.data);
    await db.jobs.update(job.data.id, { status: "done", result });
  } catch (err) {
    await db.jobs.update(job.data.id, { status: "failed", error: err.message });
  }
});

// Better UX — websocket/SSE for completion notification
