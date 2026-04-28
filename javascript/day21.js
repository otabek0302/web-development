// Interview Questions - Answers
// Day 21 (Hard) - Memory Management & Garbage Collection

// Q: 1. How does garbage collection work in JavaScript?
// A: JS engines use automatic GC. The most common algorithm is mark-and-sweep: starting from "roots" (globals, stack), the GC marks all reachable objects; unmarked objects are freed.
// E: V8 uses a generational GC with separate young (short-lived) and old (long-lived) heaps. Most objects die young; this optimizes for that.
// code:
// You can't directly control GC, but you can hint to release references
let big = new Array(1e6);
useIt(big);
big = null;     // releases for GC

// WeakRef — manual weak reference (advanced)
const ref = new WeakRef({ x: 1 });
const target = ref.deref();   // get object or undefined if collected

// FinalizationRegistry — run callback when object is GC'd
const reg = new FinalizationRegistry((heldValue) => {
  console.log("collected:", heldValue);
});
reg.register({}, "info");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is a memory leak and how do you identify one?
// A: A memory leak is when memory is allocated but never freed despite no longer being needed. In JS, leaks happen when objects remain reachable from roots even though logically obsolete.
// E: Identify with Chrome DevTools "Memory" tab — take heap snapshots, look for growing object counts, detached DOM nodes, and listener counts.
// code:
// Leak example — unbounded array
const cache = [];
function addItem(item) { cache.push(item); }   // never cleared

// DevTools workflow:
// 1. Take heap snapshot
// 2. Perform action (open/close component)
// 3. Take another snapshot
// 4. "Comparison" view — what grew unexpectedly?

// Programmatic check
performance.memory?.usedJSHeapSize;   // Chrome only

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are the most common causes of memory leaks?
// A: (1) Unintended global variables, (2) forgotten event listeners, (3) timers/intervals not cleared, (4) detached DOM trees referenced from JS, (5) closures holding large objects, (6) growing caches without eviction.
// E: All of these have one root cause: a reference that "survives" past its purpose. Discipline + tooling = prevention.
// code:
// 1. Accidental global
function f() {
  someVar = 10;        // missing var/let — global
}

// 2. Forgotten listener
btn.addEventListener("click", handler);
// when btn is removed, handler still references it → leak

// 3. Forgotten interval
const id = setInterval(() => updateUI(), 100);
// after navigating away, must clearInterval(id)

// 4. Detached DOM
const detached = document.getElementById("x");
parent.removeChild(detached);    // gone from DOM
// but `detached` JS reference still holds it

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do `WeakMap` and `WeakSet` prevent memory leaks?
// A: Their KEYS (objects) are held weakly — if no other reference exists, the GC can collect them and the entry vanishes. Strong-referenced Maps/Sets prevent collection entirely.
// E: Use for ephemeral metadata associated with objects you don't own (DOM nodes, library instances). Cannot iterate — by design (entries can disappear at any time).
// code:
const meta = new WeakMap();

function tag(node, info) {
  meta.set(node, info);    // weak — node can still be GC'd
}

// vs strong Map (leak risk)
const strong = new Map();
strong.set(node, info);    // node won't be GC'd until strong.delete

// Private data via WeakMap
const privates = new WeakMap();
class Foo {
  constructor() { privates.set(this, { secret: 42 }); }
  get secret() { return privates.get(this).secret; }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the mark-and-sweep algorithm?
// A: Two phases: (1) MARK — start at roots, recursively mark all reachable objects. (2) SWEEP — walk the heap; free everything not marked. Modern engines add generational and incremental optimizations.
// E: Replaced reference counting (which can't handle cycles). All major JS engines use mark-and-sweep variants.
// code:
// Cycle that reference counting would leak — but mark-and-sweep handles
let a = {};
let b = {};
a.b = b;
b.a = a;

a = null;
b = null;
// Both unreachable from roots → both collected

// V8 uses generational + mark-compact + concurrent
// see: --trace-gc flag for diagnostics

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do event listeners cause memory leaks?
// A: Each listener holds a reference to the element AND the handler closure. If the element is removed from DOM but the listener isn't, the handler (and any captured variables) is still in memory.
// E: Always pair `addEventListener` with `removeEventListener`. Or use `AbortController` for grouped cleanup.
// code:
// Leak
function setup() {
  const big = new Array(1e6);
  document.body.addEventListener("click", () => use(big));
}
// `big` lives as long as the listener

// Fix with cleanup
function setupSafe() {
  const handler = () => doWork();
  document.body.addEventListener("click", handler);
  return () => document.body.removeEventListener("click", handler);
}

// AbortController (modern)
const ctrl = new AbortController();
window.addEventListener("scroll", onScroll, { signal: ctrl.signal });
ctrl.abort();    // removes listener

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is a detached DOM tree memory leak?
// A: A DOM node is removed from the document but JS still holds a reference. The node (and all its children) cannot be GC'd. Common in SPAs that keep references to old views.
// E: Especially problematic with images, video, and large subtrees. Audit with DevTools Memory tab → "Detached" filter.
// code:
let cached;
function init() {
  cached = document.getElementById("widget");
}
init();
document.body.removeChild(cached);   // removed from DOM
// `cached` JS variable still references it — detached leak

// Fix
cached = null;

// React/SPA pattern — clear refs in cleanup
useEffect(() => {
  const node = ref.current;
  return () => { ref.current = null; };
}, []);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the difference between strong and weak references?
// A: A strong reference prevents GC — the object lives as long as a strong ref exists. A weak reference does NOT prevent GC — when only weak refs remain, the object can be collected.
// E: All normal variables and properties are strong. Use `WeakRef`, `WeakMap`, or `WeakSet` for weak refs. Don't use weakness to defer cleanup — use it to safely cache.
// code:
// Strong
const cache = new Map();
cache.set(key, big);    // big lives as long as cache

// Weak
const cache2 = new WeakMap();
cache2.set(key, big);   // big can still be collected if key is gone

// WeakRef
const ref = new WeakRef(big);
ref.deref();    // returns big or undefined if collected

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do closures retain memory?
// A: A closure captures its enclosing scope. As long as the closure exists, ALL captured variables remain in memory — even ones the closure doesn't actually use (engines may optimize unused ones away, but conservatively).
// E: Be careful storing closures in long-lived collections (event listeners, caches). Consider extracting only the data you need.
// code:
// Leaky
function make() {
  const huge = new Array(1e6);
  const small = "x";
  return () => small;       // engine MAY keep `huge` alive
}

// Cleaner — extract only what's needed
function make2() {
  const huge = new Array(1e6);
  const small = "x";
  function inner(s) { return s; }
  return inner.bind(null, small);   // huge no longer captured
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you profile memory in Chrome DevTools?
// A: (1) Memory tab → "Heap snapshot" for one-time analysis. (2) "Allocations on timeline" to see allocation pattern. (3) "Allocation sampling" for low-overhead profiling. (4) Compare snapshots to find what grew.
// E: Combine with Performance tab for CPU+memory analysis. Force GC with the trash icon before snapshots for cleaner results.
// code:
// Workflow
// 1. Open DevTools → Memory
// 2. Take baseline snapshot
// 3. Perform suspect action (open/close component, navigate)
// 4. Take second snapshot
// 5. Use "Comparison" view — sort by "# Delta"
// 6. Look for growing object types, detached nodes

// In code — performance.measureUserAgentSpecificMemory (origin-isolated)
const result = await performance.measureUserAgentSpecificMemory();
console.log(result.bytes);   // bytes used
