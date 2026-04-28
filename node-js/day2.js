// Interview Questions - Answers
// Day 2 (Easy) - Modules & require

// Q: 1. What is the CommonJS module system?
// A: Node's original module system. `require("./mod")` synchronously loads a module; `module.exports` exposes values. Each file is wrapped in a function so its top-level `var`s don't leak.
// E: Synchronous, dynamic (require can be conditional), and the de facto Node legacy. ES Modules (ESM) are the modern alternative.
// code:
// math.js
function add(a, b) { return a + b; }
function sub(a, b) { return a - b; }
module.exports = { add, sub };
// or: exports.add = add; exports.sub = sub;
// or: module.exports.add = add; (same thing)

// app.js
const math = require("./math");
math.add(1, 2);

// Destructure
const { add } = require("./math");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the difference between `module.exports` and `exports`?
// A: Both initially refer to the same object. Reassigning `module.exports = ...` changes what's exported. Reassigning `exports = ...` only changes the local binding — has NO effect on what the module exports.
// E: Common bug. Always use `module.exports = X` to replace; or `exports.x = X` to add a property.
// code:
// Works
module.exports = function () { return "hi"; };
module.exports.foo = 1;

// BUG — has no effect on what require returns
exports = function () { return "hi"; };

// Fine — adds a property
exports.foo = 1;
exports.bar = 2;

// require gets module.exports
// require("./mod") → original module.exports unless reassigned

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the difference between `require` and `import`?
// A: `require` (CommonJS): synchronous, dynamic, runtime resolution. `import` (ESM): asynchronous, static, parse-time resolution. ESM enables tree-shaking and top-level await.
// E: Node supports both. Use ESM for new projects (`"type": "module"` or `.mjs`). Interop works but has gotchas.
// code:
// CJS
const fs = require("fs");
const utils = require("./utils");

// ESM
import fs from "fs";
import { readFile } from "fs/promises";
import utils, { helper } from "./utils.js";    // .js required in ESM
import * as utils from "./utils.js";

// Dynamic ESM (await import)
const mod = await import("./mod.js");

// CJS dynamic require
if (cond) require("./optional");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How does the module resolution algorithm work?
// A: For relative paths (`./`, `../`), Node looks for the file with `.js`/`.json`/`.node` extensions, or an `index.js` in a directory. For bare names (`express`), it walks up `node_modules/` directories.
// E: Look up Node's docs for the full list. ESM is stricter — it requires file extensions and respects `package.json` `exports`.
// code:
// Resolution order for require("./util")
// 1. ./util (exact)
// 2. ./util.js
// 3. ./util.json
// 4. ./util.node
// 5. ./util/index.js
// 6. ./util/package.json (main field)

// require("express")
// Walks up: ./node_modules/express, ../node_modules/express, ../../...

// Resolve programmatically
const path = require.resolve("express");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the module cache?
// A: Node caches modules after first load. Subsequent `require` calls return the same instance. So modules act as singletons within a process.
// E: Useful for shared state. Mutating a cached module affects all importers — be deliberate. Tests may need to clear the cache.
// code:
// counter.js
let count = 0;
module.exports = {
  inc: () => ++count,
  get: () => count,
};

// fileA.js
require("./counter").inc();    // count = 1

// fileB.js — same instance
require("./counter").get();    // 1

// Inspect cache
console.log(Object.keys(require.cache));

// Clear (rarely needed outside tests)
delete require.cache[require.resolve("./counter")];

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `package.json`'s `main` vs `exports` field?
// A: `main` is the legacy single entry point. `exports` (modern) defines a map of public paths and supports conditional exports for CJS/ESM/types/Node version.
// E: Use `exports` for new packages — it's stricter (subpaths not in the map are not importable) and enables dual CJS/ESM packages.
// code:
// package.json
{
  "name": "mypkg",
  "main": "lib/index.cjs",      // legacy
  "exports": {
    ".": {
      "import": "./lib/index.mjs",
      "require": "./lib/index.cjs",
      "types": "./lib/index.d.ts"
    },
    "./utils": "./lib/utils.mjs",
    "./package.json": "./package.json"
  }
}

// Consumers
import pkg from "mypkg";
import utils from "mypkg/utils";
// import x from "mypkg/private"; — blocked

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you create your own module?
// A: Any `.js` file is a module. Export values via `module.exports` (CJS) or `export` (ESM). Other files `require`/`import` them.
// E: Keep modules small and focused. One concern per file. Use an `index.js` to re-export when grouping is helpful.
// code:
// utils/string.js (CJS)
function capitalize(s) { return s[0].toUpperCase() + s.slice(1); }
module.exports = { capitalize };

// utils/index.js — barrel
module.exports = {
  ...require("./string"),
  ...require("./number"),
};

// app.js
const { capitalize } = require("./utils");

// ESM equivalent
// utils/string.js
export const capitalize = (s) => s[0].toUpperCase() + s.slice(1);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What are circular dependencies and how does Node handle them?
// A: Module A requires B, and B requires A. Node returns whatever the requested module has exported SO FAR — meaning some bindings may be incomplete (`undefined`). The first load wins; cyclic loads see partial state.
// E: Avoid via refactoring (extract shared code to a third module). If unavoidable, defer access via functions instead of top-level reads.
// code:
// a.js
const b = require("./b");
console.log("a sees b:", b.value);   // may be undefined!
module.exports = { value: "A" };

// b.js
const a = require("./a");
console.log("b sees a:", a.value);   // may be undefined!
module.exports = { value: "B" };

// Workaround — lazy access
// a.js
exports.useB = () => require("./b").value;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is a "barrel" file?
// A: An `index.js` that re-exports many modules from a directory, letting consumers import many things from one path.
// E: Convenient but can hurt tree-shaking and slow imports if huge. Prefer named exports and avoid massive barrels in libraries.
// code:
// services/index.js
module.exports = {
  user: require("./user"),
  auth: require("./auth"),
  email: require("./email"),
};

// app.js
const { user, auth } = require("./services");

// ESM
// services/index.js
export * from "./user.js";
export * from "./auth.js";
export { default as email } from "./email.js";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you load JSON in Node.js?
// A: CJS: `require("./data.json")` parses automatically. ESM: use `fs.readFile` and `JSON.parse`, or `import` with `assert { type: "json" }` (Node 17.5+, with flag).
// E: Don't `require` huge JSON in hot paths — it's loaded synchronously and cached forever. Stream big JSON files.
// code:
// CJS
const config = require("./config.json");

// ESM (modern)
import config from "./config.json" with { type: "json" };

// ESM (programmatic)
import { readFile } from "fs/promises";
const config = JSON.parse(await readFile("./config.json", "utf8"));

// Streaming for large JSON
const { parser } = require("stream-json");
const fs = require("fs");
fs.createReadStream("./big.json").pipe(parser()).on("data", chunk => {});
