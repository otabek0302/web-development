// Interview Questions - Answers
// Day 24 (Hard) - Advanced Async Patterns

// Q: 1. How would you implement your own Promise from scratch?
// A: Track state (pending/fulfilled/rejected), value, and arrays of `then`/`catch` handlers. Resolve/reject transitions state and flushes handlers asynchronously via `queueMicrotask`.
// E: A real implementation must handle thenable adoption, chaining (`then` returns new Promise), and error propagation — Promises/A+ is the spec.
// code:
class MyPromise {
  constructor(executor) {
    this.state = "pending";
    this.value = undefined;
    this.callbacks = [];
    const resolve = (v) => this._settle("fulfilled", v);
    const reject = (e) => this._settle("rejected", e);
    try { executor(resolve, reject); } catch (e) { reject(e); }
  }
  _settle(state, v) {
    if (this.state !== "pending") return;
    this.state = state;
    this.value = v;
    queueMicrotask(() => this.callbacks.forEach(c => c()));
  }
  then(onFul, onRej) {
    return new MyPromise((res, rej) => {
      const run = () => {
        try {
          const handler = this.state === "fulfilled" ? onFul : onRej;
          if (!handler) return (this.state === "fulfilled" ? res : rej)(this.value);
          res(handler(this.value));
        } catch (e) { rej(e); }
      };
      this.state === "pending" ? this.callbacks.push(run) : queueMicrotask(run);
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is async iteration (`for await...of`)?
// A: Iterates over an async iterable — objects with a `Symbol.asyncIterator` method whose `next()` returns a Promise. Each iteration awaits the next value before processing.
// E: Use for streams, paginated APIs, server-sent events. Built into Node streams and `fetch` response bodies.
// code:
async function* paginate(url) {
  let next = url;
  while (next) {
    const res = await fetch(next);
    const { items, nextUrl } = await res.json();
    yield* items;
    next = nextUrl;
  }
}

for await (const item of paginate("/api/p/1")) {
  console.log(item);
}

// Streaming response (browser fetch)
async function readStream(res) {
  for await (const chunk of res.body) {
    console.log(new TextDecoder().decode(chunk));
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `AbortController` and `AbortSignal`?
// A: `AbortController` provides a way to cancel async operations. Create a controller, pass `controller.signal` to a cancellable API (`fetch`, listeners, custom). Call `controller.abort()` to trigger cancellation.
// E: Standard cancellation primitive. Used by `fetch`, `addEventListener`, AbortablePromise libraries. Pass `{ signal }` through your own async APIs.
// code:
const ctrl = new AbortController();

fetch("/slow", { signal: ctrl.signal })
  .catch(err => {
    if (err.name === "AbortError") console.log("cancelled");
  });

setTimeout(() => ctrl.abort(), 1000);   // cancel after 1s

// Custom cancellable function
function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("aborted", "AbortError"));
    const id = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(id);
      reject(new DOMException("aborted", "AbortError"));
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the best pattern for racing a Promise against a timeout?
// A: Use `Promise.race` with a timeout Promise — but use `AbortController` to actually cancel the underlying operation, not just abandon it.
// E: Without abort, the original operation still runs to completion. For `fetch`, pass the signal so the network request actually stops.
// code:
function withTimeout(asyncFn, ms) {
  const ctrl = new AbortController();
  const timeout = new Promise((_, reject) =>
    setTimeout(() => {
      ctrl.abort();
      reject(new Error("timeout"));
    }, ms)
  );
  return Promise.race([asyncFn(ctrl.signal), timeout]);
}

await withTimeout((signal) => fetch("/slow", { signal }), 5000);

// Bad — lets it leak
const timeout = new Promise((_, r) => setTimeout(() => r("t/o"), 5000));
await Promise.race([fetch("/slow"), timeout]);   // fetch keeps running

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you implement a retry mechanism for Promises?
// A: Wrap the call in a loop or recursive helper. On rejection, wait (often with exponential backoff and jitter) and retry up to a limit. Surface the final error.
// E: Always cap retries and total time. Add jitter to avoid thundering-herd. Distinguish retryable errors (network, 5xx) from fatal ones (4xx, validation).
// code:
async function retry(fn, { tries = 3, baseDelay = 200 } = {}) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); }
    catch (err) {
      lastErr = err;
      if (i === tries - 1) break;
      const wait = baseDelay * 2 ** i + Math.random() * 100;
      await new Promise(r => setTimeout(r, wait));
    }
  }
  throw lastErr;
}

await retry(() => fetch("/api"), { tries: 5 });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is async queue processing (concurrency limiting)?
// A: Process N items in parallel — but no more than `limit` at a time. Common need: rate-limited APIs, bounded resource pools. Pattern: a worker pool draining an array.
// E: `Promise.all(items.map(fn))` runs all simultaneously — bad if `items` is huge. Use a pool to bound concurrency.
// code:
async function pool(items, limit, fn) {
  const results = [];
  const workers = Array.from({ length: limit }, async () => {
    while (items.length) {
      const item = items.shift();
      results.push(await fn(item));
    }
  });
  await Promise.all(workers);
  return results;
}

await pool(urls, 5, fetch);    // 5 concurrent fetches max

// Library: p-limit
// const limit = pLimit(5);
// await Promise.all(urls.map(u => limit(() => fetch(u))));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you cancel an async operation in JavaScript?
// A: There's no built-in "cancel a Promise" — Promises are non-cancellable by design. Standard approach: pass an `AbortSignal` to the work; the work checks it and stops voluntarily.
// E: Library Promises (Bluebird) have `.cancel()`, but the native pattern is signal-based. Cleanup must be explicit (close fetches, clear timers).
// code:
async function search(query, signal) {
  await new Promise(r => setTimeout(r, 100));
  if (signal?.aborted) throw new DOMException("aborted", "AbortError");
  const res = await fetch(`/api?q=${query}`, { signal });
  return res.json();
}

const ctrl = new AbortController();
const p = search("foo", ctrl.signal);
ctrl.abort();   // operation will throw AbortError

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the difference between `Promise.allSettled` and `Promise.all` error behavior?
// A: `Promise.all` rejects on the FIRST failure — you only see one error, and other results are discarded (their work still ran). `Promise.allSettled` waits for ALL and returns each result's status.
// E: Use `all` when failure should abort the workflow. Use `allSettled` for best-effort batching where partial results are useful.
// code:
const results = await Promise.allSettled([
  fetch("/api/1"),
  fetch("/api/2"),    // suppose fails
  fetch("/api/3"),
]);

const ok = results.filter(r => r.status === "fulfilled").map(r => r.value);
const failed = results.filter(r => r.status === "rejected").map(r => r.reason);

// vs all — fast-fail
try {
  await Promise.all([...]);
} catch (firstErr) {
  // others may still be running in the background
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What are the pitfalls of `async/await` in loops?
// A: `for...of` with `await` is sequential — slow if iterations are independent. `forEach` IGNORES returned Promises — `await` inside forEach is broken. Map+all is parallel — but no order/concurrency control.
// E: Choose deliberately: sequential for ordering/throttle, parallel via `Promise.all` for speed, pool for bounded concurrency.
// code:
// Sequential — slow but ordered
for (const u of urls) await fetch(u);

// BROKEN
urls.forEach(async (u) => await fetch(u));   // outer doesn't wait

// Parallel
await Promise.all(urls.map(u => fetch(u)));

// Sequential reduce — collects results
const results = await urls.reduce(async (accP, u) => {
  const acc = await accP;
  return [...acc, await fetch(u)];
}, Promise.resolve([]));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the "async context" problem and how does `AsyncLocalStorage` solve it?
// A: In async code, "current request" / "current user" context is lost across `await` boundaries because there's no thread-local storage. Node's `AsyncLocalStorage` (and proposed JS `AsyncContext`) attaches data to async chains.
// E: Used heavily in Node frameworks for request-scoped logging, tracing, multi-tenant context, transactions.
// code:
// Node.js AsyncLocalStorage
const { AsyncLocalStorage } = require("async_hooks");
const als = new AsyncLocalStorage();

async function handleRequest(req) {
  await als.run({ requestId: req.id, user: req.user }, async () => {
    await doWork();   // can call als.getStore() anywhere within
  });
}

async function doWork() {
  await dbQuery();
  const ctx = als.getStore();
  console.log("Request:", ctx.requestId);
}

// Without ALS, you'd thread `ctx` through every function explicitly
