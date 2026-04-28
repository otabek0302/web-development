// Interview Questions - Answers
// Day 13 (Medium) - Routing & REST APIs

// Q: 1. What is REST?
// A: Representational State Transfer — an architectural style for APIs. Resources are identified by URLs; HTTP methods (GET, POST, PUT, PATCH, DELETE) describe operations; representations are typically JSON; statelessness is enforced.
// E: REST guidelines, not a protocol. Most "REST" APIs are actually RPC-style. True REST involves HATEOAS (hypermedia links). Pragmatic REST is more common.
// code:
// Resource: users
GET    /users              // list
POST   /users              // create
GET    /users/42           // get one
PUT    /users/42           // full replace
PATCH  /users/42           // partial update
DELETE /users/42           // delete

// Sub-resources
GET    /users/42/posts     // user's posts
POST   /users/42/posts     // create post for user

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you design clean REST URLs?
// A: Use plural nouns for collections (`/users`), HTTP verbs for actions (don't put `getUsers` in URL). Filter via query strings. Version with prefix `/v1/...`.
// E: Avoid `/createUser`, `/getUserById`. Avoid deep nesting beyond 2 levels — flatten with query params or include relations.
// code:
// Good
GET /users?status=active&limit=20&page=2
GET /users/42/posts
POST /posts (with userId in body)

// Avoid
GET /getAllUsers           // verb in URL
GET /users/42/posts/3/comments/5/likes   // too deep

// Versioning
/api/v1/users
/api/v2/users

// Or via header
// API-Version: 2

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What HTTP status codes should an API return?
// A: 2xx success, 3xx redirect, 4xx client error, 5xx server error. Common: 200 OK, 201 Created, 204 No Content, 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable, 429 Too Many Requests, 500 Internal Server Error.
// E: 401 vs 403: 401 = "no/invalid auth", 403 = "authenticated but not allowed". Use 422 for validation errors over 400 if your client distinguishes them.
// code:
// Create
res.status(201).json(user);

// Update with no body
res.status(204).end();

// Validation error
res.status(422).json({ errors: [{ field: "email", msg: "invalid" }] });

// Auth
res.status(401).json({ error: "auth required" });
res.status(403).json({ error: "forbidden" });

// Conflict
res.status(409).json({ error: "email already exists" });

// Rate limit
res.status(429).set("Retry-After", "60").end();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you implement pagination?
// A: Two main styles. Offset: `?page=2&limit=20`. Cursor: `?after=<id>&limit=20`. Cursor is faster and stable for changing data; offset is simpler.
// E: Offset breaks when data changes mid-pagination. For infinite scroll and large feeds, prefer cursor-based pagination.
// code:
// Offset
app.get("/users", async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const offset = (page - 1) * limit;

  const [items, total] = await Promise.all([
    db.users.find().limit(limit).skip(offset),
    db.users.count(),
  ]);

  res.json({
    data: items,
    page, limit,
    total, totalPages: Math.ceil(total / limit),
  });
});

