// Interview Questions - Answers
// Day 17 (Medium) - Declaration Merging

// Q: 1. What is declaration merging?
// A: TypeScript merges multiple declarations of the same name into a single combined declaration. Works for interfaces, namespaces, classes (with namespaces), and modules.
// E: Useful for extending third-party types (Express Request, Window). NOT supported for `type` aliases — they error on duplicates.
// code:
interface Box { width: number; }
interface Box { height: number; }
// Merged: { width: number; height: number }

const b: Box = { width: 10, height: 20 };

// type aliases — NO merging
type T = { a: number };
// type T = { b: string };   // error: duplicate identifier

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you augment a third-party module's types?
// A: Use `declare module "name" {}` in a `.d.ts` file (or any TS file). Add interfaces or types; they merge with the module's existing declarations.
// E: Common for adding properties to Express Request, Express namespaces, or extending library types you don't own.
// code:
// types/express.d.ts
declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: string };
      requestId: string;
    }
  }
}
export {};   // make it a module

// Now anywhere
import { Request } from "express";
function handler(req: Request) {
  req.user?.id;          // typed
  req.requestId;          // typed
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you augment the global scope?
// A: Use `declare global {}` in a module file. Add interfaces (e.g., `Window`, `String`, `Array`) or variables. Useful for extending built-ins or polyfills.
// E: Use sparingly — globals are hard to track. Prefer module augmentation for library-specific extensions.
// code:
// global.d.ts
declare global {
  interface Window {
    myAnalytics: { track: (event: string) => void };
  }

  interface Array<T> {
    last(): T | undefined;     // adding to all arrays
  }
}

export {};

// Implementation (somewhere)
Array.prototype.last = function () { return this[this.length - 1]; };
window.myAnalytics = { track: (e) => console.log(e) };

// Use
const last = [1, 2, 3].last();    // typed
window.myAnalytics.track("click");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. Can you merge namespaces and interfaces?
// A: Yes — namespaces with same name as an interface or class merge, adding static properties or nested types. Common pattern for libraries (e.g., React's class + namespace).
// E: Powerful for organizing related types around a single name.
// code:
class Album {
  constructor(public id: number) {}
}

namespace Album {
  export interface Metadata { title: string; year: number; }
  export const DEFAULT: Album = new Album(0);
}

const a = new Album(1);
const meta: Album.Metadata = { title: "Hello", year: 2024 };
Album.DEFAULT;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `declare module` and when do you use it?
// A: A way to provide TypeScript types for code that lacks them — JS modules without types, CSS modules, image imports. Saved in `.d.ts` files.
// E: Used heavily for declaring types of non-TS files in build pipelines, or augmenting third-party libraries.
// code:
// types/legacy.d.ts
declare module "legacy-module" {
  export function doStuff(x: number): string;
  export const VERSION: string;
}

// CSS modules
declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

// Image imports
declare module "*.png" {
  const src: string;
  export default src;
}

// Use
import classes from "./styles.module.css";
import logo from "./logo.png";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle missing types for an npm package?
// A: First check `@types/<package>` on DefinitelyTyped. If absent, write a minimal `declare module "<name>"` in a local `.d.ts` file. Contribute back when possible.
// E: Bare-bones `declare module "name";` (no body) types the entire module as `any` — unsafe but gets you compiling.
// code:
// types/any.d.ts — quick escape hatch
declare module "uncool-lib";
// Now: import x from "uncool-lib"; x is any

// Better — minimal but useful
declare module "uncool-lib" {
  export function init(opts: { apiKey: string }): void;
  export function track(event: string): Promise<void>;
}

// Or contribute types
// $ npm install -D @types/uncool-lib
// (or open a PR at DefinitelyTyped/DefinitelyTyped)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do interfaces merge methods?
// A: Method signatures from multiple declarations are unioned. Overloads merge — TypeScript builds a list of candidate signatures.
// E: Order matters in some cases — later declarations come first in overload lists.
// code:
interface API {
  get(url: string): Promise<unknown>;
}
interface API {
  get(url: string, options: { headers: Record<string, string> }): Promise<unknown>;
}
// Merged: API has two overloads of get

const api: API = { get: () => Promise.resolve(null) };
api.get("/users");
api.get("/users", { headers: { Auth: "x" } });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you add properties to a class via merging?
// A: Use a `namespace` with the same name as the class. Add nested types or static properties. The namespace becomes additional static members.
// E: Common pre-class-fields pattern. With private fields and modern syntax, less common but still seen in libraries.
// code:
class Logger {
  log(msg: string) { console.log(msg); }
}

namespace Logger {
  export const DEFAULT_LEVEL = "info";
  export type Level = "info" | "warn" | "error";
  export function fromConfig(c: any): Logger { return new Logger(); }
}

const l = new Logger();
const level: Logger.Level = "info";
const def = Logger.DEFAULT_LEVEL;
const fromCfg = Logger.fromConfig({});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between merging and extending?
// A: Merging: same name, multiple declarations combine. Extending: explicit `extends` clause inherits members. Merging is implicit; extending is explicit.
// E: Use merging for augmentation across files (libraries, globals). Use extending to compose types deliberately.
// code:
// Merging
interface User { id: number; }
interface User { name: string; }   // merged

// Extending
interface Base { id: number; }
interface User2 extends Base { name: string; }   // explicit

// In modules
// fileA.ts
declare global {
  interface Window { foo: string; }
}

// fileB.ts (different file, same project)
declare global {
  interface Window { bar: number; }   // merges with foo
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you debug type merging issues?
// A: Hover in IDE to see merged type. Use `// @ts-expect-error` to flag suspected mismatches. Search the project for all declarations of the name. The TS playground or `tsc --noEmit --traceResolution` can help.
// E: Conflicts are rare for properties (just unions); they appear when declarations contradict (different types for same key).
// code:
interface User {
  id: number;
}
interface User {
  // id: string;     // error — incompatible
  name: string;     // ok
}

// Find all augmentations
// grep -r "interface User" src/

// Inspect via type
type Inspect = User;   // hover in IDE shows merged type

// Common mistake — same name, but in different module scopes
// Module-scoped interfaces don't merge across modules

// Inside module
interface Local {}        // module scope, doesn't leak

// declare global wraps to escape
declare global {
  interface Window { x: number; }
}
