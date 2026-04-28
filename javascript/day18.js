// Interview Questions - Answers
// Day 18 (Medium) - Modules

// Q: 1. What is a JavaScript module?
// A: A module is a self-contained file with its own scope. Variables/functions are private by default; you must explicitly `export` to share. Other files use `import` to consume.
// E: Modules avoid global namespace pollution and enable static analysis (tree-shaking, type checking). The two systems are ES Modules (modern) and CommonJS (Node legacy).
// code:
// math.js (ES Module)
export const PI = 3.14;
export function square(n) { return n * n; }
export default function add(a, b) { return a + b; }

// app.js
import add, { PI, square } from "./math.js";
add(1, 2);     // 3
square(5);     // 25

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the difference between ES Modules and CommonJS?
// A: ES Modules (ESM): static `import`/`export`, async, tree-shakable, browser+Node. CommonJS (CJS): dynamic `require`/`module.exports`, synchronous, Node-original.
// E: ESM is the standard. CJS is being phased out but persists due to legacy npm packages. They have subtle interop issues (default vs named exports).
// code:
// CommonJS
const fs = require("fs");
module.exports = { greet: () => "hi" };
exports.greet = () => "hi";

// ES Module
import fs from "fs";
export const greet = () => "hi";
export default function main() {}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How does `import`/`export` work?
// A: `export` makes a binding (variable, function, class) available. `import` brings exported bindings into scope. Both are STATIC — analyzed at parse time, not runtime.
// E: Imports are LIVE bindings — if the source value changes, the importer sees the new value. Imports are read-only — you can't reassign them.
// code:
// counter.js
export let count = 0;
export function increment() { count++; }

// app.js
import { count, increment } from "./counter.js";
console.log(count);      // 0
increment();
console.log(count);      // 1 — live binding!

// count = 5;            // SyntaxError — read-only

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the difference between default and named exports?
// A: Named exports use `export const x` and require `{ x }` to import. Default exports use `export default value` and import without braces. A module can have many named exports but only ONE default.
// E: Default exports are convenient for "main" exports but worse for refactoring (no enforced name). Named exports enable tree-shaking and self-document the API.
// code:
// math.js
export const add = (a, b) => a + b;          // named
export default class Calculator {}            // default

// app.js
import Calc from "./math.js";                 // default — any name
import { add } from "./math.js";              // named — exact name
import Calc, { add } from "./math.js";        // both
import { add as plus } from "./math.js";      // alias

// Renaming default
export default function () {}       // anonymous default

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is dynamic `import()`?
// A: `import("path")` returns a Promise that resolves to the module's namespace. Unlike static `import`, it can be called anywhere — at runtime, in conditionals, or in async functions.
// E: Used for code splitting (lazy-load heavy features), conditional loading, and ES module support in CommonJS files.
// code:
// Lazy load on demand
button.addEventListener("click", async () => {
  const { Chart } = await import("./chart.js");
  new Chart(data).render();
});

// Conditional
if (user.isAdmin) {
  const adminTools = await import("./admin.js");
  adminTools.init();
}

// ESM from CJS
async function main() {
  const fetch = (await import("node-fetch")).default;
  await fetch("...");
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are circular dependencies and how do they behave?
// A: Module A imports B, and B imports A. ESM handles this by giving each module a "ready" version with whatever has been initialized so far — meaning some imports may be `undefined` until the other module finishes loading.
// E: Avoid circular deps when possible — they cause subtle bugs. If unavoidable, design APIs so circular references aren't accessed during top-level execution.
// code:
// a.js
import { b } from "./b.js";
export const a = "A";
console.log("a sees b:", b);   // may be undefined!

// b.js
import { a } from "./a.js";
export const b = "B";
console.log("b sees a:", a);   // may be undefined!

// Fix: lazy access via function
// a.js
import { getB } from "./b.js";
export function useB() { return getB(); }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is tree shaking?
// A: Tree shaking is dead-code elimination at bundle time. Bundlers (Webpack, Rollup, esbuild) statically analyze ESM imports/exports and drop unused exports from the final output.
// E: Only works with ESM (static structure). Side-effects in modules can prevent shaking — mark packages with `"sideEffects": false` in package.json when safe.
// code:
// utils.js
export function used() { /* ... */ }
export function neverCalled() { /* huge code */ }

// app.js
import { used } from "./utils.js";
used();
// `neverCalled` is removed from bundle

// CJS — NOT tree-shakable
const utils = require("./utils");
utils.used();    // bundler can't see what's used

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is a module bundler?
// A: A tool that combines many JS modules (and assets) into one or few files for the browser. Resolves imports, transpiles, minifies, and optimizes (tree-shaking, splitting). Examples: Webpack, Vite, Rollup, esbuild, Parcel.
// E: Native ESM works in modern browsers, but bundling is still preferred for production (fewer requests, optimization). Vite uses native ESM in dev for instant startup.
// code:
// Bundler config (vite.config.js)
export default {
  build: {
    rollupOptions: {
      input: {
        main: "src/main.js",
        admin: "src/admin.js",        // split entry points
      },
    },
  },
};

// Native ESM in browser (no bundler)
// <script type="module" src="main.js"></script>

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between `import` and `require()` in timing?
// A: `import` is hoisted and evaluated at parse time — ALL imports happen before any code runs. `require()` is a regular function call, evaluated when reached at runtime.
// E: Static imports enable optimizations and circular-dep handling. Dynamic `import()` (Promise-based) gives you runtime control like `require`.
// code:
// ESM — hoisted
console.log("first");
import { a } from "./a.js";    // resolved BEFORE the log
// All imports resolve, then code runs

// CJS — runtime
console.log("first");
const a = require("./a.js");   // resolved here

// You CAN conditionally require in CJS
if (process.env.NODE_ENV === "dev") {
  require("./debug-tools");
}
// In ESM, use dynamic import:
if (process.env.NODE_ENV === "dev") {
  await import("./debug-tools.js");
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the module cache?
// A: Both ESM and CJS cache loaded modules. Re-importing the same module returns the same instance — modules are singletons within a process. Side effects run only once.
// E: This is why singletons "just work" with modules. To "reset" a module in tests, you typically clear the cache (CJS) or use module mocking tools (vitest, jest).
// code:
// counter.js
let count = 0;
export const increment = () => ++count;
export const get = () => count;

// fileA.js
import { increment, get } from "./counter.js";
increment();

// fileB.js — same instance
import { get } from "./counter.js";
console.log(get());     // 1 (shared state!)

// CJS clear cache (testing)
delete require.cache[require.resolve("./counter")];

// Vitest mocks
// vi.mock("./counter.js", () => ({ get: () => 999 }));
