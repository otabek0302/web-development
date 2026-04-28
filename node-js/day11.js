// Interview Questions - Answers
// Day 11 (Medium) - Express.js Basics

// Q: 1. What is Express.js?
// A: A minimal, unopinionated web framework for Node.js. Adds routing, middleware, and request/response helpers on top of the built-in `http` module.
// E: De facto standard for Node web apps. Alternatives: Fastify (faster, schema-first), Koa (next-gen, async-native), Hono (edge-friendly), NestJS (opinionated, DI-heavy).
// code:
const express = require("express");
const app = express();

app.use(express.json());

app.get("/", (req, res) => res.send("Hello"));

app.get("/users/:id", (req, res) => {
  res.json({ id: req.params.id });
});

app.listen(3000, () => console.log("on :3000"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you define routes in Express?
// A: Use HTTP-method functions (`app.get`, `.post`, `.put`, `.delete`, etc.) with a path and one or more handlers. `:param` defines path params; `*`/regex matches patterns.
// E: Group related routes in a `Router` for modularity. Order matters — Express matches the FIRST route that fits.
// code:
app.get("/users", listUsers);
app.post("/users", createUser);
app.get("/users/:id", getUser);
app.put("/users/:id", updateUser);
app.delete("/users/:id", deleteUser);

// Multiple handlers
app.get("/admin", isAuth, isAdmin, adminPanel);

// Router
const userRouter = express.Router();
userRouter.get("/", listUsers);
userRouter.get("/:id", getUser);
app.use("/users", userRouter);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are route parameters and query strings?
// A: Path params (`:id`) become `req.params.id`. Query string (`?q=foo`) is in `req.query`. Both are strings — coerce/validate before use.
// E: Validate with libraries like `zod` or `joi`. Don't trust user input.
// code:
// /users/42?include=posts
app.get("/users/:id", (req, res) => {
  req.params.id;          // "42"
  req.query.include;      // "posts"
});

// Multiple
app.get("/u/:userId/posts/:postId", (req, res) => {
  req.params;             // { userId, postId }
});

// Validation
const z = require("zod");
const schema = z.object({ id: z.coerce.number().int().positive() });

app.get("/users/:id", (req, res) => {
  const { id } = schema.parse(req.params);    // throws if invalid
  // ...
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you handle different HTTP methods in Express?
// A: Use the corresponding method on the app or router: `.get()`, `.post()`, `.put()`, `.delete()`, `.patch()`, `.options()`. `app.all()` matches any method.
// E: Follow REST conventions: GET = read, POST = create, PUT = full replace, PATCH = partial update, DELETE = remove.
// code:
app.get("/items", list);          // read all
app.get("/items/:id", get);        // read one
app.post("/items", create);        // create
app.put("/items/:id", replace);    // full replace
app.patch("/items/:id", update);   // partial update
app.delete("/items/:id", remove);  // delete

// Match all
app.all("/admin/*", requireAuth);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you parse JSON request bodies in Express?
// A: Use the built-in `express.json()` middleware. It parses `application/json` bodies into `req.body`. Set a sensible size limit.
// E: Returns 400 Bad Request automatically on malformed JSON. Combine with `express.urlencoded()` for form posts.
// code:
const express = require("express");
const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.post("/users", (req, res) => {
  console.log(req.body);   // already parsed
  res.status(201).json({ ok: true });
});

// File uploads — use multer
const multer = require("multer");
const upload = multer({ dest: "./uploads" });
app.post("/upload", upload.single("file"), (req, res) => {
  res.json({ file: req.file });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you return JSON responses?
// A: `res.json(obj)` serializes and sets `Content-Type: application/json`. `res.status(code).json(...)` chains a status code. Returns immediately — don't combine with `res.send` after.
// E: Use a consistent envelope (e.g., `{ data, error }`) so clients always know the shape.
// code:
app.get("/users/:id", async (req, res) => {
  const user = await db.find(req.params.id);
  if (!user) return res.status(404).json({ error: "not found" });
  res.json({ data: user });
});

// Errors
res.status(400).json({ error: "bad request" });
res.status(500).json({ error: "server error" });

// Set headers + JSON
res.status(201)
  .set("Location", `/users/${user.id}`)
  .json({ data: user });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the Express Router?
// A: A modular, mountable mini-app. Define routes, middleware, and params on a Router and mount it on the main app via `app.use("/path", router)`.
// E: Used to organize large apps by feature/resource. Each Router has its own middleware chain.
// code:
// routes/users.js
const router = require("express").Router();

router.use((req, res, next) => { console.log("user route"); next(); });
router.get("/", listUsers);
router.get("/:id", getUser);
router.post("/", createUser);

module.exports = router;

// app.js
const userRouter = require("./routes/users");
app.use("/api/users", userRouter);
// → /api/users, /api/users/:id

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you serve static files in Express?
// A: `express.static("public")` serves files from a directory at the request path. Configure caching, fallthrough, and dotfile handling via options.
// E: In production, serve static assets from a CDN. Use immutable caching for hashed file names.
// code:
const express = require("express");
const path = require("path");

app.use(express.static(path.join(__dirname, "public")));
// /index.html → public/index.html

// With prefix
app.use("/static", express.static("public"));
// /static/logo.svg → public/logo.svg

// With cache
app.use("/assets", express.static("dist/assets", {
  maxAge: "1y",
  immutable: true,
  etag: true,
}));

// SPA fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public/index.html"));
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you set response headers?
// A: `res.set(name, value)` or `res.setHeader(name, value)`. `res.set({...})` sets multiple. Common: CORS, cache, content-type, redirects.
// E: Don't manually set Content-Type if using `res.json`/`res.send` — they handle it. Set security headers via `helmet`.
// code:
res.set("X-Custom", "value");
res.set({
  "Cache-Control": "no-store",
  "X-Frame-Options": "DENY",
});

// CORS
res.set("Access-Control-Allow-Origin", "https://app.com");

// Use helmet for security headers
const helmet = require("helmet");
app.use(helmet());     // sane defaults

// CSP
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
  },
}));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you redirect users in Express?
// A: `res.redirect(url)` sends a 302 redirect. `res.redirect(301, url)` for permanent. `res.redirect("back")` returns to the Referer.
// E: Use 301 for permanent moves (search engines pass link equity); 302 for temporary; 303 for "see other" after a POST.
// code:
res.redirect("/login");                // 302 → /login
res.redirect(301, "/new-url");          // permanent
res.redirect(303, "/success");          // see other (PRG pattern)

// Back to referer
res.redirect("back");                   // Referer header

// External
res.redirect("https://other.com");

// After login
app.post("/login", async (req, res) => {
  await login(req.body);
  res.redirect("/dashboard");
});
