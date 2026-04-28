// Interview Questions - Answers
// Day 6 (Easy) - Events & EventEmitter

// Q: 1. What is the `EventEmitter` class?
// A: Node's built-in pub/sub mechanism. Objects can extend `EventEmitter` to emit named events; listeners subscribe with `.on()` and react. Used everywhere in Node — streams, HTTP server, process.
// E: Synchronous by default — listeners run sequentially during `emit()`. Long listeners block. Use `setImmediate`/`queueMicrotask` for async work.
// code:
const EventEmitter = require("events");

class Order extends EventEmitter {}

const order = new Order();

order.on("paid", (id) => console.log("paid:", id));
order.on("paid", () => sendEmail());

order.emit("paid", 42);    // both listeners run

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you subscribe to events with `on`, `once`, and `off`?
// A: `.on(event, fn)` adds a listener. `.once(event, fn)` adds a one-time listener (auto-removed after first call). `.off(event, fn)` (or `.removeListener`) removes a specific listener.
// E: Always remove listeners on cleanup to avoid memory leaks. Many built-in emitters fire the same event many times.
// code:
const ee = new EventEmitter();

const handler = (data) => console.log(data);
ee.on("data", handler);
ee.emit("data", 1);
ee.emit("data", 2);
ee.off("data", handler);    // or removeListener
ee.emit("data", 3);          // no log

// One-time
ee.once("ready", () => init());
ee.emit("ready");            // runs init
ee.emit("ready");            // no-op

// Remove all
ee.removeAllListeners("data");
ee.removeAllListeners();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What happens when you exceed the default listener limit?
// A: By default, more than 10 listeners on the same event triggers a memory leak warning. Configure with `setMaxListeners(n)` or set `defaultMaxListeners` globally.
// E: Usually a sign of a leak — listeners attached repeatedly without cleanup. Investigate before raising the limit.
// code:
const ee = new EventEmitter();

for (let i = 0; i < 11; i++) ee.on("x", () => {});
// Warning: Possible EventEmitter memory leak detected.
// 11 x listeners added. Use emitter.setMaxListeners() ...

// Adjust limit (locally)
ee.setMaxListeners(20);

// Globally
EventEmitter.defaultMaxListeners = 50;

// Or fix the actual leak — clean up properly!

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the order in which listeners are invoked?
// A: Listeners run in registration order, synchronously, in the same call stack as `emit()`. If a listener throws, subsequent listeners DO NOT run (unless caught).
// E: Wrap risky listeners in try/catch or schedule them async. Add an `error` listener to catch unhandled emitter errors.
// code:
const ee = new EventEmitter();

ee.on("x", () => console.log("first"));
ee.on("x", () => { throw new Error("boom"); });
ee.on("x", () => console.log("third"));   // never runs

try { ee.emit("x"); } catch (e) { console.log("caught"); }

// Solution — defensive listener
ee.on("x", () => {
  try { riskyWork(); } catch (e) { console.error(e); }
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the special `error` event?
// A: Emitting `"error"` on an EventEmitter without ANY error listener causes Node to print the stack and CRASH the process. Always handle errors on emitters you control.
// E: Built-in pattern — the only "magic" event in EventEmitter. Streams especially require error handlers; otherwise unhandled stream errors take down the process.
// code:
const ee = new EventEmitter();

// Crashes process
// ee.emit("error", new Error("bad"));   // Uncaught

// Always listen
ee.on("error", (err) => console.error("emitter error:", err));
ee.emit("error", new Error("bad"));   // logged, no crash

// Streams
const fs = require("fs");
fs.createReadStream("./missing.txt")
  .on("error", err => console.error(err.code))   // ENOENT
  .on("data", chunk => {});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you make an EventEmitter that emits async events?
// A: Schedule emits via `setImmediate`, `queueMicrotask`, or `process.nextTick`. By default emits are synchronous. The emitter API doesn't natively wait for async listeners.
// E: For async iteration of events, use `events.on()` (Node 12+) which returns an AsyncIterator.
// code:
const EventEmitter = require("events");
const { on, once } = require("events");

const ee = new EventEmitter();

setTimeout(() => ee.emit("ready", { ok: true }), 100);

// Wait once
const [data] = await once(ee, "ready");
console.log(data);    // { ok: true }

// Async iterate
for await (const [event] of on(ee, "data")) {
  console.log(event);
}

// Async-emit yourself
async function asyncEmit() {
  setImmediate(() => ee.emit("done"));
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you create custom EventEmitter classes?
// A: Extend `EventEmitter` (or `EventEmitter` directly) and add your own methods that internally `emit`.
// E: Use type-narrowed events with TypeScript or jsdoc to document the event contract. Prefer composition over inheritance when only some emitter behavior is needed.
// code:
const EventEmitter = require("events");

class JobQueue extends EventEmitter {
  constructor() {
    super();
    this.jobs = [];
  }
  push(job) {
    this.jobs.push(job);
    this.emit("queued", job);
    setImmediate(() => this.process());
  }
  process() {
    const job = this.jobs.shift();
    if (!job) return this.emit("idle");
    try { job(); this.emit("done", job); }
    catch (e) { this.emit("error", e); }
  }
}

const q = new JobQueue();
q.on("queued", j => console.log("queued"));
q.on("done", j => console.log("done"));
q.on("error", e => console.error(e));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the difference between `prependListener` and `on`?
// A: `on(event, fn)` adds a listener at the END of the listener array. `prependListener(event, fn)` adds it at the BEGINNING — so it runs first.
// E: Useful for monitoring/logging hooks that should observe events before normal listeners. `prependOnceListener` is the once variant.
// code:
const ee = new EventEmitter();

ee.on("x", () => console.log("normal"));
ee.prependListener("x", () => console.log("first"));   // runs FIRST

ee.emit("x");   // first → normal

// Often used in libraries
ee.prependOnceListener("error", err => log(err));    // log before any default

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you list all listeners on an emitter?
// A: `ee.listeners(event)` returns an array of registered listeners for the event. `ee.eventNames()` returns an array of event names with at least one listener. `ee.listenerCount(event)` returns the count.
// E: Useful for debugging leaks and verifying cleanup in tests.
// code:
const ee = new EventEmitter();

ee.on("x", () => 1);
ee.on("x", () => 2);
ee.on("y", () => 3);

ee.eventNames();           // [ "x", "y" ]
ee.listeners("x");         // [ Function, Function ]
ee.listenerCount("x");     // 2
ee.rawListeners("x");      // including wrappers (e.g., once)

// In tests
afterEach(() => {
  expect(ee.listenerCount("x")).toBe(0);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What's the difference between EventEmitter and the browser's EventTarget?
// A: `EventEmitter` (Node) uses string events with N-arity listeners. `EventTarget` (DOM/Browser) uses `Event` objects, supports capturing/bubbling, and listeners receive a single Event arg. Modern Node has both.
// E: Use `EventTarget` for DOM-style code or when you need standardized cancellation (`AbortSignal` is an `EventTarget`). Use `EventEmitter` for typical Node patterns.
// code:
// EventTarget (Node 14+)
const target = new EventTarget();

target.addEventListener("greet", (e) => console.log(e.detail));
target.dispatchEvent(new CustomEvent("greet", { detail: "hello" }));

// AbortController is EventTarget-based
const ctrl = new AbortController();
ctrl.signal.addEventListener("abort", () => console.log("aborted"));
ctrl.abort();

// EventEmitter
const ee = new EventEmitter();
ee.on("greet", (a, b) => console.log(a, b));   // multi-arg
ee.emit("greet", 1, 2);
