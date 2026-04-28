// Interview Questions - Answers
// Day 23 (Hard) - Security in Node.js

// Q: 1. What are the most important security considerations for Node apps?
// A: Input validation, parameterized DB queries, secure session/JWT handling, HTTPS only, secure headers (helmet), rate limiting, dependency hygiene, secrets management, least privilege, regular audits.
// E: OWASP Top 10 maps directly. Most CVEs in Node apps are from third-party deps — track them.
// code:
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cors = require("cors");

app.use(helmet());                                    // headers
app.use(cors({ origin: ALLOW_ORIGINS, credentials: true }));
app.use(rateLimit({ windowMs: 60_000, max: 100 })); // rate limit
app.use(express.json({ limit: "1mb" }));              // body size

// HTTPS only
app.use((req, res, next) => {
  if (!req.secure && process.env.NODE_ENV === "production") {
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  }
  next();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you securely manage secrets and configuration?
// A: NEVER commit secrets to git. Use environment variables loaded from .env (dev) or secret managers (Vault, AWS Secrets Manager, GCP, k8s Secrets) in production. Validate at startup.
// E: Rotate keys regularly. Limit who can read prod secrets. Use short-lived credentials when possible (assume-role, IAM, IRSA).
// code:
// .env (gitignored)
DATABASE_URL=postgres://...
JWT_SECRET=changeme
STRIPE_KEY=sk_live_xxx

// Validation at startup
const z = require("zod");
const env = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  NODE_ENV: z.enum(["development", "production"]).default("development"),
}).parse(process.env);

// AWS Secrets Manager
const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");
const client = new SecretsManagerClient({ region: "us-east-1" });
const data = await client.send(new GetSecretValueCommand({ SecretId: "prod/db" }));
const { username, password } = JSON.parse(data.SecretString);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you prevent SQL injection in Node?
// A: Parameterized queries (placeholders) — never string-concatenate user input. ORMs/query builders do this automatically.
// E: For dynamic identifiers (table/column names), use a strict allowlist; placeholders only escape values, not identifiers.
// code:
// VULNERABLE
db.query(`SELECT * FROM users WHERE name = '${req.body.name}'`);

// SAFE — placeholders
db.query("SELECT * FROM users WHERE name = $1", [req.body.name]);
db.query("SELECT * FROM users WHERE name = ?", [req.body.name]);

// ORM
await prisma.user.findFirst({ where: { name: req.body.name } });

// Identifiers — allowlist
const ALLOWED_SORT = ["created_at", "updated_at", "id"];
if (!ALLOWED_SORT.includes(sortField)) throw new Error("invalid sort");
db.query(`SELECT * FROM users ORDER BY ${sortField}`);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you prevent NoSQL injection (MongoDB)?
// A: Validate types — reject objects where strings are expected. Some libraries auto-handle this (Mongoose schemas). Use schema validation (`zod`, `joi`) on request bodies.
// E: Classic attack: `{ $gt: "" }` matches everything. If `req.body.password` is an object, query becomes `{ password: { $gt: "" } }` — login bypass.
// code:
// VULNERABLE
const user = await db.users.findOne({ name: req.body.name });
// req.body.name = { $gt: "" } → returns first user

// SAFE — type-validate
const { name } = z.object({ name: z.string() }).parse(req.body);
const user = await db.users.findOne({ name });

// Or sanitize
const sanitize = require("mongo-sanitize");
const safe = sanitize(req.body);

// Mongoose schema enforces types
const UserSchema = new Schema({ name: { type: String, required: true } });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does `helmet` middleware help?
// A: Sets HTTP headers that mitigate common attacks: `Content-Security-Policy` (XSS), `X-Frame-Options` (clickjacking), `Strict-Transport-Security` (force HTTPS), `X-Content-Type-Options`, `Referrer-Policy`, etc.
// E: Default helmet covers most needs. Customize CSP for your app — too strict breaks functionality, too loose defeats the purpose.
// code:
const helmet = require("helmet");

app.use(helmet());     // sane defaults

// Custom CSP
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "https://cdn.example.com"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", "data:", "https:"],
    connectSrc: ["'self'", "https://api.example.com"],
  },
}));

// HSTS
app.use(helmet.hsts({ maxAge: 31536000, includeSubDomains: true, preload: true }));

