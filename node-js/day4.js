// Interview Questions - Answers
// Day 4 (Easy) - HTTP Module Basics

// Q: 1. How do you create an HTTP server with the `http` module?
// A: Use `http.createServer(handler)` where handler receives `(req, res)`. Call `server.listen(port)` to start. Each request gets fresh objects.
// E: Foundation under Express/Fastify. For real apps, use a framework — built-in `http` requires you to handle parsing, routing, errors yourself.
// code:
const http = require("http");

const server = http.createServer((req, res) => {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ url: req.url, method: req.method }));
});

server.listen(3000, () => {
  console.log("listening on :3000");
});

// Graceful shutdown
process.on("SIGTERM", () => server.close());

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the request object (`req`)?
// A: `IncomingMessage` — a readable stream containing request data: `req.method`, `req.url`, `req.headers`, plus body chunks (need to be read/parsed).
// E: The body isn't auto-parsed. For JSON/form bodies, accumulate chunks and parse, or use middleware (Express body-parser).
// code:
const http = require("http");

http.createServer(async (req, res) => {
  console.log(req.method, req.url);
  console.log(req.headers["user-agent"]);

  // Read body
  let body = "";
  for await (const chunk of req) body += chunk;

  if (req.headers["content-type"] === "application/json") {
    try {
      const parsed = JSON.parse(body);
      // ...
    } catch { /* invalid JSON */ }
  }

  res.end("ok");
}).listen(3000);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the response object (`res`)?
// A: `ServerResponse` — a writable stream. Use `res.writeHead(code, headers)`, `res.setHeader`, `res.write(chunk)`, `res.end([data])` to build responses.
// E: Always end the response. Set Content-Type. Use `statusCode` for the status. Once headers are sent, you can't change them.
// code:
res.writeHead(200, { "Content-Type": "text/html" });
res.end("<h1>Hello</h1>");

// Or step-by-step
res.statusCode = 201;
res.setHeader("Content-Type", "application/json");
res.setHeader("X-Custom", "value");
res.write('{"id":1');
res.write(',"name":"Alice"}');
res.end();

// Streaming
res.writeHead(200, { "Content-Type": "application/json" });
fs.createReadStream("./big.json").pipe(res);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you make HTTP requests from Node.js?
// A: Modern: built-in `fetch` (Node 18+). Classic: `http.get` / `http.request`. Popular libraries: `axios`, `got`, `undici` (the implementation behind native fetch).
// E: Prefer `fetch` for simple cases. `undici` for performance. `axios` for legacy/feature-richness. Don't roll your own HTTP client.
// code:
// fetch (Node 18+)
const res = await fetch("https://api.example.com/users");
const users = await res.json();

// http.request — POST
const http = require("http");
const req = http.request({
  hostname: "api.example.com",
  path: "/users",
  method: "POST",
  headers: { "Content-Type": "application/json" },
}, (res) => {
  let body = "";
  res.on("data", c => body += c);
  res.on("end", () => console.log(body));
});
req.write(JSON.stringify({ name: "Alice" }));
req.end();

// axios
const axios = require("axios");
const { data } = await axios.post("https://api/...", { name });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between HTTP and HTTPS in Node?
// A: `http` runs over plaintext TCP. `https` adds TLS encryption — needs a cert and private key. APIs are nearly identical.
// E: In production, terminate TLS at a reverse proxy (nginx, Cloudflare) rather than inside Node. It's simpler, often faster, and centralizes cert management.
// code:
const https = require("https");
const fs = require("fs");

const options = {
  key: fs.readFileSync("./key.pem"),
  cert: fs.readFileSync("./cert.pem"),
};

https.createServer(options, (req, res) => {
  res.end("secure");
}).listen(443);

// Better — proxy in front (nginx terminates TLS)
// nginx: listen 443 ssl; proxy_pass http://localhost:3000;
// node: plain http on 3000

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle different HTTP methods (GET, POST, etc.)?
// A: In raw `http`, branch on `req.method`. Frameworks like Express provide `.get()`, `.post()`, etc. methods that map URLs + verbs to handlers.
// E: Distinguish idempotent (GET, PUT, DELETE) from non-idempotent (POST). Match REST semantics for predictable APIs.
// code:
// Raw http
http.createServer((req, res) => {
  const { method, url } = req;
  if (method === "GET" && url === "/users") return list(req, res);
  if (method === "POST" && url === "/users") return create(req, res);
  if (method === "GET" && /^\/users\/\d+$/.test(url)) return get(req, res);
  res.statusCode = 404;
  res.end("not found");
}).listen(3000);

// Express
app.get("/users", list);
app.post("/users", create);
app.get("/users/:id", get);
app.put("/users/:id", update);
app.delete("/users/:id", remove);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you parse query parameters?
// A: Built-in `URL` class — `new URL(req.url, "http://example.com").searchParams`. Or `querystring` module (deprecated in favor of URL).
// E: Use the `URL` API, not regex. Handles encoding, repeated keys, and edge cases correctly.
// code:
const http = require("http");

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const q = url.searchParams.get("q");
  const limit = url.searchParams.get("limit") ?? "10";

  res.end(JSON.stringify({ q, limit }));
}).listen(3000);

// /search?q=node → { q: "node", limit: "10" }

// Express auto-parses
app.get("/search", (req, res) => {
  res.json({ q: req.query.q, limit: req.query.limit });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle request bodies (JSON, form data)?
// A: In raw `http`, accumulate `data` events and parse manually. With Express, use built-in middleware (`express.json()`, `express.urlencoded()`).
// E: Always set body-size limits — unbounded reads can DoS your server. Validate parsed data before using.
// code:
// Raw http
http.createServer(async (req, res) => {
  let body = "";
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1e6) { res.statusCode = 413; return res.end("too large"); }
    body += chunk;
  }
  const data = JSON.parse(body);
  // ...
}).listen(3000);

// Express
const express = require("express");
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.post("/users", (req, res) => {
  console.log(req.body);   // already parsed
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between `res.send()` and `res.end()`?
// A: `res.end()` is the raw `http` method — ends the response with optional data. Express's `res.send()` is higher-level: sets Content-Type, handles strings/objects/Buffers, calls `end()`.
// E: In Express, prefer `res.json()` for JSON, `res.send()` for HTML/text, `res.end()` for streaming completion.
// code:
// Raw http
res.end("hello");
res.end(Buffer.from([0x48, 0x69]));
res.end();

// Express
res.send("hello");                  // text/html
res.send({ ok: true });              // application/json
res.send(Buffer.from("..."));        // application/octet-stream
res.json({ ok: true });              // explicit JSON
res.status(404).json({ error: "not found" });

// Streaming end
fs.createReadStream("./big").pipe(res);   // pipe handles end()

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you serve static files?
// A: Raw http: read file with `fs`, set Content-Type by extension, pipe to response. Express: `app.use(express.static("public"))`.
// E: Use `etag`, `last-modified`, and caching headers for performance. In production, serve static files via a CDN or reverse proxy — much faster than Node.
// code:
// Express
const express = require("express");
const app = express();
app.use(express.static("public", {
  maxAge: "1d",
  etag: true,
  immutable: true,
}));
// Files in public/ served at /

// Raw — minimal
const fs = require("fs");
const path = require("path");

http.createServer((req, res) => {
  const file = path.join("./public", req.url);
  if (!file.startsWith(path.resolve("./public"))) {
    res.statusCode = 403; return res.end("forbidden");   // path traversal guard
  }
  fs.createReadStream(file)
    .on("error", () => { res.statusCode = 404; res.end("not found"); })
    .pipe(res);
}).listen(3000);
