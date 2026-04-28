// Interview Questions - Answers
// Day 10 (Easy) - Callbacks & Error-First Pattern

// Q: 1. What is the error-first callback pattern?
// A: Node's classic async API convention: the callback's first argument is the error (`null` if none); subsequent arguments are the result. Predates Promises and is still common in legacy/Node-core APIs.
// E: Always check `err` first. Don't `throw` from a callback — it crashes the process. Pass errors to the callback's `err` arg instead.
// code:
const fs = require("fs");

fs.readFile("./file.txt", "utf8", (err, data) => {
  if (err) return console.error("failed:", err);
  console.log(data);
});

// Custom function
function loadUser(id, cb) {
  db.find(id, (err, user) => {
    if (err) return cb(err);
    cb(null, user);
  });
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is "callback hell" and how do you avoid it?
// A: Deeply nested callbacks where each step depends on the previous. Hard to read, maintain, and reason about. Solutions: named functions, control-flow libraries (async.js), Promises, async/await.
// E: Modern Node code uses async/await almost exclusively. Convert legacy callbacks with `util.promisify`.
// code:
// Hell
fs.readFile("./a", (err, a) => {
  if (err) return done(err);
  fs.readFile("./b", (err, b) => {
    if (err) return done(err);
    fs.readFile("./c", (err, c) => {
      if (err) return done(err);
      done(null, a + b + c);
    });
  });
});

// Modern
async function loadAll() {
  const [a, b, c] = await Promise.all([
    fs.promises.readFile("./a"),
    fs.promises.readFile("./b"),
    fs.promises.readFile("./c"),
  ]);
  return a + b + c;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you convert callback APIs to Promises?
// A: Use `util.promisify(fn)` for standard error-first signatures. Or wrap manually: `new Promise((resolve, reject) => fn(args, (err, val) => err ? reject(err) : resolve(val)))`.
// E: Most Node-core modules now have a Promise version (`fs/promises`, `dns/promises`, etc.) — prefer those over manual conversion.
// code:
const { promisify } = require("util");
const fs = require("fs");

const readFile = promisify(fs.readFile);
const data = await readFile("./README.md", "utf8");

// Manual wrap
function readFileP(path) {
  return new Promise((res, rej) =>
    fs.readFile(path, (err, data) => err ? rej(err) : res(data))
  );
}

// Already-Promise versions
const fsp = require("fs/promises");
await fsp.readFile("./README.md", "utf8");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `util.promisify` and how does it work?
// A: A helper that wraps an error-first callback function so it returns a Promise. Recognizes the standard `(err, result) => ...` signature.
// E: For functions with non-standard signatures, set `fn[promisify.custom]` to a function returning a Promise — promisify uses it.
// code:
const { promisify } = require("util");

// Standard signature works automatically
const setTimeoutP = promisify(setTimeout);
await setTimeoutP(1000);

// Custom signature override
const oldFn = (a, b, cb) => cb(a + b);   // not error-first

oldFn[promisify.custom] = (a, b) =>
  new Promise(res => oldFn(a, b, res));

const sum = await promisify(oldFn)(1, 2);   // 3

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `util.callbackify`?
// A: The inverse of `promisify` — turns an async function (one that returns a Promise) into one that takes an error-first callback. Useful for adapting modern code to legacy callback-based APIs.
// E: Less common than `promisify`. Mainly used when integrating with libraries that demand callbacks.
// code:
const { callbackify } = require("util");

async function asyncFn(x) { return x * 2; }

const cbFn = callbackify(asyncFn);
cbFn(5, (err, val) => {
  if (err) return console.error(err);
  console.log(val);    // 10
});

// Useful when a library expects callbacks
oldEventBus.on("data", callbackify(handleAsync));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. Why is throwing inside a callback dangerous?
// A: Async callbacks are invoked from outside the original function's call stack. A `throw` propagates to the event loop's tick — there's nothing to catch it, so it triggers `uncaughtException` and (by default) crashes Node.
// E: Always pass errors to the callback's first argument instead. Wrap untrusted code in try/catch inside the callback.
// code:
// BAD
fs.readFile("./file", (err, data) => {
  if (err) throw err;          // propagates uncaught
  process(data);
});

// Good
fs.readFile("./file", (err, data) => {
  if (err) return handleError(err);
  try { process(data); }
  catch (e) { handleError(e); }
});

// In your own callback API
function loadItem(id, cb) {
  // never throw; always cb(err)
  if (!id) return cb(new TypeError("id required"));
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between sync and async callbacks?
// A: Sync callbacks execute IMMEDIATELY during the calling function. Async callbacks execute LATER — typically after I/O completes or a timer fires. Mixing both in one API is confusing — pick one.
// E: Always defer your custom callback async (use `setImmediate`/`queueMicrotask`) for predictable behavior. Synchronous-or-async APIs are a famous source of bugs (Zalgo).
// code:
// Confusing — sometimes sync, sometimes async
function maybe(value, cb) {
  if (cache.has(value)) cb(null, cache.get(value));   // sync
  else fetch(value, cb);                                // async
}

// Predictable — always async
function always(value, cb) {
  if (cache.has(value)) {
    setImmediate(() => cb(null, cache.get(value)));
  } else fetch(value, cb);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the difference between Promises and callbacks?
// A: Callbacks: receive `(err, result)`, run when work completes. Promises: returned by the function; consumed via `.then`/`.catch` or `await`. Promises chain naturally and integrate with try/catch.
// E: Promises also catch synchronous throws and unify error handling. New code uses Promises/async-await; callbacks remain in some Node-core APIs.
// code:
// Callback
fs.readFile("./f", (err, data) => err ? handle(err) : process(data));

// Promise
fs.promises.readFile("./f")
  .then(process)
  .catch(handle);

// async/await
try {
  const data = await fs.promises.readFile("./f");
  process(data);
} catch (err) {
  handle(err);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you handle errors in a chain of callbacks?
// A: Pass errors UP via the callback's first arg at each level. Each layer either handles or forwards. Avoid swallowing errors — at minimum log them.
// E: Async control libraries (async.js) and Promise/await replace most of this manual passing.
// code:
function step1(cb) {
  fs.readFile("./a", (err, data) => {
    if (err) return cb(err);            // forward
    cb(null, data);
  });
}

function step2(input, cb) {
  fs.writeFile("./out", input, err => cb(err));
}

function pipeline(cb) {
  step1((err, data) => {
    if (err) return cb(err);
    step2(data, (err) => {
      if (err) return cb(err);
      cb(null, "done");
    });
  });
}

// async/await — way clearer
async function pipeline() {
  const data = await fs.promises.readFile("./a");
  await fs.promises.writeFile("./out", data);
  return "done";
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the "Node-style callback" expected by libraries?
// A: A function with signature `(err, result) => void`, where `err` is null/undefined on success. This is the contract for `util.promisify`, `util.callbackify`, `async.parallel`, and most Node-core APIs.
// E: Stick to this convention in your own callback APIs for interop with the rest of the ecosystem.
// code:
// Standard
function loadConfig(cb) {
  fs.readFile("./config.json", "utf8", (err, text) => {
    if (err) return cb(err);
    try { cb(null, JSON.parse(text)); }
    catch (e) { cb(e); }
  });
}

loadConfig((err, config) => {
  if (err) console.error(err);
  else console.log(config);
});

// Promisify works automatically
const loadConfigP = require("util").promisify(loadConfig);
const config = await loadConfigP();
