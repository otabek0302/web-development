// Interview Questions - Answers
// Day 15 (Medium) - Authentication & JWT

// Q: 1. What is authentication vs authorization?
// A: Authentication = "who are you" (verifying identity, e.g., login). Authorization = "what can you do" (permissions, role checks). They are separate concerns and often handled by separate middleware.
// E: Authenticate FIRST (load user), then authorize (check permission). Never trust client-supplied roles or IDs.
// code:
// Authentication — sets req.user
async function authenticate(req, res, next) {
  const token = extractToken(req);
  try {
    req.user = await verifyToken(token);
    next();
  } catch { res.status(401).end(); }
}

// Authorization — checks role
function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) return res.status(403).end();
    next();
  };
}

app.get("/admin", authenticate, requireRole("admin"), adminPanel);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is a JWT (JSON Web Token)?
// A: A signed token with three base64url parts: header, payload, signature. Server signs it; client sends it back. Server verifies the signature without needing to look up server-side state.
// E: Stateless authentication trade-off: easy to scale, hard to revoke. Use SHORT expiration + refresh tokens to limit exposure.
// code:
// Header.Payload.Signature
// eyJhbGciOi...    eyJzdWIi...    SflKxw...

const jwt = require("jsonwebtoken");

const token = jwt.sign(
  { sub: user.id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: "15m" }
);

const payload = jwt.verify(token, process.env.JWT_SECRET);
// throws if invalid or expired

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you generate and verify JWTs in Node?
// A: Use `jsonwebtoken` library. `sign(payload, secret, options)` produces a token; `verify(token, secret)` validates and returns the payload. `decode` reads without verifying — never use for auth.
// E: Use a strong secret (32+ random bytes). For production, prefer asymmetric keys (RS256/ES256) when many services verify the same tokens.
// code:
const jwt = require("jsonwebtoken");

// Generate
function issueToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "15m", issuer: "myapp" }
  );
}

// Verify
function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET, { issuer: "myapp" });
}

// Asymmetric (better for microservices)
const privateKey = fs.readFileSync("./private.pem");
const publicKey  = fs.readFileSync("./public.pem");
jwt.sign(payload, privateKey, { algorithm: "RS256" });
jwt.verify(token, publicKey, { algorithms: ["RS256"] });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. Where should you store JWTs on the client?
// A: Two main options: (1) HttpOnly + Secure cookie (safer — JS can't read it, immune to XSS-stealing). (2) localStorage (vulnerable to XSS but easier for SPAs talking to APIs cross-origin).
// E: For new apps, prefer HttpOnly cookies + CSRF protection. Never store sensitive tokens in localStorage if you have an XSS surface.
// code:
// Cookie approach
res.cookie("token", token, {
  httpOnly: true,             // JS can't read
  secure: true,                // HTTPS only
  sameSite: "Lax",             // CSRF mitigation
  maxAge: 15 * 60 * 1000,
  path: "/",
});

// Server reads
app.use(require("cookie-parser")());
const token = req.cookies.token;

// localStorage (avoid for sensitive tokens)
// Vulnerable to XSS — anyone running JS in your origin can read it

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you implement a login flow with JWT?
// A: (1) User POSTs credentials. (2) Server validates against DB (bcrypt-compared password). (3) On success, server issues a JWT (and optional refresh token) and sets cookies or returns JSON. (4) Client sends JWT on subsequent requests.
// E: Always rate-limit login. Always use bcrypt/argon2 for password hashing — NEVER store plaintext or use MD5/SHA1.
// code:
const bcrypt = require("bcrypt");

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await db.users.findByEmail(email);
  if (!user) return res.status(401).end();

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).end();

  const token = jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: "15m" });
  res.cookie("token", token, { httpOnly: true, secure: true, sameSite: "Lax" });
  res.json({ user: { id: user.id, email: user.email } });
});

// Hash on signup
const hash = await bcrypt.hash(plaintext, 12);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is a refresh token and why use one?
// A: A long-lived token that obtains new short-lived access tokens. Reduces window of compromise — even if the access token leaks, it expires in minutes. The refresh token is stored more securely (often HttpOnly cookie + DB record).
// E: Refresh tokens are typically stored in DB so they can be revoked. Rotate them on use (issue a new one each time, invalidate old).
// code:
// On login
const accessToken = jwt.sign({ sub: user.id }, SECRET, { expiresIn: "15m" });
const refreshToken = randomBytes(32).toString("hex");
await db.refreshTokens.insert({ userId: user.id, token: refreshToken, expiresAt: ... });

