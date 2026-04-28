// Interview Questions - Answers
// Day 9 (Easy) - Environment & Process

// Q: 1. What is `process` in Node.js?
// A: A global object representing the current Node process. Access argv, env, stdin/stdout/stderr, signals, exit codes, working directory, and lifecycle events.
// E: Use it for CLI arg parsing, env config, signal handling, and graceful shutdown. It's not available in browsers.
// code:
process.argv;             // CLI arguments (array)
process.env.NODE_ENV;     // env vars
process.cwd();            // current working directory
process.pid;              // process id
process.platform;         // "darwin", "linux", ...
process.version;          // Node version
process.versions.node;
process.exit(0);          // exit with code

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you read command-line arguments?
// A: `process.argv` is an array. Index 0 is `node`, index 1 is the script path, the rest are user args. Parse them yourself or use a library like `yargs`, `commander`, `meow`.
// E: For non-trivial CLIs always use a parser library — they handle short/long flags, defaults, help, and validation.
// code:
// node script.js --name=alice --verbose
process.argv;
// ["/usr/local/bin/node", "/path/to/script.js", "--name=alice", "--verbose"]

const args = process.argv.slice(2);   // ["--name=alice", "--verbose"]

// Quick parse
const flags = Object.fromEntries(
  args.filter(a => a.startsWith("--"))
      .map(a => a.replace(/^--/, "").split("="))
);

// Library
const args2 = require("yargs/yargs")(process.argv.slice(2)).argv;
// node script.js --name alice → args2.name === "alice"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `process.env` and how do you use environment variables?
// A: `process.env` is an object with all env vars set when Node started. Read with `process.env.KEY`. To load from `.env` files, use `dotenv` (or Node 20.6+ `--env-file`).
// E: Never commit secrets to git. Validate critical env vars at startup — fail fast with clear errors.
// code:
const PORT = process.env.PORT || 3000;
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) throw new Error("DATABASE_URL required");

// dotenv
require("dotenv").config();
// .env file: API_KEY=xyz

// Node 20.6+ — built-in env file
// node --env-file=.env app.js

// Validate config
const z = require("zod");
const env = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
}).parse(process.env);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you exit a Node process?
// A: `process.exit(code)` immediately terminates with the given exit code (0 = success, non-zero = failure). Buffered output may be lost — flush first.
// E: Avoid `process.exit` from library code. Throw or reject so callers can handle. Use it in CLI entry points and after fatal errors.
// code:
// CLI entry
async function main() {
  try {
    await run();
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}
main();

// Better — let Node exit naturally when event loop empties
async function main2() {
  try { await run(); }
  catch (err) { console.error(err); process.exitCode = 1; }
}
// process.exitCode is checked after event loop exits

// Force exit (no cleanup)
process.exit(1);   // hard

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What are signals (SIGINT, SIGTERM) and how do you handle them?
// A: OS-level events sent to the process. SIGINT (Ctrl+C), SIGTERM (default kill), SIGKILL (cannot be trapped). Listen via `process.on("SIGTERM", ...)`.
// E: Use for graceful shutdown: stop accepting new requests, finish in-flight work, close DB connections, then exit.
// code:
async function shutdown(signal) {
  console.log("received", signal);
  await server.close();          // stop accepting
  await db.disconnect();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));

// SIGKILL cannot be intercepted — process dies immediately
// $ kill -9 <pid>

// In Docker / k8s, SIGTERM is sent for graceful shutdown,
// then SIGKILL after a grace period (default 30s)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `process.stdin`, `process.stdout`, and `process.stderr`?
// A: Streams for standard input, output, and error. `stdout`/`stderr` are writable; `stdin` is readable. `console.log` writes to stdout; `console.error` writes to stderr.
// E: stderr should be used for diagnostic output so it can be redirected separately. Logs that other tools parse usually go to stdout.
// code:
process.stdout.write("hello\n");
process.stderr.write("error\n");

// Read line from stdin
process.stdin.setEncoding("utf8");
process.stdin.on("data", chunk => {
  console.log("got:", chunk.trim());
});

// readline for interactive prompts
const readline = require("readline/promises");
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const name = await rl.question("Your name? ");
rl.close();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle uncaught exceptions and unhandled promise rejections?
// A: Listen to `process.on("uncaughtException", ...)` and `process.on("unhandledRejection", ...)`. Treat both as bugs — log, then EXIT (your state is unknown, don't continue).
// E: Don't try to "recover" from uncaught errors in production. Restart the process via your supervisor (systemd, k8s, pm2).
// code:
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT:", err);
  // Optional: synchronous cleanup
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED:", reason);
  process.exit(1);
});

// In Node 16+, unhandled rejection causes process exit by default
// node --unhandled-rejections=strict

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is `process.nextTick` vs `setImmediate`?
// A: `nextTick` runs the callback IMMEDIATELY after the current operation completes — before the next event loop iteration. `setImmediate` runs in the "check" phase, AFTER I/O events.
// E: nextTick is higher priority but can starve I/O if recursive. Use sparingly. setImmediate yields properly to the event loop.
// code:
console.log("1");
setImmediate(() => console.log("immediate"));
process.nextTick(() => console.log("nextTick"));
Promise.resolve().then(() => console.log("promise"));
console.log("2");
// Output: 1, 2, nextTick, promise, immediate

// Starvation example
function bad() {
  process.nextTick(bad);   // I/O never runs
}

// Better
function ok() {
  setImmediate(ok);         // yields to I/O
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you measure performance in Node.js?
// A: `console.time`/`timeEnd`, `process.hrtime.bigint()` for high-resolution timing, `perf_hooks.performance` for the standard Performance API.
// E: For real profiling, use `--inspect` + Chrome DevTools, `node --prof`, or APM tools (Datadog, New Relic).
// code:
console.time("fetch");
await fetch("/api");
console.timeEnd("fetch");          // fetch: 123ms

// High resolution
const start = process.hrtime.bigint();
work();
const ms = Number(process.hrtime.bigint() - start) / 1e6;

// performance API
const { performance, PerformanceObserver } = require("perf_hooks");
performance.mark("a");
work();
performance.mark("b");
performance.measure("ab", "a", "b");

new PerformanceObserver(list => {
  list.getEntries().forEach(e => console.log(e.name, e.duration));
}).observe({ entryTypes: ["measure"] });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the Node.js process lifecycle?
// A: Phases: (1) parse args/env, (2) initialize V8, (3) run main module, (4) event loop runs (handling I/O, timers, callbacks), (5) loop exits when empty + no refs, (6) `beforeExit` event, (7) `exit` event, (8) terminate.
// E: Listen to `beforeExit` for last-chance async work; `exit` only for synchronous cleanup (Node is exiting and won't run new ticks).
// code:
process.on("beforeExit", (code) => {
  // Event loop empty, but you can still schedule async work
  // (e.g., flush analytics)
  console.log("beforeExit:", code);
});

process.on("exit", (code) => {
  // Synchronous only — async work is ignored
  console.log("exit:", code);
});

// Order:
// main → ... → event loop empties
//   → beforeExit (can re-fill loop and continue)
//   → loop empties again, no more beforeExit listeners deferring
//   → exit
//   → terminate
