// Interview Questions - Answers
// Day 15 (Medium) - Promises

// Q: 1. What is a Promise and what states can it be in?
// A: A Promise is an object representing the eventual completion or failure of an async operation. States: `pending` (initial), `fulfilled` (resolved with value), or `rejected` (failed with reason). Once settled, a Promise's state is immutable.
// E: Once fulfilled or rejected, additional `then`/`catch` handlers still receive the result asynchronously. Promises always settle ASYNCHRONOUSLY.
// code:
const p = new Promise((resolve, reject) => {
  setTimeout(() => resolve(42), 100);
});

p.then(v => console.log(v));      // 42 after 100ms

const failed = new Promise((_, reject) => reject(new Error("boom")));
failed.catch(e => console.log(e.message));   // "boom"

// Already settled
Promise.resolve("ready").then(console.log);   // "ready"
Promise.reject("nope").catch(console.log);    // "nope"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How does `Promise.all()` work?
// A: Takes an iterable of Promises; returns a Promise that fulfills with an array of all results IF all succeed. If ANY rejects, the returned Promise rejects immediately with that reason.
// E: Use for parallel operations that all must succeed. For partial results, use `Promise.allSettled` instead.
// code:
const results = await Promise.all([
  fetch("/api/users"),
  fetch("/api/posts"),
  fetch("/api/comments"),
]);
// All resolved — array in input order

// Fast-fail
try {
  await Promise.all([
    Promise.resolve(1),
    Promise.reject("oops"),
    Promise.resolve(3),
  ]);
} catch (e) {
  console.log(e);   // "oops" — others still ran but result discarded
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the difference between `Promise.all()` and `Promise.allSettled()`?
// A: `all` rejects on first failure. `allSettled` waits for ALL Promises and returns an array of `{status, value}` or `{status, reason}` for each.
// E: Use `allSettled` when you want results from successful ones even if some fail. Common for batch operations like sending notifications.
// code:
const results = await Promise.allSettled([
  Promise.resolve(1),
  Promise.reject("err"),
  Promise.resolve(3),
]);

results.forEach(r => {
  if (r.status === "fulfilled") console.log("OK", r.value);
  else console.log("FAIL", r.reason);
});
// OK 1, FAIL err, OK 3

// Filter successes
const successes = results
  .filter(r => r.status === "fulfilled")
  .map(r => r.value);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `Promise.race()`?
// A: Returns a Promise that settles (fulfills or rejects) as soon as ANY input Promise settles — with that first one's value or reason.
// E: Useful for timeouts: race a real Promise against a timeout Promise. Note: the slower ones still run; race only ignores their result.
// code:
function withTimeout(promise, ms) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error("timeout")), ms)
  );
  return Promise.race([promise, timeout]);
}

await withTimeout(fetch("/slow"), 5000);

// First to settle wins (incl. rejections)
Promise.race([
  new Promise(r => setTimeout(r, 100, "fast")),
  new Promise(r => setTimeout(r, 500, "slow")),
]).then(console.log);   // "fast"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Promise.any()`?
// A: Returns a Promise that fulfills with the first FULFILLED Promise. Rejects only if ALL Promises reject — with an `AggregateError` containing all reasons.
// E: Use when you have multiple sources and need any one to succeed (e.g., trying mirror servers). Opposite of `Promise.all`.
// code:
const result = await Promise.any([
  fetch("https://mirror1.com/data"),
  fetch("https://mirror2.com/data"),
  fetch("https://mirror3.com/data"),
]);
// Returns first to succeed

try {
  await Promise.any([
    Promise.reject("e1"),
    Promise.reject("e2"),
  ]);
} catch (err) {
  err instanceof AggregateError;    // true
  err.errors;                        // ["e1", "e2"]
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How does Promise chaining work?
// A: `.then()` returns a new Promise. Whatever you return from a handler becomes the next Promise's value. Returning a Promise causes the chain to wait for it.
// E: Throwing inside `.then` causes the next Promise to reject. Mistakes: forgetting `return` (chain breaks) or nesting Promises (forms a tree, not a chain).
// code:
fetch("/user/1")
  .then(res => res.json())          // returned Promise → awaited
  .then(user => fetch(`/posts/${user.id}`))
  .then(res => res.json())
  .then(posts => console.log(posts))
  .catch(err => console.error(err));

// Chain breaks if you forget return
fetch("/x").then(res => {
  res.json().then(data => console.log(data));   // nested — bad
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is a thenable?
// A: Any object with a `.then(resolve, reject)` method. Promise APIs treat thenables polymorphically — `Promise.resolve(thenable)` will adopt its eventual state.
// E: Used to interop with non-native Promise libraries (jQuery deferreds, Bluebird). Generally, just use native Promises.
// code:
const thenable = {
  then(resolve, reject) {
    setTimeout(() => resolve(42), 100);
  },
};

await thenable;                       // 42
Promise.resolve(thenable).then(v => console.log(v));  // 42

// jQuery example (legacy)
// Promise.resolve($.ajax("/data")).then(...)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you convert a callback to a Promise?
// A: Wrap the callback API in `new Promise((resolve, reject) => ...)`. Call `resolve(value)` on success and `reject(error)` on failure. Node provides `util.promisify` for the standard error-first pattern.
// E: Always handle BOTH success and error paths. Don't `resolve(err)` — that's a fulfilled state with an error value.
// code:
function fileSize(path) {
  return new Promise((resolve, reject) => {
    fs.stat(path, (err, stats) => {
      if (err) reject(err);
      else resolve(stats.size);
    });
  });
}

await fileSize("./README.md");

// Node util.promisify
const { promisify } = require("util");
const stat = promisify(fs.stat);
const stats = await stat("./README.md");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What happens if you throw inside a `.then()` callback?
// A: The throw becomes a rejection of the Promise returned by `.then`. The next `.catch` (or rejection handler) in the chain handles it.
// E: This makes try/catch and Promise rejection unified — synchronous errors in handlers don't crash the chain. They simply become rejections.
// code:
Promise.resolve(1)
  .then(v => {
    if (v < 10) throw new Error("too small");
    return v;
  })
  .catch(err => console.log(err.message));   // "too small"

// Async function automatically converts throws to rejections
async function check(v) {
  if (v < 10) throw new Error("too small");
  return v;
}
check(1).catch(console.log);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `.finally()` used for?
// A: `.finally(callback)` runs after the Promise settles (whether fulfilled or rejected). Doesn't receive the value; doesn't change the Promise's state unless callback throws.
// E: Use for cleanup like hiding loading spinners, closing connections, or releasing locks — things that should run regardless of outcome.
// code:
showSpinner();
fetch("/api")
  .then(res => res.json())
  .then(data => render(data))
  .catch(err => showError(err))
  .finally(() => hideSpinner());      // always runs

// Async/await equivalent — try/finally
async function load() {
  showSpinner();
  try {
    const res = await fetch("/api");
    return await res.json();
  } finally {
    hideSpinner();
  }
}
