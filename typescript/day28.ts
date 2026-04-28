// Interview Questions - Answers
// Day 28 (Hard) - Declaration Files (.d.ts)

// Q: 1. What is a `.d.ts` file?
// A: A file containing only TYPE declarations — no runtime code. Describes the shape of JS modules, globals, or external libraries. Compiler reads them but emits nothing.
// E: Used to type third-party packages without source, augment globals, or split type definitions from implementation.
// code:
// types/api.d.ts
export interface User {
  id: number;
  name: string;
}

export type Status = "active" | "inactive";

export declare function fetchUser(id: number): Promise<User>;

// In code
import type { User, Status } from "./types/api";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you generate `.d.ts` files for your TypeScript code?
// A: Set `declaration: true` in tsconfig. The compiler emits `.d.ts` alongside `.js`. Use `declarationMap: true` for source-mapped types (jump-to-definition works).
// E: Required when publishing libraries — consumers need types. `tsup`, `unbuild`, `rollup-plugin-dts` are popular for libraries.
// code:
// tsconfig.json
{
  "compilerOptions": {
    "declaration": true,
    "declarationMap": true,
    "emitDeclarationOnly": false,    // emit JS too; true = types only
    "outDir": "./dist"
  }
}

// $ tsc → outputs:
// dist/index.js
// dist/index.d.ts
// dist/index.d.ts.map

// Library publishing
{
  "name": "mylib",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist"]
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you write types for an untyped JavaScript library?
// A: Create a `.d.ts` file with `declare module "lib-name"`. Define exports matching the JS API.
// E: Place in your project's `types/` folder, configure `typeRoots` or `paths` in tsconfig. Consider contributing to DefinitelyTyped (`@types/<package>`).
// code:
// types/uncool-lib/index.d.ts
declare module "uncool-lib" {
  export interface Options {
    apiKey: string;
    timeout?: number;
  }

  export function init(opts: Options): void;
  export function track(event: string, data?: Record<string, unknown>): Promise<void>;

  export default class Client {
    constructor(opts: Options);
    send(payload: unknown): Promise<void>;
  }
}

// In code
import Client, { init, track } from "uncool-lib";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How does `@types/*` from DefinitelyTyped work?
// A: Community-maintained type packages on npm. `@types/lodash`, `@types/express`, etc. TypeScript automatically discovers them in `node_modules/@types`.
// E: For libraries you use commonly. Submit fixes back to DefinitelyTyped if you find issues. Many modern libraries ship their own types and don't need `@types`.
// code:
// Install
$ npm install --save-dev @types/lodash @types/express @types/node

// Auto-discovered (no config needed)
import { debounce } from "lodash";
import express from "express";

// Configure manually if outside node_modules/@types
{
  "compilerOptions": {
    "typeRoots": ["./types", "./node_modules/@types"]
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you augment a third-party module's types?
// A: Use `declare module "name" {}` in your project. Add interfaces or extend existing ones. They merge with the original declarations.
// E: Common for Express Request, NextAuth Session, Drizzle's `db` schema. Place in `types/` or named `.d.ts` files in `src/`.
// code:
// types/express.d.ts
import "express";

declare module "express" {
  interface Request {
    user?: { id: number; role: string };
    requestId: string;
  }
}

// In handlers
app.get("/me", (req, res) => {
  req.user?.id;             // typed
  req.requestId;             // typed
});

// Augment NextAuth
declare module "next-auth" {
  interface Session {
    user: { id: string; role: string };
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you declare global types?
// A: Use `declare global {}` inside a module file. Augment built-ins (`Window`, `Array`) or add new globals. Only works in modules — pure script files don't need `declare global`.
// E: Useful for polyfills, shared utility globals, or Node-specific extensions. Use sparingly — globals are hard to track.
// code:
// global.d.ts
declare global {
  interface Window {
    myAnalytics: {
      track: (event: string, props?: Record<string, unknown>) => void;
    };
  }

  interface Array<T> {
    last(): T | undefined;
  }

  var __APP_VERSION__: string;        // global var
}

export {};   // make it a module so `declare global` works

// In code
const v = __APP_VERSION__;
const last = [1, 2, 3].last();
window.myAnalytics.track("click");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you declare types for non-JS imports (CSS, images)?
// A: Wildcard module declarations — match file extensions. Bundlers transform these at runtime; TS just needs types.
// E: Vite, Webpack, esbuild typically provide reference types. For custom setups, write your own.
// code:
// types/assets.d.ts

// CSS Modules
declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

// Plain CSS — side-effect import
declare module "*.css";

// Images
declare module "*.png" {
  const src: string;
  export default src;
}

declare module "*.svg" {
  const src: string;
  export default src;
}

// SVG as React component
declare module "*.svg?component" {
  import { FC, SVGProps } from "react";
  const Component: FC<SVGProps<SVGSVGElement>>;
  export default Component;
}

// JSON (TS supports natively with resolveJsonModule)
declare module "*.json" {
  const value: any;
  export default value;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is `triple-slash directive` (`/// <reference />`)?
// A: A legacy way to declare dependencies between TS files. Modern code uses `import` and `tsconfig.json` instead. Still seen in `.d.ts` files for built-in lib references.
// E: Avoid in new code. Useful only for declaration files referencing other declaration files or built-in libs.
// code:
// In a .d.ts file
/// <reference types="node" />
/// <reference types="react" />
/// <reference path="./other.d.ts" />

// vs modern equivalent (in regular code)
import "node";
import type { ReactNode } from "react";

// In tsconfig — clearer
{
  "compilerOptions": {
    "types": ["node", "react"]      // load these @types packages
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you publish a TypeScript library with both runtime and type files?
// A: Build to JS + .d.ts. Use `package.json` `exports` map with `types` condition. Tools like `tsup` automate this.
// E: Test consumption locally with `npm pack` or `pnpm link`. Catch bad type setups before publishing.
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
    "build": "tsup src/index.ts --format esm,cjs --dts --clean"
  }
}

// Verify
$ npm pack
$ tar -tf mylib-1.0.0.tgz   // should include .d.ts files

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are common pitfalls with `.d.ts` files?
// A: (1) Out-of-sync types (drifts from JS implementation). (2) Missing `export {}` makes file global instead of module. (3) Conflicting global declarations. (4) Wrong `types` field in package.json.
// E: Generate types from source where possible. Write tests against types (`expect-type`, `tsd`). Validate consumer usage with separate test packages.
// code:
// Pitfall 1 — drift
// types.d.ts says:
//   export function foo(x: number): string;
// implementation:
//   export function foo(x: number, y: number) { ... }   // mismatch!

// Solution — generate types from source
$ tsc --declaration --emitDeclarationOnly

// Pitfall 2 — missing export
// global.d.ts
declare global { interface Window { x: string; } }
// without `export {}`, this becomes a script file with all globals — different behavior

// Solution
declare global { /* ... */ }
export {};

// Pitfall 3 — conflicting globals
// libA: declare global { interface Window { foo: string; } }
// libB: declare global { interface Window { foo: number; } }   // error

// Solution — namespace by feature; resolve conflicts at app level
