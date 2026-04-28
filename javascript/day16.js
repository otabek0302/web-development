// Interview Questions - Answers
// Day 16 (Medium) - Async/Await

// Q: 1. What is async/await?
// A: `async` marks a function as returning a Promise. `await` pauses execution inside an async function until a Promise settles, returning its value or throwing its rejection.
// E: Syntactic sugar over Promises — same mechanics, cleaner code. An async function ALWAYS returns a Promise, even if you return a plain value.
// code:
async function getUser(id) {
  const res = await fetch(`/users/${id}`);
  return res.json();          // returns Promise<json>
}

const user = await getUser(1);

// Equivalent in Promise form
function getUserP(id) {
  return fetch(`/users/${id}`).then(r => r.json());
}

// async always returns Promise
async function f() { return 42; }
f().then(v => console.log(v));   // 42

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How does `await` change execution flow?
// A: `await expr` pauses the async function until `expr` settles. The function's other code continues asynchronously after. Code outside the async function keeps running while it waits.
// E: Pausing only happens inside the async function — the call stack unwinds to the caller. This is non-blocking despite looking sequential.
// code:
async function flow() {
  console.log("1");
  const v = await Promise.resolve(2);
  console.log(v);          // 2
}

flow();
console.log("3");
// Output: 1, 3, 2 — `flow` paused, `3` printed first

// Errors propagate as rejections
async function withError() {
  await Promise.reject(new Error("nope"));
}
withError().catch(console.error);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you handle errors with async/await?
// A: Wrap `await` calls in `try/catch`. The catch receives the rejection reason. You can also chain `.catch()` to the returned Promise.
// E: Use try/catch at the level where you can recover. Higher levels can re-throw or wrap. Top-level should always have a catch — unhandled rejections crash Node.
// code:
async function load(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("load failed", err);
    throw err;       // re-throw if caller should know
  }
}

// Single-line catch
const data = await load("/api").catch(() => null);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you run multiple async operations in parallel?
// A: Start all Promises FIRST, then `await` them — or use `Promise.all`. Awaiting in sequence is slower.
// E: Sequential awaits are correct only when each depends on the previous. Otherwise parallelize for speed.
// code:
// Sequential (slow)
const a = await fetch("/a");
const b = await fetch("/b");      // waits for a first

// Parallel — start both, then await
const pA = fetch("/a");
const pB = fetch("/b");
const aa = await pA;
const bb = await pB;

// Promise.all — cleaner
const [resA, resB] = await Promise.all([
  fetch("/a"),
  fetch("/b"),
]);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What happens if you forget `await`?
// A: You get the Promise itself, not the resolved value. Subsequent code treats the Promise as if it were the data — usually triggering bugs. Errors won't be caught by surrounding try/catch.
// E: ESLint rule `no-floating-promises` catches this. TypeScript also flags it. Always `await` Promise-returning calls or explicitly handle them.
// code:
async function bad() {
  try {
    const res = fetch("/api");      // forgot await!
    console.log(res.status);         // undefined — res is a Promise
  } catch (e) {
    // never catches
  }
}

// Double-check
const p = fetch("/api");
console.log(p instanceof Promise);    // true if forgotten

// Correct
const res = await fetch("/api");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. Can you use `await` at the top level?
// A: Yes — top-level await works in ES Modules (`.mjs` or `"type": "module"`) and most modern bundlers. NOT in CommonJS or sync scripts.
// E: Useful for module-level initialization (DB connections, config loading). Be aware: importing a module with top-level await blocks until it finishes.
// code:
// In an ES Module
const config = await loadConfig();
export default config;

// Not allowed in CommonJS
// require()-based files: must wrap in async IIFE
(async () => {
  const data = await fetchData();
  console.log(data);
})();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How does async/await differ from `.then()` chaining?
// A: Functionally equivalent. async/await reads top-to-bottom (less callback nesting), shares variable scope across "steps", and integrates with try/catch. `.then` chains are more functional and composable.
// E: For simple sequential flows, async/await wins on readability. For complex composition (parallel + sequential), explicit Promises can be clearer.
// code:
// .then chain
function load() {
  return fetch("/u/1")
    .then(r => r.json())
    .then(u => fetch(`/p/${u.id}`))
    .then(r => r.json());
}

// async/await
async function loadA() {
  const u = await (await fetch("/u/1")).json();
  const p = await (await fetch(`/p/${u.id}`)).json();
  return p;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle multiple failures in `Promise.all` with async/await?
// A: `Promise.all` rejects on first failure — you only see one error. To collect all failures, use `Promise.allSettled` and inspect each result.
// E: Choose based on semantics: "all-or-nothing" → `all`. "Best-effort" → `allSettled`.
// code:
const results = await Promise.allSettled([
  fetch("/a"),
  fetch("/b"),
  fetch("/c"),
]);

const errors = results
  .filter(r => r.status === "rejected")
  .map(r => r.reason);

const data = results
  .filter(r => r.status === "fulfilled")
  .map(r => r.value);

if (errors.length) console.warn("some failed:", errors);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is an async IIFE?
// A: An immediately-invoked async function: `(async () => { await ... })()`. Used to use `await` at top level in CommonJS or non-async contexts.
// E: Always attach `.catch` to surface unhandled rejections. Becoming less common with top-level await in ESM.
// code:
(async () => {
  try {
    const data = await fetch("/api");
    console.log(data);
  } catch (e) {
    console.error(e);
  }
})();

// Or with name
async function main() { /* ... */ }
main().catch(err => process.exit(1));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are common pitfalls of `await` in loops?
// A: Using `for...of` with `await` is sequential — slow if iterations are independent. Using `forEach` with `await` is broken — `forEach` ignores returned Promises. Use `Promise.all(arr.map(asyncFn))` for parallel.
// E: Sequential await is correct when iterations DEPEND on each other (rate limiting, ordering). Otherwise parallelize.
// code:
// Sequential — slow but ordered
for (const url of urls) {
  await fetch(url);
}

// Broken — forEach doesn't await
urls.forEach(async (url) => {
  await fetch(url);   // returned promise ignored
});

// Parallel
await Promise.all(urls.map(url => fetch(url)));

// Limited concurrency (custom, common pattern)
async function pool(items, limit, fn) {
  const results = [];
  const executing = [];
  for (const item of items) {
    const p = fn(item).then(r => results.push(r));
    executing.push(p);
    if (executing.length >= limit) {
      await Promise.race(executing);
      executing.splice(executing.findIndex(x => x === p), 1);
    }
  }
  await Promise.all(executing);
  return results;
}