// Cursor
app.get("/users", async (req, res) => {
  const after = req.query.after;
  const limit = Math.min(Number(req.query.limit) || 20, 100);

  const items = await db.users
    .find(after ? { id: { $gt: after } } : {})
    .limit(limit + 1);

  const hasMore = items.length > limit;
  const data = items.slice(0, limit);
  res.json({ data, nextCursor: hasMore ? data[data.length - 1].id : null });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you handle filtering, sorting, and searching?
// A: Use query parameters. Filtering: `?status=active`. Sorting: `?sort=-createdAt` (- for desc). Searching: `?q=foo`. Validate against an allowlist of fields.
// E: Don't pass arbitrary query params to the database — opens injection. Whitelist fields and operators.
// code:
const ALLOWED_SORT = ["createdAt", "name", "id"];

app.get("/users", async (req, res) => {
  const { status, q, sort = "-createdAt", limit = 20 } = req.query;

  const filter = {};
  if (status) filter.status = String(status);
  if (q) filter.$text = { $search: String(q) };

  const sortField = sort.replace(/^-/, "");
  if (!ALLOWED_SORT.includes(sortField)) return res.status(400).end();
  const sortDir = sort.startsWith("-") ? -1 : 1;

  const items = await db.users.find(filter)
    .sort({ [sortField]: sortDir })
    .limit(Math.min(Number(limit), 100));

  res.json({ data: items });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is content negotiation?
// A: The client tells the server what response format it wants via the `Accept` header; the server picks one (JSON, XML, HTML). Express's `res.format()` helps.
// E: Most modern APIs are JSON-only. But RSS/Atom feeds and legacy APIs still use it. Always send `Content-Type` to match.
// code:
app.get("/users/:id", (req, res) => {
  const user = await db.find(req.params.id);
  res.format({
    "application/json": () => res.json(user),
    "application/xml":  () => res.send(toXml(user)),
    "text/html":        () => res.send(`<h1>${user.name}</h1>`),
    default:            () => res.status(406).end(),
  });
});

// Client requests
// Accept: application/json
// Accept: application/xml; q=1.0, application/json; q=0.5

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle CORS?
// A: Cross-Origin Resource Sharing — browsers block JS from reading responses from another origin unless the server allows it via headers. Use the `cors` middleware in Express.
// E: For credentials (cookies), `Access-Control-Allow-Origin` cannot be `*` — must be a specific origin, and `Allow-Credentials: true` must be set.
// code:
const cors = require("cors");

// Permissive
app.use(cors());

// Specific origin
app.use(cors({
  origin: "https://app.example.com",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
}));

// Multiple origins
const allowed = ["https://app.com", "https://admin.com"];
app.use(cors({
  origin: (origin, cb) => allowed.includes(origin) ? cb(null, true) : cb(new Error("CORS")),
  credentials: true,
}));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle file uploads?
// A: Use `multer` middleware, which parses `multipart/form-data` and stores files (memory or disk). Add file size and type limits to prevent abuse.
// E: For larger files, stream directly to S3 or cloud storage rather than buffering. Always validate MIME type AND file extension.
// code:
const multer = require("multer");

// Disk storage with size limit
const upload = multer({
  dest: "./uploads/",
  limits: { fileSize: 5 * 1024 * 1024 },   // 5 MB
  fileFilter: (req, file, cb) => {
    const ok = ["image/jpeg", "image/png"].includes(file.mimetype);
    cb(null, ok);
  },
});

app.post("/upload", upload.single("avatar"), (req, res) => {
  res.json({ filename: req.file.filename, size: req.file.size });
});

// Multiple files
app.post("/photos", upload.array("photos", 10), (req, res) => {
  res.json({ count: req.files.length });
});

// Memory storage
const memUpload = multer({ storage: multer.memoryStorage() });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you version your API?
// A: URL prefix (`/v1/...`, `/v2/...`), header (`API-Version: 2`), or accept header (`Accept: application/vnd.app.v2+json`). URL prefix is simplest and most discoverable.
// E: Plan migration: keep v1 alive while v2 stabilizes; deprecate with sunset headers.
// code:
// URL prefix
const v1 = require("./routes/v1");
const v2 = require("./routes/v2");
app.use("/api/v1", v1);
app.use("/api/v2", v2);

// Header
app.use((req, res, next) => {
  req.apiVersion = req.headers["api-version"] || "1";
  next();
});

// Sunset header on deprecated versions
app.use("/api/v1", (req, res, next) => {
  res.set("Sunset", "Sat, 01 Jan 2025 00:00:00 GMT");
  res.set("Deprecation", "true");
  next();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you document REST APIs?
// A: Use OpenAPI/Swagger — a standard schema describing endpoints, request/response shapes, and auth. Generate from code (decorators) or write YAML/JSON. Tools render docs and generate clients.
// E: Document AS YOU code — drift is the enemy. Tools: `swagger-jsdoc`, `tsoa`, `zod-to-openapi`, `@asteasolutions/zod-to-openapi`.
// code:
// openapi.yml
openapi: 3.0.0
info: { title: My API, version: 1.0.0 }
paths:
  /users/{id}:
    get:
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer }
      responses:
        '200':
          description: User
          content:
            application/json:
              schema: { $ref: '#/components/schemas/User' }

// Express integration
const swaggerUi = require("swagger-ui-express");
const spec = require("./openapi.json");
app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));
