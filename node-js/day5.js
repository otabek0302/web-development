// Interview Questions - Answers
// Day 5 (Easy) - npm & package.json

// Q: 1. What is `package.json` and why is it important?
// A: The manifest file for a Node project. Defines metadata (name, version), dependencies, scripts, entry points, and module type. Required for npm/yarn/pnpm to manage the project.
// E: Treat it like config-as-code. Pin Node engine, declare side-effect-free for tree shaking, lock down which subpaths are public via `exports`.
// code:
{
  "name": "my-app",
  "version": "1.0.0",
  "description": "An app",
  "type": "module",
  "main": "src/index.js",
  "scripts": {
    "dev": "node --watch src/index.js",
    "test": "vitest run"
  },
  "dependencies": { "express": "^4.18.0" },
  "devDependencies": { "vitest": "^1.0.0" },
  "engines": { "node": ">=18" },
  "sideEffects": false,
  "private": true
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is `package-lock.json`?
// A: An auto-generated file that records the EXACT versions of every dependency (including transitive). Ensures reproducible installs across machines.
// E: ALWAYS commit it. `npm install` updates it; `npm ci` installs strictly from it (used in CI). Yarn has `yarn.lock`; pnpm has `pnpm-lock.yaml`.
// code:
// $ npm install        — may update lockfile
// $ npm ci             — strict install from lockfile (faster, CI-friendly)

// What's in it
{
  "name": "my-app",
  "lockfileVersion": 3,
  "packages": {
    "": { "dependencies": { "express": "^4.18.0" } },
    "node_modules/express": {
      "version": "4.18.2",
      "integrity": "sha512-...",
      "dependencies": { /* ... */ }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What do version ranges (^, ~, *) mean?
// A: Semver ranges: `^1.2.3` allows minor/patch updates (>=1.2.3 <2.0.0). `~1.2.3` allows only patch (>=1.2.3 <1.3.0). `1.2.3` is exact. `*` is anything.
// E: Default install uses `^`. For libraries, prefer `^`. For apps, the lockfile pins exact versions anyway. Use exact (`1.2.3`) for ultra-stable, breakage-sensitive deps.
// code:
{
  "dependencies": {
    "lodash": "^4.17.0",     // 4.17.0 — 4.x.x (minor + patch)
    "react": "~18.2.0",      // 18.2.0 — 18.2.x (patch only)
    "exact": "1.0.0",        // exactly 1.0.0
    "any": "*",              // any version (don't!)
    "github": "user/repo#branch",
    "local": "file:../mylib",
    "tarball": "https://example.com/lib.tgz"
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the difference between `dependencies`, `devDependencies`, and `peerDependencies`?
// A: `dependencies`: needed at runtime (production). `devDependencies`: dev-only (test, build, lint). `peerDependencies`: required by host project (libraries declare these to avoid duplicate copies).
// E: Mis-categorizing bloats production installs. CI sometimes installs only `dependencies` for prod images. Use `peerDependencies` when your code expects the consumer to provide a specific React/Vue/etc. version.
// code:
{
  "dependencies": {
    "express": "^4.18.0"             // server needs this at runtime
  },
  "devDependencies": {
    "vitest": "^1.0.0",              // testing only
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0"
  },
  "peerDependencies": {
    "react": ">=18"                  // host app provides React
  },
  "peerDependenciesMeta": {
    "react": { "optional": true }
  }
}

// $ npm install --omit=dev          skip devDeps (production)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do npm scripts work?
// A: Commands defined in `package.json` `scripts`. Run with `npm run <name>`. Special names (`start`, `test`, `prepare`, etc.) have shortcuts. Scripts can chain via `&&` and reference each other.
// E: Use scripts for repeatable tasks (dev, build, test, lint). They run in `node_modules/.bin` PATH, so locally-installed CLIs work without `npx`.
// code:
{
  "scripts": {
    "dev": "node --watch src/index.js",
    "build": "tsc && esbuild src/index.ts --bundle --outfile=dist/app.js",
    "test": "vitest run",
    "lint": "eslint src",
    "format": "prettier -w src",
    "ci": "npm run lint && npm run test && npm run build",
    "prebuild": "rm -rf dist",       // pre-/post- run automatically
    "postbuild": "echo done"
  }
}

// $ npm run dev
// $ npm test                          shortcut for "npm run test"
// $ npm start
// $ npm run -- --flag                 pass args after --

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `npx`?
// A: A CLI bundled with npm. Runs binaries from local `node_modules/.bin` or fetches them on-the-fly without global install. Avoids polluting the global namespace.
// E: `npx eslint` runs the project-local eslint. `npx create-react-app my-app` fetches and runs without installing.
// code:
// Run local-installed binary
$ npx eslint src
$ npx vitest

// One-time tool fetch
$ npx create-vite my-app
$ npx degit user/template my-app

// Specific version
$ npx --yes prettier@2.8.0 -w src
$ npx -p typescript@4 tsc --version

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between `npm install` and `npm ci`?
// A: `install` resolves dependencies (may update lockfile) and installs missing ones. `ci` does a strict install from `package-lock.json`, deletes existing `node_modules` first, and FAILS if the lockfile is out of sync.
// E: `ci` is for CI/CD — fast, deterministic, immutable. `install` is for development.
// code:
// Local development
$ npm install              // resolves and may update lock
$ npm install express      // adds to package.json + lock
$ npm uninstall lodash

// CI/CD
$ npm ci                   // exact lockfile install — fast & strict

// In Dockerfile
COPY package*.json ./
RUN npm ci --omit=dev      // production install
COPY . .

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you publish a package to npm?
// A: Set `name` and `version` in package.json, run `npm login`, then `npm publish`. For scoped packages (`@scope/name`), use `--access public` for public scopes.
// E: Bump version with `npm version patch/minor/major` (also creates git tag). Use `files` field to control what's included. Test with `npm pack` first.
// code:
// One-time setup
$ npm login
$ npm whoami

// Bump and publish
$ npm version patch         // 1.0.0 → 1.0.1, tags git
$ npm publish

// Scoped public package
$ npm publish --access public

// Control included files
{
  "files": ["dist", "README.md"],
  "main": "dist/index.cjs",
  "types": "dist/index.d.ts"
}

// Dry run (test packing)
$ npm pack --dry-run

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you handle security audits?
// A: `npm audit` reports known vulnerabilities in your dependency tree. `npm audit fix` updates to safe versions automatically. `npm audit fix --force` allows breaking changes.
// E: Run audits in CI to fail builds on critical issues. Tools like `socket.dev`, `snyk`, `dependabot` provide deeper continuous monitoring.
// code:
$ npm audit                           // list vulnerabilities
$ npm audit --audit-level=high        // only high+ severity
$ npm audit fix                       // auto-fix non-breaking
$ npm audit fix --force               // allow major bumps

// In CI
$ npm audit --audit-level=critical    // fail only on critical

// .npmrc
// audit-level=moderate

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the difference between local and global packages?
// A: Local: installed in project's `node_modules`, scoped to the project. Global (`-g`): installed in a system-wide location, available as a CLI everywhere.
// E: Global packages are convenient for tools (nodemon, typescript) but cause version skew. Prefer local + `npx`. Use `volta`/`nvm` for Node version management.
// code:
// Local
$ npm install express                  // → ./node_modules/express
const express = require("express");

// Global
$ npm install -g nodemon
$ nodemon app.js                        // available as CLI

// Better — local + npx
$ npm install -D nodemon
{
  "scripts": { "dev": "nodemon app.js" }
}
$ npm run dev                           // uses local nodemon