// Disable specific
app.use(helmet({ contentSecurityPolicy: false }));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you implement rate limiting?
// A: Track requests per client (IP, user, API key) in a window. Reject when over limit (429). Express middleware: `express-rate-limit`. Distributed: store counters in Redis with TTL.
// E: Layer rate limits — global (DDoS), per-IP, per-user, per-endpoint. Use sliding window or token bucket for fairness.
// code:
const rateLimit = require("express-rate-limit");

// Memory store (single instance only)
app.use("/api", rateLimit({
  windowMs: 60_000,
  max: 100,
  message: { error: "too many requests" },
  standardHeaders: true,
  legacyHeaders: false,
}));

// Redis store (distributed)
const RedisStore = require("rate-limit-redis");
app.use("/api", rateLimit({
  store: new RedisStore({ sendCommand: (...args) => redis.call(...args) }),
  windowMs: 60_000,
  max: 100,
}));

// Per-user (after auth middleware)
app.use(authenticate);
app.use(rateLimit({
  keyGenerator: (req) => req.user.id,
  max: 1000,
}));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle CORS securely?
// A: Use the `cors` middleware. Whitelist specific origins. For credentials, set `Access-Control-Allow-Credentials: true` AND a specific origin (not `*`). Validate origin per request if dynamic.
// E: Avoid `origin: "*"` for authenticated APIs. Don't reflect the request's origin without validating against an allowlist.
// code:
const cors = require("cors");

const ALLOWED = ["https://app.com", "https://admin.com"];

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl) — your call
    if (!origin || ALLOWED.includes(origin)) return cb(null, true);
    cb(new Error("CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400,
}));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you defend against prototype pollution attacks?
// A: Reject keys `__proto__`, `constructor`, `prototype` in user data. Use `Object.create(null)` for user-data maps. Update libraries with known CVEs (lodash, jQuery historically).
// E: Don't write your own deep merge — use audited libraries. Validate JSON input shapes with schemas (zod, ajv).
// code:
// Vulnerable merge
function merge(target, source) {
  for (const key in source) target[key] = source[key];
}
merge({}, JSON.parse('{"__proto__":{"isAdmin":true}}'));
({}.isAdmin);   // true — pollution!

// Safe — schema validation
const z = require("zod");
const schema = z.object({ name: z.string(), age: z.number() });
const safe = schema.parse(req.body);   // throws on extra/wrong keys

// JSON.parse with reviver
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);
const safe2 = JSON.parse(json, (key, value) => FORBIDDEN.has(key) ? undefined : value);

// Null-prototype map
const userData = Object.create(null);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you keep dependencies secure?
// A: Run `npm audit` regularly (and in CI). Use `npm-check-updates`, `dependabot`, `renovate`, `snyk` for automated PRs. Pin versions with lockfile. Avoid abandoned deps.
// E: Most security incidents in Node come from npm packages. Audit fewer, larger, well-maintained deps over many small ones.
// code:
// CI step
$ npm audit --audit-level=high
$ npm audit fix

// Automated updates — dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: "/"
    schedule: { interval: weekly }
    open-pull-requests-limit: 10

// Snyk in CI
$ npx snyk test
$ npx snyk monitor                  // continuous monitoring

// Lockfile-only for deterministic installs
$ npm ci

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you handle authentication token leaks?
// A: Short-lived access tokens (15 min) + long-lived refresh tokens (DB-stored). Implement a deny-list (revoked JTIs in Redis) for forced logout. Notify users of suspicious activity. Rotate secrets if compromised.
// E: Audit logs for token issuance and use. Detect anomalies (new IP, unusual endpoints). Multi-factor auth as a strong second line.
// code:
// JTI (JWT ID) for revocation
const jti = crypto.randomUUID();
const token = jwt.sign({ sub: user.id, jti }, SECRET, { expiresIn: "15m" });

// On logout — add to deny list until token expiry
async function logout(jti, exp) {
  const ttl = exp - Math.floor(Date.now() / 1000);
  await redis.set(`deny:${jti}`, "1", "EX", Math.max(ttl, 0));
}

// In auth middleware
async function authenticate(req, res, next) {
  try {
    const decoded = jwt.verify(token, SECRET);
    if (await redis.get(`deny:${decoded.jti}`)) {
      return res.status(401).json({ error: "revoked" });
    }
    req.user = decoded;
    next();
  } catch { res.status(401).end(); }
}

// Audit log
await db.audit.insert({
  type: "token-issued",
  userId: user.id,
  ip: req.ip,
  ua: req.headers["user-agent"],
  jti,
});
