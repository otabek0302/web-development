// Interview Questions - Answers
// Day 1 (Easy) - Node.js Basics

// Q: 1. What is Node.js?
// A: Node.js is a JavaScript runtime built on Chrome's V8 engine. It runs JS outside the browser — typically on the server — using a single-threaded, non-blocking, event-driven model.
// E: Best for I/O-heavy apps (APIs, real-time, microservices). Not ideal for CPU-heavy work; use worker threads for that.
// code:
// hello.js
console.log("Hello from Node");
console.log("Version:", process.version);
console.log("Platform:", process.platform);

// Run: $ node hello.js

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How does Node.js differ from JavaScript in the browser?
// A: Node has APIs for filesystem, OS, networking, processes, and modules; the browser has DOM, fetch, Web APIs. Node uses libuv for I/O; browsers rely on the host's APIs. Globals differ: `global` (Node) vs `window` (browser).
// E: A lot of code is portable, but I/O and globals usually need adapters or runtime detection.
// code:
// Node-only
const fs = require("fs");
fs.readFileSync("./README.md");
process.env.NODE_ENV;
__dirname; __filename;

// Browser-only
document.querySelector("h1");
window.localStorage.getItem("token");

// Shared
console.log; setTimeout; Promise; fetch (Node 18+);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the V8 engine?
// A: V8 is Google's open-source JS engine, written in C++. It compiles JS to optimized machine code via JIT (Just-In-Time) compilation, manages memory, and runs the JS execution.
// E: Powers Chrome and Node.js (and Deno, Edge, Cloudflare Workers). Optimizations like inline caching and hidden classes are why JS-shape consistency matters.
// code:
// You don't interact with V8 directly, but you can inspect:
process.versions.v8;          // V8 version
process.memoryUsage();        // heap stats
process.cpuUsage();

// V8 flags via Node CLI
// node --max-old-space-size=4096 app.js
// node --inspect app.js       (debug)
// node --trace-gc app.js      (see GC)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `npm`?
// A: npm (Node Package Manager) is the default package manager for Node.js. Installs, updates, and removes dependencies; runs scripts; publishes packages.
// E: Alternatives: pnpm (faster, disk-efficient), yarn (better workspaces in v3+), bun (fast Node-compatible runtime+manager). All read package.json.
// code:
// $ npm init -y                  create package.json
// $ npm install express          add dep
// $ npm install -D vitest        add dev dep
// $ npm install -g nodemon       global tool
// $ npm uninstall pkg
// $ npm run dev                  run script
// $ npm test
// $ npm publish                  push to registry
// $ npm outdated                 list updates available
// $ npm audit                    security scan

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you create a basic HTTP server in Node.js?
// A: Use the built-in `http` module: create a server with a request handler, then `listen()` on a port. Each incoming request gets `(req, res)` objects.
// E: For real apps use Express/Fastify/Koa — handles parsing, routing, middleware. The raw `http` module is the foundation.
// code:
const http = require("http");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ message: "Hello", url: req.url }));
});

server.listen(3000, () => {
  console.log("listening on :3000");
});

// Test: $ curl http://localhost:3000/

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between `__dirname` and `__filename`?
// A: `__dirname` is the absolute directory path of the current module file. `__filename` is the absolute path including the filename. Both are CommonJS-only.
// E: In ES Modules, use `import.meta.url` and `fileURLToPath` to derive equivalents.
// code:
// CommonJS
console.log(__dirname);    // /Users/x/project/src
console.log(__filename);   // /Users/x/project/src/app.js

const path = require("path");
const config = require(path.join(__dirname, "config.json"));

// ES Module equivalent
import { fileURLToPath } from "url";
import { dirname } from "path";
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What are global objects in Node.js?
// A: Available everywhere without `require`: `global` (the global object), `process`, `Buffer`, `console`, `setTimeout/Interval/Immediate`, `__dirname`, `__filename` (CJS), `module`, `exports`, `require`.
// E: Node has fewer "real" globals than the browser. Each module has its own scope — top-level `var` doesn't leak to other files.
// code:
console.log(global);          // node global
process.argv;                  // CLI args
process.env.NODE_ENV;
Buffer.from("hi");
setImmediate(() => {});
queueMicrotask(() => {});

// Differences from browser
// global ≈ window
// no document, no DOM, no localStorage

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is non-blocking I/O?
// A: I/O operations (file, network, database) don't block the event loop. Node hands them to the OS/libuv, continues processing other tasks, and runs the callback when done.
// E: This is what makes Node efficient for I/O-bound work. Blocking calls (like `fs.readFileSync`) DO block — avoid them in hot paths.
// code:
// Non-blocking (good)
const fs = require("fs");
fs.readFile("./big.json", (err, data) => {
  console.log("done");
});
console.log("logs first");

// Blocking (bad in server code)
const data = fs.readFileSync("./big.json");
console.log("done");

// Promise-based
const fsp = require("fs/promises");
const data2 = await fsp.readFile("./big.json");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is `package.json`?
// A: The manifest of a Node project: name, version, dependencies, scripts, type (CJS/ESM), main entry, license. Created with `npm init`.
// E: Pin or range your deps deliberately. `engines` enforces a Node version. `private: true` prevents accidental publishing.
// code:
// package.json
{
  "name": "my-app",
  "version": "1.0.0",
  "type": "module",
  "main": "src/index.js",
  "scripts": {
    "dev": "node --watch src/index.js",
    "start": "node src/index.js",
    "test": "vitest"
  },
  "dependencies": {
    "express": "^4.18.0"
  },
  "devDependencies": {
    "vitest": "^1.0.0"
  },
  "engines": { "node": ">=18" }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you install and use an external package?
// A: Run `npm install <name>`. It downloads to `node_modules/`, adds to `package.json`, and updates `package-lock.json`. Import via `require()` or `import`.
// E: Commit `package-lock.json` for reproducible installs. `npm ci` (used in CI) installs exactly from the lock file.
// code:
// $ npm install lodash

// CommonJS
const _ = require("lodash");
_.chunk([1, 2, 3, 4], 2);    // [[1,2],[3,4]]

// ES Module
import _ from "lodash";
import { chunk } from "lodash";

// Specific subpath
import isEqual from "lodash/isEqual.js";

// Devops
// $ npm ci                 reproducible install in CI
// $ npm prune              remove unused deps
// $ npm dedupe             flatten tree