res.cookie("access", accessToken, { httpOnly: true, secure: true });
res.cookie("refresh", refreshToken, { httpOnly: true, secure: true, path: "/refresh" });

// Refresh endpoint
app.post("/refresh", async (req, res) => {
  const old = req.cookies.refresh;
  const record = await db.refreshTokens.findByToken(old);
  if (!record || record.expiresAt < Date.now()) return res.status(401).end();

  await db.refreshTokens.delete(old);   // rotate
  const newRefresh = randomBytes(32).toString("hex");
  await db.refreshTokens.insert({ ... });

  const newAccess = jwt.sign({ sub: record.userId }, SECRET, { expiresIn: "15m" });
  res.cookie("access", newAccess, { ... });
  res.cookie("refresh", newRefresh, { ... });
  res.json({ ok: true });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is bcrypt and why use it?
// A: A password-hashing function designed to be slow and adaptive (cost factor). Salts each hash to prevent rainbow tables. Defends against brute-force by being computationally expensive.
// E: Use `bcrypt` (or `argon2`, modern alternative). Never use `md5`, `sha1`, or `sha256` for passwords — they're too fast.
// code:
const bcrypt = require("bcrypt");

// Hashing — at signup or password change
const hash = await bcrypt.hash(password, 12);   // cost factor 12

// Verification — at login
const ok = await bcrypt.compare(password, hash);   // constant-time compare

// argon2 (more modern)
const argon2 = require("argon2");
const hash2 = await argon2.hash(password);
const ok2 = await argon2.verify(hash2, password);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you protect routes with JWT authentication middleware?
// A: Write a middleware that extracts the token (from cookie or Authorization header), verifies it, and attaches the decoded payload to `req.user`. Apply to protected routes.
// E: Return 401 on missing/invalid token (not 403). Don't hide auth failures with 200 — surfaces errors clearly.
// code:
function authenticate(req, res, next) {
  const token = req.cookies?.access ||
                req.headers.authorization?.replace(/^Bearer\s+/, "");
  if (!token) return res.status(401).json({ error: "auth required" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "expired", code: "TOKEN_EXPIRED" });
    }
    res.status(401).json({ error: "invalid token" });
  }
}

app.get("/me", authenticate, (req, res) => {
  res.json({ user: req.user });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is OAuth2 and how does Node integrate with it?
// A: OAuth2 is an authorization framework where users grant your app limited access to their account on another service (Google, GitHub, etc.). The flow: redirect → user consents → callback with code → exchange code for token.
// E: Use `passport` with OAuth strategies, or modern alternatives like `Auth.js` (next-auth), `lucia-auth`, or your provider's SDK.
// code:
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;

passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_ID,
  clientSecret: process.env.GOOGLE_SECRET,
  callbackURL: "/auth/google/callback",
}, async (accessToken, refreshToken, profile, done) => {
  const user = await db.users.upsertFromGoogle(profile);
  done(null, user);
}));

app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));
app.get("/auth/google/callback",
  passport.authenticate("google", { session: false }),
  (req, res) => {
    const token = jwt.sign({ sub: req.user.id }, SECRET, { expiresIn: "15m" });
    res.cookie("access", token, { httpOnly: true, secure: true });
    res.redirect("/");
  }
);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are common JWT security pitfalls?
// A: Weak secrets, accepting "alg: none" tokens (some libs default-allow!), no expiration, storing in localStorage (XSS exposure), no revocation list, missing signature verification (`decode` instead of `verify`).
// E: Always specify `algorithms` in verify. Use HTTPS only. Set short expiration. Implement a deny-list for forced logout. Audit dependencies regularly.
// code:
// BAD — accepts any algorithm, including 'none'
jwt.verify(token, secret);

// GOOD — pin algorithm
jwt.verify(token, secret, { algorithms: ["HS256"] });

// BAD — never expires
jwt.sign(payload, secret);

// GOOD — short-lived
jwt.sign(payload, secret, { expiresIn: "15m" });

// BAD — decoding without verification (no security check)
jwt.decode(token);   // returns payload, no signature check

// GOOD — verify
jwt.verify(token, secret, { algorithms: ["HS256"] });

// Revocation list (for logout / compromise)
await redis.set(`deny:${jti}`, "1", "EX", 900);
if (await redis.get(`deny:${decoded.jti}`)) throw new Error("revoked");
