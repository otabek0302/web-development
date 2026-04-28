// Interview Questions - Answers
// Day 28 (Hard) - Security

// Q: 1. What is Cross-Site Scripting (XSS)?
// A: An attacker injects malicious JS into a page that other users execute. Stored XSS: payload saved in DB. Reflected XSS: from URL params. DOM XSS: client-side from `innerHTML`/eval.
// E: Defense: NEVER trust user input in HTML. Use textContent (not innerHTML), template engines that auto-escape, and strict CSP headers.
// code:
// VULNERABLE
el.innerHTML = userComment;   // <img src=x onerror=alert(1)>

// SAFE
el.textContent = userComment;   // treated as text

// React — auto-escapes by default
<div>{userComment}</div>        // safe

// Dangerous explicit opt-in
<div dangerouslySetInnerHTML={{ __html: userHtml }} />   // sanitize first!

// Sanitize
import DOMPurify from "dompurify";
el.innerHTML = DOMPurify.sanitize(userHtml);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is Cross-Site Request Forgery (CSRF)?
// A: Attacker tricks a logged-in user's browser into sending a request to your site (e.g., transfer money). Browser auto-attaches cookies, so the request appears authenticated.
// E: Defenses: SameSite cookies (`Lax` default in modern browsers), CSRF tokens, custom headers checked server-side, double-submit cookies.
// code:
// Server (Express)
app.use(csurf());   // csurf middleware

app.post("/transfer", (req, res) => {
  // Body must include valid CSRF token
});

// Client must send the token
fetch("/transfer", {
  method: "POST",
  headers: {
    "X-CSRF-Token": token,
    "Content-Type": "application/json",
  },
  credentials: "include",
  body: JSON.stringify(data),
});

// SameSite cookie
res.cookie("session", id, { sameSite: "Lax", httpOnly: true, secure: true });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is Content Security Policy (CSP)?
// A: An HTTP header that tells the browser which sources of scripts, styles, images, etc. are allowed. A strong CSP mitigates XSS even if injection occurs.
// E: Use `script-src 'self' 'nonce-XXX'` instead of `unsafe-inline`. Report violations via `report-uri`/`report-to` for monitoring.
// code:
// Header
// Content-Security-Policy:
//   default-src 'self';
//   script-src 'self' 'nonce-rAnd0m';
//   style-src 'self' 'unsafe-inline';
//   img-src 'self' data: https:;
//   connect-src 'self' https://api.example.com;
//   frame-ancestors 'none';

// In HTML
<script nonce="rAnd0m">/* allowed */</script>
<script>/* blocked — no nonce */</script>

// Report-only mode for testing
// Content-Security-Policy-Report-Only: ...

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is prototype pollution?
// A: Modifying `Object.prototype` (or other built-ins) so all objects gain or change properties. Often via merge/clone utilities that walk into `__proto__`. Can lead to RCE in some apps.
// E: Defenses: validate keys (reject `__proto__`, `constructor`, `prototype`), use `Object.create(null)` for user-data maps, freeze prototypes.
// code:
// Vulnerable merge
function merge(target, source) {
  for (const k in source) {
    if (typeof source[k] === "object") {
      target[k] = target[k] || {};
      merge(target[k], source[k]);
    } else {
      target[k] = source[k];
    }
  }
}

merge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
({}).isAdmin;   // true!

// Safe
function safeMerge(target, source) {
  for (const k of Object.keys(source)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    /* ... */
  }
}

// Or null-prototype map
const data = Object.create(null);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. Why are `eval()` and `Function()` dangerous?
// A: They execute strings as code. If any portion comes from user input, attackers can run arbitrary JS in your app's origin. Also break CSP and prevent JIT optimizations.
// E: Almost never needed. Use `JSON.parse` for data, function references for behavior, dispatch tables for dynamic actions. CSP `unsafe-eval` should be avoided.
// code:
// VULNERABLE
eval(userInput);                 // executes anything
new Function(userInput)();       // same risk
setTimeout(userInput, 0);        // string form is eval-like

