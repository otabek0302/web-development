// Interview Questions - Answers
// Day 18 (Medium) - Modules in TypeScript

// Q: 1. How do `import`/`export` work in TypeScript?
// A: TypeScript supports both ES Modules (preferred) and CommonJS interop. `export` makes values/types public; `import` brings them into scope. Type-only imports use `import type`.
// E: TS compiles to JS modules per `module` setting in tsconfig (`ESNext`, `CommonJS`, `Node16`, etc.). Use modern ESM for new projects.
// code:
// math.ts
export const PI = 3.14;
export function add(a: number, b: number): number { return a + b; }
export type Operation = "add" | "sub";
export default function calc(op: Operation, a: number, b: number) {}

// app.ts
import calc, { PI, add, Operation } from "./math";
calc("add", 1, 2);

// Type-only
import type { Operation } from "./math";
// (erased at compile time — no runtime import emitted)

// Namespace import
import * as math from "./math";
math.add(1, 2);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is `import type` and why use it?
// A: Imports types only — emits NOTHING at runtime. Avoids circular import issues, reduces bundle size, and clarifies intent.
// E: TypeScript also has `import { type X } from "..."` for inline type imports. Modern ESLint rules can enforce this style.
// code:
// types-only — no runtime cost
import type { User } from "./types";
import type { Config, Options } from "./config";

function f(u: User) {}      // ok — types only

// Mixed (TS 4.5+)
import { method, type ReturnType } from "./mod";
// `method` runtime; ReturnType is type-only

// Why?
// - tsconfig.json: "verbatimModuleSyntax": true — enforces type imports
// - Avoids accidentally bundling types-only modules at runtime
// - Prevents circular deps caused by runtime imports

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the `tsconfig.json` `module` option?
// A: Tells the compiler which module format to emit. Common values: `ESNext` (modern, preserved), `CommonJS` (Node legacy), `Node16`/`NodeNext` (Node ESM-aware), `UMD` (browser+Node).
// E: Match this to your runtime. Modern Node projects use `Node16` or `NodeNext`. Bundlers usually want `ESNext`.
// code:
// tsconfig.json
{
  "compilerOptions": {
    "module": "NodeNext",          // modern Node ESM
    "moduleResolution": "NodeNext",
    "target": "ES2022",
    "esModuleInterop": true,
    "verbatimModuleSyntax": true,
  }
}

// For browser bundlers (Vite, esbuild)
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
  }
}

// For libraries
{
  "compilerOptions": {
    "module": "ESNext",
    "declaration": true,    // emit .d.ts
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `esModuleInterop`?
// A: A compiler flag that smooths CJS/ESM interop. Allows `import express from "express"` (default-style import of a CJS module) without manual workarounds. Adds runtime helpers on imports.
// E: Almost always enable it. The legacy alternative requires `import express = require("express")` syntax.
// code:
// With esModuleInterop: true
import express from "express";
import * as fs from "fs";

// Without (legacy)
import express = require("express");
import * as fs from "fs";

// allowSyntheticDefaultImports — type-side equivalent
// Lets you write `import x from "y"` even if "y" has no default

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you re-export from one module to another?
// A: `export * from "./mod"` re-exports all named exports. `export { foo } from "./mod"` re-exports specific items. `export { default } from "./mod"` re-exports a default. Type-only: `export type {...}`.
// E: Common in barrel files (`index.ts`). Be aware of side effects and bundle impact — barrels can defeat tree-shaking.
// code:
// barrel — index.ts
export * from "./user";
export * from "./order";
export { default as utils } from "./utils";
export type { Config } from "./config";

// Renamed
export { foo as bar } from "./mod";

// Selective
export { specific } from "./mod";

// Caveats
// - Barrel imports may pull in unused code if bundler can't tree-shake
// - Circular re-exports can break

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is dynamic `import()`?
// A: Returns a Promise resolving to the module's namespace. Used for lazy/conditional loading and code splitting. The return type is inferred from the module.
// E: Since async, can be `await`ed. Useful in route splits, optional features, ESM in CJS.
// code:
// Lazy load
async function showChart() {
  const { default: Chart } = await import("./chart");
  new Chart().render();
}

// Conditional
if (user.isAdmin) {
  const admin = await import("./admin");
  admin.init();
}

// Type from dynamic import
const mod = await import("./mod");
type Mod = typeof mod;

// In CJS — use dynamic import to load ESM
async function loadESM() {
  const fetch = (await import("node-fetch")).default;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How does TypeScript handle module resolution?
// A: Resolves imports to actual files. Modes: `Classic` (legacy, default for AMD), `Node` (Node-style with node_modules walking), `Node16`/`NodeNext` (Node 16+ ESM-aware), `Bundler` (TS 5.0+, mimics bundler resolution).
// E: Match your runtime. Modern projects use `Bundler` (with bundler) or `NodeNext` (Node-native). Old `Node` is fine for pure CJS.
// code:
// tsconfig.json
{
  "compilerOptions": {
    "moduleResolution": "Bundler",   // or "NodeNext", "Node"
    "paths": {
      "@/*": ["src/*"],               // path mapping
      "@features/*": ["src/features/*"]
    },
    "baseUrl": "."
  }
}

// In code
import { foo } from "@/utils/foo";          // → src/utils/foo
import { Bar } from "@features/bar";        // → src/features/bar

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What are path aliases and why use them?
// A: Map import paths to local paths via `tsconfig.json`'s `paths`. Replaces ugly `../../../utils` with `@/utils`. Bundlers and runtime must support the same mapping.
// E: TS resolves at type level only — your bundler/runtime needs separate config (Vite, Webpack, tsc-alias, swc, ts-node, etc.).
// code:
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@types/*": ["src/types/*"]
    }
  }
}

// Use
import { User } from "@/types/user";
import { logger } from "@/lib/logger";

// Bundler must mirror this
// vite.config.js
{
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  }
}

// For ts-node/node — use tsx or tsc-alias

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What's the difference between `module` and `target` in tsconfig?
// A: `target` defines the JS LANGUAGE level (ES5, ES2022, etc.). `module` defines the MODULE format (CommonJS, ESNext). They're independent.
// E: Choose target based on runtime support; module based on your build/runtime. Often `target: ES2022, module: NodeNext` for modern Node.
// code:
{
  "compilerOptions": {
    "target": "ES2022",      // language: arrow fns, class fields, ?., etc.
    "module": "NodeNext",     // module format: ESM imports
    "lib": ["ES2022", "DOM"], // available global types
  }
}

// target affects JS output language features
// module affects how imports/exports compile

// Examples:
// target: ES5 + module: CommonJS → very compatible, old Node
// target: ES2022 + module: ESNext → modern, bundler-friendly

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you publish a TypeScript library that supports both CJS and ESM?
// A: Build to two outputs (CJS + ESM). Use `package.json` `exports` map with `"import"` and `"require"` conditions. Generate `.d.ts` for types.
// E: Tools that simplify this: `tsup`, `unbuild`, `rollup` with `@rollup/plugin-typescript`. Watch out for "dual package hazard" (different versions of the same package loaded twice).
// code:
// package.json
{
  "name": "mylib",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.mjs",
      "require": "./dist/index.cjs"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup src/index.ts --format esm,cjs --dts"
  }
}

// tsup config (tsup.config.ts)
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
});
