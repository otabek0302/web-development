// Interview Questions - Answers
// Day 17 (Medium) - Event Loop

// Q: 1. What is the JavaScript Event Loop?
// A: The Event Loop is the mechanism that allows single-threaded JS to handle async operations. It continuously checks the call stack; when empty, it pulls callbacks from the task queue (or microtask queue) and pushes them onto the stack to execute.
// E: Understanding the Event Loop is essential for predicting async execution order and debugging timing issues in real apps.
// code:
console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3"));
console.log("4");
// Output: 1, 4, 3, 2
// sync first, then microtasks (Promise), then macrotasks (setTimeout)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the call stack?
// A: A LIFO data structure tracking active function calls. When you call a function, a frame is pushed; when it returns, the frame is popped. Stack overflow occurs when too many frames pile up (deep recursion).
// E: JavaScript is single-threaded — only one stack. Async work is offloaded to Web APIs / Node APIs and re-enters via the Event Loop.
// code:
function a() { b(); }
function b() { c(); }
function c() { console.trace(); }   // see stack
a();
// Trace: c → b → a

// Stack overflow
function recurse() { recurse(); }
// recurse();   // RangeError: Maximum call stack size exceeded

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the difference between microtasks and macrotasks?
// A: Microtasks (Promise callbacks, queueMicrotask, MutationObserver) run AFTER the current task and BEFORE the next macrotask. Macrotasks (setTimeout, setInterval, I/O, UI events) run one per Event Loop turn.
// E: All microtasks drain before the next render or macrotask. Long microtask chains can starve macrotasks and freeze the UI.
// code:
console.log("start");

setTimeout(() => console.log("macro"), 0);

Promise.resolve().then(() => {
  console.log("micro 1");
  Promise.resolve().then(() => console.log("micro 2"));
});

queueMicrotask(() => console.log("micro 3"));

console.log("end");
// start, end, micro 1, micro 3, micro 2, macro

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are examples of microtasks vs macrotasks?
// A: Microtasks: Promise.then/catch/finally, queueMicrotask, MutationObserver, process.nextTick (Node). Macrotasks: setTimeout, setInterval, setImmediate (Node), I/O, UI rendering, message events.
// E: When you `await` something, the resumption is scheduled as a microtask. Knowing which queue your callback lives in helps debug ordering bugs.
// code:
// All microtasks
Promise.resolve().then(() => {});
queueMicrotask(() => {});

// All macrotasks
setTimeout(() => {}, 0);
setInterval(() => {}, 1000);
// setImmediate(() => {});      // Node-only

// Await is a microtask
async function f() {
  console.log("a");
  await null;
  console.log("b");        // scheduled as microtask
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does `setTimeout(fn, 0)` work?
// A: Schedules `fn` as a macrotask to run AFTER the current synchronous code and ALL pending microtasks. The minimum delay in browsers is ~4ms after some nesting; not actually 0.
// E: Use it to defer work until after the current task — e.g., to break up long computations or yield to the renderer. Avoid for precise timing.
// code:
console.log("1");
setTimeout(() => console.log("2"), 0);
console.log("3");
// 1, 3, 2

// Yield to browser to render
function chunkedWork(items) {
  const slice = items.splice(0, 100);
  process(slice);
  if (items.length) setTimeout(() => chunkedWork(items), 0);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `requestAnimationFrame` and how does it fit in the Event Loop?
// A: `requestAnimationFrame(cb)` schedules `cb` to run BEFORE the next browser repaint, typically ~60 times per second. It's a special queue, separate from setTimeout.
// E: Use for animations, DOM updates, and synchronizing with the render cycle. Avoids tearing and produces smoother updates than setTimeout.
// code:
function animate(time) {
  element.style.transform = `translateX(${time / 10}px)`;
  requestAnimationFrame(animate);    // schedule next frame
}
requestAnimationFrame(animate);

// vs setTimeout — not synced to refresh
function bad() {
  element.style.left = (parseInt(element.style.left) + 1) + "px";
  setTimeout(bad, 16);              // approximate — janky
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is starvation in the Event Loop?
// A: Starvation occurs when a queue is monopolized so other tasks never run. E.g., infinite microtasks (each `.then` chains another) prevent the next macrotask from ever running, freezing the UI.
// E: Avoid recursive Promise chains in tight loops. If you need to do lots of work, periodically yield via `setTimeout(fn, 0)` to allow the renderer to run.
// code:
// STARVATION — UI freezes
function starve() {
  Promise.resolve().then(starve);   // microtasks never end
}

// Better — yield via macrotask
function noStarve(work) {
  if (work.length === 0) return;
  process(work.shift());
  setTimeout(() => noStarve(work), 0);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What happens when an error is thrown in a microtask?
// A: It becomes an "unhandled rejection" — caught by `window.onunhandledrejection` (browser) or `process.on("unhandledRejection")` (Node). Doesn't propagate to surrounding sync code.
// E: Always attach `.catch` to Promises or use `try/catch` with `await`. Unhandled rejections in newer Node versions crash the process.
// code:
Promise.resolve().then(() => {
  throw new Error("microtask");
});
// Becomes unhandled rejection

// Catch it
window.addEventListener("unhandledrejection", (e) => {
  e.preventDefault();         // suppress default logging
  console.error("Caught:", e.reason);
});

// Always handle
Promise.resolve().then(() => { throw new Error("x"); }).catch(console.error);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How does the Node.js event loop differ from the browser's?
// A: Same core idea, but Node has more phases: timers, pending callbacks, idle/prepare, poll (I/O), check (`setImmediate`), close callbacks. `process.nextTick` is a special queue with higher priority than microtasks.
// E: `setImmediate` runs in the check phase (after I/O); `setTimeout(fn, 0)` runs in the timer phase. Their relative order is implementation-dependent for one-off calls.
// code:
// Node-specific
process.nextTick(() => console.log("nextTick"));     // before microtasks
Promise.resolve().then(() => console.log("promise"));// microtask
setImmediate(() => console.log("setImmediate"));     // check phase
setTimeout(() => console.log("setTimeout"), 0);      // timer phase

// Typical output: nextTick → promise → setImmediate/setTimeout (vary)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `queueMicrotask` and when should you use it?
// A: `queueMicrotask(fn)` explicitly schedules `fn` as a microtask. It's the recommended way to defer work to the microtask queue without misuse of `Promise.resolve().then()`.
// E: Useful in libraries to ensure callbacks run AFTER current sync code but BEFORE the next render. Cleaner intent than `Promise.resolve().then(fn)`.
// code:
queueMicrotask(() => console.log("microtask"));

// vs Promise.resolve
Promise.resolve().then(() => console.log("microtask"));   // same effect

// vs setTimeout(fn, 0)
setTimeout(() => console.log("macro"), 0);                 // different — runs later

// Use for deferred update without the Promise overhead
class Observable {
  notify(value) {
    queueMicrotask(() => this.listeners.forEach(l => l(value)));
  }
}
