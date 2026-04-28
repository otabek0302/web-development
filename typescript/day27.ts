// Interview Questions - Answers
// Day 27 (Hard) - Performance & Compilation

// Q: 1. Why does TypeScript compilation get slow on large projects?
// A: Type checking is inherently combinatorial — many types, complex generics, and recursive types each cost time. Project structure (many tsconfigs, incomplete project references) compounds the cost.
// E: Profile with `tsc --extendedDiagnostics` and `--generateTrace`. Look for "Types instantiated", "Symbols", and big check times.
// code:
// Profile
$ tsc --noEmit --extendedDiagnostics

// Output:
// Types: 12345
// Instantiations: 89234         ← high = generic-heavy types
// Memory used: 250MB
// Total time: 12.5s
// Check time: 8.3s              ← biggest chunk

// Generate trace for analysis
$ tsc --noEmit --generateTrace ./trace
// Open chrome://tracing → load trace.json

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are project references?
// A: A way to split a large TS project into smaller, build-isolated subprojects. Each has its own tsconfig.json and outputs declaration files. Builds are incremental and parallelizable.
// E: Critical for monorepos. Reduces build time and improves IDE responsiveness. Configure with `references` in tsconfig.
// code:
// Root tsconfig.json
{
  "files": [],
  "references": [
    { "path": "./packages/core" },
    { "path": "./packages/api" },
    { "path": "./packages/web" }
  ]
}

// packages/core/tsconfig.json
{
  "compilerOptions": {
    "composite": true,        // required for project references
    "declaration": true,
    "outDir": "./dist"
  }
}

// Build all
$ tsc --build
$ tsc -b --watch

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `tsc --build` and incremental compilation?
// A: `tsc --build` (or `tsc -b`) walks references and only rebuilds what's stale. With `incremental: true`, even single-project builds cache info between runs.
// E: Way faster than full rebuilds in CI and dev. Required for project references. Outputs `.tsbuildinfo` cache files.
// code:
// Single project — incremental
{
  "compilerOptions": {
    "incremental": true,
    "tsBuildInfoFile": "./.tsbuildinfo"
  }
}

// $ tsc       // first run: full
// $ tsc       // second: only changed files

// Build all in monorepo
$ tsc --build
$ tsc -b --clean      // remove all outputs

// Watch mode
$ tsc -b --watch

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you optimize complex generic types for performance?
// A: (1) Cache intermediate types as named aliases. (2) Avoid deep recursion (use iteration with tuples). (3) Avoid distributive conditional types when not needed. (4) Reduce union sizes.
// E: TypeScript's type checker memoizes — but explicit aliases help when the same expression appears many times.
// code:
// Slow — recomputes
type X<T> = ComplexUtility<T>;
type Y<T> = ComplexUtility<T>;
type Z<T> = ComplexUtility<T>;

// Faster — cached
type Cache<T> = ComplexUtility<T>;
type X2<T> = Cache<T>;
type Y2<T> = Cache<T>;
type Z2<T> = Cache<T>;

// Avoid deep distribution
type Bad<T> = T extends any ? Recursive<T> : never;    // distributes per union member
type Good<T> = [T] extends [any] ? Recursive<T> : never;  // single resolution

// Bound recursion
type Limited<T, D extends number = 5> =
  D extends 0 ? T : Limited<T, /* dec */>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `skipLibCheck` and when to enable it?
// A: Compiler option that skips type checking of declaration files (`.d.ts`) from `node_modules`. Often enabled because library types may have errors not under your control.
// E: Trade-off: faster builds, but less safety if a library has bad types affecting your code. Most teams enable it.
// code:
{
  "compilerOptions": {
    "skipLibCheck": true,           // skip node_modules .d.ts checks
    "skipDefaultLibCheck": false,   // still check ts standard libs
  }
}

// Without — every .d.ts in node_modules is checked
// With — only your code's types are checked

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How does `isolatedModules` affect performance and correctness?
// A: Treats each file as an isolated module — disables features that need cross-file analysis (const enum, certain reExports). Required by Babel/swc/esbuild that don't do whole-program analysis.
// E: Enable when using non-tsc transpilers. Some semantic features become errors (exporting types without `export type`).
// code:
{
  "compilerOptions": {
    "isolatedModules": true,
    "verbatimModuleSyntax": true,    // enforces explicit type imports
  }
}

// Errors require explicit type:
import type { User } from "./types";   // good
// import { User } from "./types";     // error if User is type-only

// const enum becomes regular enum (preserves runtime values)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between `tsc` and tools like `esbuild`/`swc`?
// A: `tsc` does TYPE CHECKING and emits JS. `esbuild`/`swc`/`babel` only TRANSPILE — strip types, output JS. Much faster but no type safety.
// E: Common modern setup: `tsc --noEmit` for type checking in CI; `esbuild`/`vite`/`swc` for builds. Speed of esbuild + safety of tsc.
// code:
// Type-check (slow but safe)
$ tsc --noEmit

// Transpile only (fast)
$ esbuild src/index.ts --bundle --outfile=dist/app.js
$ swc src -d dist
$ tsx src/index.ts                       // run directly

// In package.json
{
  "scripts": {
    "type-check": "tsc --noEmit",
    "build": "vite build",
    "dev": "vite",
    "ci": "npm run type-check && npm run build"
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you measure the cost of a specific type?
// A: Use `--generateTrace` to produce a Chrome-trace JSON. Open in chrome://tracing. Look for hot type instantiations.
// E: For interactive issues, hover in IDE — slow tooltips signal expensive types. Tighten generics or move to type aliases.
// code:
// Generate trace
$ tsc --noEmit --generateTrace ./trace
// Output: trace/trace.json + types.json

// Analyze
// chrome://tracing → load trace.json
// Look for tall stacks under "checkExpression"

// In source — narrow the suspect
type Suspect<T> = ExpensiveCheck<T>;
// Replace bit by bit, time each version

// Use --diagnostics for global stats
$ tsc --diagnostics
// Files: 200
// Lines of Library: 30000
// Lines of TypeScript: 50000
// Total time: 8.5s

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between `target: ESNext` and an older target?
// A: Higher target = less downleveling = simpler output and fewer helpers. ES5 must transpile classes, async/await, optional chaining, etc. — bigger output and slower compile.
// E: Match target to your runtime. Modern Node (18+) supports ES2022. Modern browsers similarly.
// code:
// Modern
{
  "target": "ES2022",         // class fields, top-level await, etc.
  "module": "NodeNext"
}

// Output stays close to source — fast compile, small bundle

// Old
{
  "target": "ES5",            // very old browsers
  "module": "CommonJS"
}

// Output requires polyfills/helpers for newer features
// importHelpers + tslib reduce duplication

// Lib option
{
  "lib": ["ES2022", "DOM"]    // what global types are available
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you keep a TypeScript codebase fast as it grows?
// A: Strict but minimal `tsconfig`, `incremental: true`, `skipLibCheck: true`, project references for monorepos, separate type-check from build, regular profiling, avoid massively complex generic types in hot paths.
// E: Establish discipline early. Slow build → slow CI → slow PRs. Investment in build performance pays compound interest.
// code:
// Strong starting tsconfig
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "incremental": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "esModuleInterop": true,
    "noEmit": true,                // build via bundler
  }
}

// Layered scripts
{
  "scripts": {
    "type-check": "tsc",
    "build": "tsup src/index.ts",
    "dev": "tsx watch src/index.ts",
    "ci": "tsc && tsup src/index.ts && vitest run"
  }
}
