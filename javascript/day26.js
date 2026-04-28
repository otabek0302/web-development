// Interview Questions - Answers
// Day 26 (Hard) - Performance Optimization

// Q: 1. What is debouncing?
// A: Debouncing delays invoking a function until `wait` ms have passed since the LAST call. Repeated rapid calls reset the timer; the function fires once after the burst settles.
// E: Use for events that fire continuously: search input, window resize, autosave. Wait too long → laggy UX. Too short → still spammy.
// code:
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

const onSearch = debounce((q) => fetch(`/api?q=${q}`), 300);
input.addEventListener("input", e => onSearch(e.target.value));

// With cancel
function debounceX(fn, wait) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is throttling?
// A: Throttling limits a function to run at most once per `wait` ms — even if called more frequently. Calls within the window are dropped (or queued).
// E: Use for events that need regular but bounded updates: scroll, mouse move, drag, button-spam protection.
// code:
function throttle(fn, wait) {
  let last = 0;
  return function (...args) {
    const now = Date.now();
    if (now - last >= wait) {
      last = now;
      fn.apply(this, args);
    }
  };
}

const onScroll = throttle(() => updatePosition(), 100);
window.addEventListener("scroll", onScroll);

// Trailing-edge throttle (also fires after burst ends)
function throttleTrail(fn, wait) {
  let last = 0, timer;
  return function (...args) {
    const now = Date.now();
    const remain = wait - (now - last);
    clearTimeout(timer);
    if (remain <= 0) { last = now; fn.apply(this, args); }
    else timer = setTimeout(() => { last = Date.now(); fn.apply(this, args); }, remain);
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is lazy evaluation?
// A: Lazy evaluation defers computation until the value is actually needed. Avoids work that's never used and enables infinite/streamed data.
// E: Generators are JS's main lazy tool. Iterators chain pull-based — values flow only when requested.
// code:
function* take(iter, n) {
  for (const v of iter) { if (n-- <= 0) return; yield v; }
}

function* map(iter, fn) {
  for (const v of iter) yield fn(v);
}

function* naturals() { let n = 0; while (true) yield n++; }

// Pull only what's needed
const first5Squares = [...take(map(naturals(), x => x * x), 5)];

// Lazy property
class Lazy {
  get expensive() {
    delete this.expensive;
    return this.expensive = computeOnce();
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is memoization?
// A: Caching the result of a function for given inputs so repeated calls return instantly. Effective for pure, expensive functions.
// E: Cache key generation matters — JSON.stringify works for simple args but not objects. Use WeakMap for object-keyed caching.
// code:
function memoize(fn) {
  const cache = new Map();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key);
  };
}

const fib = memoize((n) => n < 2 ? n : fib(n - 1) + fib(n - 2));
fib(40);   // fast

// WeakMap-based for object args (no leaks)
function memoizeObj(fn) {
  const cache = new WeakMap();
  return (obj) => {
    if (!cache.has(obj)) cache.set(obj, fn(obj));
    return cache.get(obj);
  };
}

// React useMemo / useCallback are domain-specific memoization

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is virtual DOM reconciliation conceptually?
// A: Maintain an in-memory tree mirroring the DOM. On state change, build a new virtual tree and DIFF it against the old one. Apply only the minimal real-DOM operations needed.
// E: Trades CPU (diffing) for fewer expensive DOM mutations. React/Vue popularized this; modern alternatives (Solid, Svelte) skip vDOM via fine-grained reactivity.
// code:
// Conceptual
function diff(oldTree, newTree) {
  if (oldTree.tag !== newTree.tag) return { type: "REPLACE", node: newTree };
  if (oldTree.text !== newTree.text) return { type: "TEXT", text: newTree.text };
  const childPatches = oldTree.children.map((c, i) => diff(c, newTree.children[i]));
  return { type: "PROPS_CHILDREN", patches: childPatches };
}

function patch(realNode, ops) { /* apply minimal mutations */ }

// React equivalent: <App /> — reconciler handles diff/patch
// Not just DOM — Fiber tree, async rendering, prioritization

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between layout, paint, and composite?
// A: Layout (reflow): browser computes geometry (sizes, positions). Paint: pixels are filled per layer. Composite: layers are combined into the final image. Layout is the most expensive; composite is cheap.
// E: Mutating geometry triggers layout. Mutating colors/box-shadow triggers paint. `transform` and `opacity` only trigger composite — much cheaper. Use for animations.
// code:
// Layout-triggering (slow)
el.style.width = "200px";
el.style.left = "100px";

// Paint-only
el.style.backgroundColor = "red";
el.style.boxShadow = "0 0 10px black";

// Composite-only (best for animation)
el.style.transform = "translate(100px, 0)";
el.style.opacity = "0.5";

// Force GPU layer (sometimes desired)
el.style.willChange = "transform";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is code splitting?
// A: Breaking the JS bundle into smaller chunks loaded on demand. Reduces initial load time. Implemented via dynamic `import()` or framework router-level lazy loading.
// E: Critical for SPAs — without it, users wait for code they may never use. Pair with caching for repeat visits.
// code:
// Dynamic import — loaded only when needed
button.addEventListener("click", async () => {
  const { default: Chart } = await import("./chart.js");
  new Chart().render();
});

// React lazy
const AdminPanel = React.lazy(() => import("./AdminPanel"));
<Suspense fallback={<Spinner/>}>
  <AdminPanel />
</Suspense>

// Webpack magic comments
import(/* webpackChunkName: "admin" */ "./admin");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is tree shaking and how does it work?
// A: Dead-code elimination during bundling. Bundlers analyze ESM static structure to determine unused exports and drop them.
// E: Requires ESM (CommonJS isn't statically analyzable). Side effects break shaking — declare `"sideEffects": false` in package.json when safe.
// code:
// utils.js
export const used = () => 1;
export const unused = () => /* lots of code */;

// app.js
import { used } from "./utils";
used();
// Bundler removes `unused` from output

// Side effects defeat shaking
// utils.js
console.log("loaded");   // side effect
export const fn = () => 1;
// Bundler keeps the whole file

// package.json
{ "sideEffects": false }   // mark as side-effect-free
{ "sideEffects": ["./src/polyfills.js"] }  // exceptions

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the cost of closures in hot code paths?
// A: Each closure allocates a function object plus captures. In hot loops, this can pressure GC and prevent inline caching. Engines deopt when shapes change frequently.
// E: Hoist function definitions out of loops. Avoid creating new closures per iteration when the closure is identical.
// code:
// Bad — new closure each iteration
function processAll(items) {
  return items.map(item => {
    return items.filter(i => i.x === item.x);   // closure over item
  });
}

// Better — hoist when possible
function processAll(items) {
  const groupBy = (arr, key, value) => arr.filter(i => i[key] === value);
  return items.map(item => groupBy(items, "x", item.x));
}

// Profile in Chrome DevTools → Performance, look at "self time" for closures

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are the performance implications of prototype chain lookups?
// A: Each property access walks up the chain until found. Deep chains and dynamic prototype changes prevent JIT optimizations. V8 uses "hidden classes" — instances with consistent shapes are optimized; mutating prototypes invalidates them.
// E: Don't `setPrototypeOf` at runtime. Initialize all properties in the constructor. Avoid sparse properties and dynamic deletion in hot paths.
// code:
// Stable shape — JIT can optimize
function User(name, age) {
  this.name = name;
  this.age = age;
}

// Bad — adds property later
function User2(name) { this.name = name; }
const u = new User2("A");
u.age = 30;     // shape change

// Bad — dynamic prototype change
const obj = {};
Object.setPrototypeOf(obj, OtherProto);   // deopts callers

// Bad — delete properties
delete obj.x;   // hash mode, slow

// Diagnose with V8 flags or Chrome DevTools → Performance