// Safe alternatives
JSON.parse(userJson);            // for data
const ops = { add, sub, mul };
ops[userOp](a, b);               // dispatch

// Templating without eval
import handlebars from "handlebars";
const html = handlebars.compile(template)(data);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is clickjacking and how do you prevent it?
// A: Attacker iframes your site and overlays it with a transparent UI to trick users into clicking. Defense: `X-Frame-Options: DENY` or CSP `frame-ancestors`.
// E: Frame-ancestors is more flexible (allows specific origins). Confirm critical actions with explicit re-auth or a captcha.
// code:
// Server response headers
// X-Frame-Options: DENY                       — never iframe
// X-Frame-Options: SAMEORIGIN                 — only own origin

// CSP (newer, preferred)
// Content-Security-Policy: frame-ancestors 'none'
// Content-Security-Policy: frame-ancestors 'self' https://partner.com

// JS frame-buster (legacy fallback)
if (top !== self) top.location = self.location;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you safely handle user-generated HTML?
// A: Sanitize with a vetted library like DOMPurify (whitelist tags/attributes, strip event handlers and `javascript:` URIs). NEVER write your own regex sanitizer.
// E: For markdown, use a parser that escapes inline HTML (or sanitize after rendering). Always sanitize on output, not input — context matters.
// code:
import DOMPurify from "dompurify";

const dirty = `<img src=x onerror=alert(1)> Hello`;
const clean = DOMPurify.sanitize(dirty);
el.innerHTML = clean;

// Configure
DOMPurify.sanitize(dirty, {
  ALLOWED_TAGS: ["b", "i", "a"],
  ALLOWED_ATTR: ["href"],
});

// Markdown — escape HTML in input, OR sanitize output
import { marked } from "marked";
import DOMPurify from "dompurify";
const html = DOMPurify.sanitize(marked(userMd));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is SQL injection (relevant for full-stack)?
// A: User input is concatenated into a SQL string, letting attackers alter the query. Defense: parameterized queries (placeholders), ORMs, or escaping libraries.
// E: Never build SQL with string concatenation, even "internal" code. Validate types/length but don't rely on validation alone.
// code:
// VULNERABLE
const q = `SELECT * FROM users WHERE name = '${name}'`;
// name = "' OR '1'='1" → returns all rows
db.query(q);

// SAFE — parameterized
db.query("SELECT * FROM users WHERE name = ?", [name]);
db.query("SELECT * FROM users WHERE name = $1", [name]);   // pg

// ORM
await db.user.findFirst({ where: { name } });   // Prisma

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is a timing attack?
// A: An attacker measures response time differences to infer secrets. Classic example: comparing strings byte-by-byte returns false at the first mismatch — fewer matches = faster fail.
// E: Defense: constant-time comparison for secrets (`crypto.timingSafeEqual`). Don't optimize early-return for sensitive comparisons.
// code:
// VULNERABLE
function check(input, secret) {
  return input === secret;        // can leak char-by-char timing
}

// SAFE — constant-time (Node)
const crypto = require("crypto");

function safeCheck(input, secret) {
  const a = Buffer.from(input);
  const b = Buffer.from(secret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Web Crypto API alternative
async function safeCheckWeb(input, secret) {
  const enc = new TextEncoder();
  const a = enc.encode(input);
  const b = enc.encode(secret);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the principle of least privilege in frontend code?
// A: Give code the minimum permissions/data it needs. Don't expose tokens to all components, don't load admin code for non-admins, restrict iframe APIs, scope cookies tightly.
// E: Defense in depth: even if one component is compromised, the blast radius is contained. Combine with CSP, SameSite cookies, and short-lived tokens.
// code:
// Bad — global token everywhere
window.token = adminToken;

// Better — scoped, short-lived
const apiClient = createClient({
  token: requestScopedToken,
  ttl: 5 * 60 * 1000,
});

// Only load admin code for admins
if (user.isAdmin) {
  const admin = await import("./admin.js");
  admin.init();
}

// HttpOnly cookies — JS can't read
res.cookie("session", id, {
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
  maxAge: 30 * 60 * 1000,
});

// CSP locks down what can run/load
