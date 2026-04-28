// Interview Questions - Answers
// Day 12 (Medium) - Middleware

// Q: 1. What is middleware in Express?
// A: A function with signature `(req, res, next)` that sits in the request-response pipeline. It can read/modify the request or response, end the cycle, or call `next()` to pass control to the next middleware.
// E: Middleware is the core extensibility mechanism. Compose features (logging, auth, parsing) by stacking middleware.
// code:
function logger(req, res, next) {
  console.log(`${req.method} ${req.url}`);
  next();   // hand off to next middleware/handler
}

app.use(logger);
app.get("/", (req, res) => res.send("ok"));

// Path-scoped
app.use("/api", logger);

// Per-route
app.get("/admin", logger, isAdmin, adminPanel);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between application-level and router-level middleware?
// A: `app.use(...)` registers middleware on the whole application. `router.use(...)` registers on a Router instance — only runs for that Router's routes. Use Router-level for feature-scoped concerns.
// E: Combine both: app-level for cross-cutting concerns (logging, CORS, body parsing), router-level for per-feature concerns (auth on `/admin`).
// code:
// App-level
app.use(express.json());
app.use(cors());
app.use(logger);

// Router-level
const adminRouter = express.Router();
adminRouter.use(requireAuth);     // applies to all admin routes
adminRouter.use(requireAdminRole);
adminRouter.get("/users", listUsers);
adminRouter.get("/settings", settings);

app.use("/admin", adminRouter);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is an error-handling middleware?
// A: A middleware with FOUR arguments: `(err, req, res, next)`. Express recognizes the arity and routes errors to it. Forward errors via `next(err)` from any middleware.
// E: Define error handlers LAST. Always send a response — don't leave the request hanging.
// code:
// At the END of middleware/routes
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || "server error",
  });
});

// Forward error
app.get("/fail", (req, res, next) => {
  const err = new Error("nope");
  err.status = 400;
  next(err);
});

// async — catch and forward
app.get("/async", async (req, res, next) => {
  try { await dangerous(); res.json({ ok: true }); }
  catch (err) { next(err); }
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you handle async errors in Express middleware?
// A: Express 4 doesn't auto-catch promise rejections — you must `try/catch` and `next(err)`. Express 5 (alpha) does. Or use a wrapper like `express-async-errors`.
// E: Forgetting this is a common bug — the request hangs, the client times out. Use a wrapper or upgrade to Express 5.
// code:
// Manual
app.get("/u/:id", async (req, res, next) => {
  try {
    const u = await db.find(req.params.id);
    res.json(u);
  } catch (err) { next(err); }
});

// Wrapper helper
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

app.get("/u/:id", wrap(async (req, res) => {
  const u = await db.find(req.params.id);
  res.json(u);
}));

// Library
require("express-async-errors");
app.get("/u/:id", async (req, res) => { /* throws auto-caught */ });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the order of middleware execution?
// A: Top-to-bottom in the order they are registered. Each middleware either responds (ending the chain) or calls `next()`. `next(err)` skips to the next ERROR handler.
// E: Order matters. Body parsers BEFORE route handlers; auth BEFORE protected routes; error handlers LAST.
// code:
app.use(logger);              // 1. log every request
app.use(express.json());       // 2. parse body
app.use("/api", apiRouter);    // 3. routes
app.use(notFound);             // 4. no route matched (404)
app.use(errorHandler);         // 5. error sink

// Skip to error handler
app.get("/", (req, res, next) => {
  next(new Error("oops"));     // → errorHandler
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you write reusable middleware?
// A: Export a factory that returns a middleware function — accepts options to configure behavior. Standard pattern in Express ecosystem.
// E: Examples: `cors({ origin })`, `multer({ dest })`, `rateLimit({ max, windowMs })`. Make middleware configurable, not hardcoded.
// code:
function requireRole(role) {
  return function (req, res, next) {
    if (!req.user) return res.status(401).json({ error: "auth" });
    if (req.user.role !== role) return res.status(403).json({ error: "forbidden" });
    next();
  };
}

app.get("/admin", requireRole("admin"), adminPanel);
app.get("/owner", requireRole("owner"), ownerPanel);

// Factory pattern
function rateLimit({ max = 100, windowMs = 60_000 } = {}) {
  const hits = new Map();
  return function (req, res, next) {
    const ip = req.ip;
    const now = Date.now();
    const list = (hits.get(ip) || []).filter(t => t > now - windowMs);
    list.push(now);
    hits.set(ip, list);
    if (list.length > max) return res.status(429).end();
    next();
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What are common middleware libraries?
// A: `helmet` (security headers), `cors` (CORS), `morgan` (request logging), `compression` (gzip), `cookie-parser`, `express-session`, `express-rate-limit`, `multer` (uploads), `passport` (auth strategies).
// E: Audit each before adding — ecosystem changes fast. Some Express 4 middleware doesn't work with Express 5; check compatibility.
// code:
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const compression = require("compression");
const cookieParser = require("cookie-parser");

app.use(helmet());
app.use(cors({ origin: "https://app.com", credentials: true }));
app.use(morgan("combined"));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How does middleware communicate via `req`?
// A: Attach properties to `req` (or `res.locals`). Subsequent middleware/handlers read them. Standard pattern: auth middleware sets `req.user`; logging sets `req.id`.
// E: Avoid mutating sensitive data. For typed apps (TypeScript), declare augmentations of `Request`. Don't overload — too many props on req hurt readability.
// code:
// Auth middleware
async function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) return res.status(401).end();
  try {
    req.user = await verify(token);   // attach
    next();
  } catch { res.status(401).end(); }
}

// Downstream uses req.user
app.get("/me", authenticate, (req, res) => {
  res.json({ user: req.user });
});

// res.locals — for view rendering
app.use((req, res, next) => {
  res.locals.year = new Date().getFullYear();
  next();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you create a 404 handler?
// A: Place a middleware AFTER all routes that sends a 404. Express only reaches it when no route matched.
// E: Distinguish API 404s (JSON) from page 404s (HTML). Don't mix concerns; have separate handlers per mounted Router.
// code:
// After all routes
app.use((req, res) => {
  res.status(404).json({ error: "not found", path: req.path });
});

// Per-API
const apiRouter = express.Router();
apiRouter.get("/users", list);
apiRouter.use((req, res) => res.status(404).json({ error: "api not found" }));
app.use("/api", apiRouter);

// HTML for non-API
app.get("*", (req, res) => {
  res.status(404).sendFile(path.join(__dirname, "public/404.html"));
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the difference between `next()`, `next("route")`, and `next(err)`?
// A: `next()` calls the next matching middleware. `next("route")` skips remaining middleware in the current matched route and tries to match the next route. `next(err)` jumps to the first error-handling middleware.
// E: `next("route")` is rare — useful for conditional dispatch within a single route definition.
// code:
app.get("/auth", (req, res, next) => {
  if (req.user.role === "admin") next("route");   // skip to next handler
  else next();                                     // continue here
}, (req, res) => {
  res.send("non-admin");
});

app.get("/auth", (req, res) => {
  res.send("admin");
});

// next(err)
app.use((req, res, next) => {
  if (req.bad) return next(new Error("bad"));
  next();
});
