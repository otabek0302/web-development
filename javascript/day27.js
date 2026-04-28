// Interview Questions - Answers
// Day 27 (Hard) - Browser Internals & Web APIs

// Q: 1. What is event delegation?
// A: Attach ONE listener to a common ancestor instead of many to each child. Use the event's `target` to identify which child triggered it. Works because events bubble up the DOM.
// E: Reduces memory and handles dynamically-added elements without re-binding. Standard pattern for lists, tables, and tabs.
// code:
// Inefficient — listener per item
document.querySelectorAll("li").forEach(li => {
  li.addEventListener("click", handler);
});

// Delegated — one listener
document.querySelector("ul").addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (li) console.log("clicked:", li.textContent);
});

// Filter by data attribute
container.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (btn) actions[btn.dataset.action]();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is event bubbling and capturing?
// A: Capturing: event travels DOWN from window to target. Bubbling: travels UP from target back to window. By default, `addEventListener` listens on bubble phase. Pass `{ capture: true }` for capture phase.
// E: Most logic uses bubbling. Capturing is useful for intercepting events early (e.g., focus management, modals). `event.stopPropagation()` stops further travel.
// code:
parent.addEventListener("click", () => console.log("bubble parent"));
child.addEventListener("click", () => console.log("bubble child"));
parent.addEventListener("click", () => console.log("capture parent"), { capture: true });

// click child → "capture parent", "bubble child", "bubble parent"

// Stop bubbling
child.addEventListener("click", e => e.stopPropagation());

// stopImmediatePropagation also blocks other listeners on same element
btn.addEventListener("click", e => e.stopImmediatePropagation());

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `MutationObserver`?
// A: Watches DOM changes (additions, removals, attribute/text changes) and fires a callback with batched mutation records. Replaces deprecated mutation events.
// E: Used by frameworks for DOM diffing, by analytics for content tracking, and by extensions. Async — callbacks run as microtasks after the mutation batch.
// code:
const obs = new MutationObserver((records) => {
  for (const r of records) {
    if (r.type === "childList") console.log("nodes added:", r.addedNodes);
    if (r.type === "attributes") console.log("attr changed:", r.attributeName);
  }
});

obs.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  characterData: true,
});

obs.disconnect();   // stop watching

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `IntersectionObserver`?
// A: Detects when an element enters/exits the viewport (or another root). Async, batched — perfect for lazy loading, infinite scroll, scroll-triggered animations.
// E: Replaces janky `scroll` listeners that read `getBoundingClientRect()` (forces layout). IntersectionObserver runs off the main thread.
// code:
const obs = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.src = entry.target.dataset.src;   // lazy load
      obs.unobserve(entry.target);
    }
  });
}, { rootMargin: "100px" });

document.querySelectorAll("img[data-src]").forEach(img => obs.observe(img));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `requestAnimationFrame`?
// A: Schedules a callback to run BEFORE the next browser repaint, typically ~60fps. Synced with the display refresh, batched, and paused when the tab is hidden.
// E: Use for animations, smooth DOM updates, anything visual. Avoid setTimeout for animations — produces jank and wastes power on background tabs.
// code:
function animate(time) {
  el.style.transform = `translateX(${(time / 5) % 200}px)`;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Throttle work to a frame
let pending = false;
function onScroll() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    update();
    pending = false;
  });
}

// rAF cancels when tab is hidden — saves CPU
// requestIdleCallback for non-essential work

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the Critical Rendering Path?
// A: The sequence the browser performs to convert HTML/CSS/JS into pixels: HTML → DOM, CSS → CSSOM, both → Render Tree, layout, paint, composite. Optimize by reducing blocking resources and minimizing reflows.
// E: Blocking CSS halts rendering entirely; defer/async non-critical scripts; inline critical CSS; lazy-load below-fold content.
// code:
// Blocking
// <link rel="stylesheet" href="full.css">    blocks render
// <script src="big.js"></script>             blocks parsing

// Non-blocking patterns
// <link rel="preload" as="style" href="main.css" onload="this.rel='stylesheet'">
// <script src="app.js" defer></script>       runs after parse, in order
// <script src="ad.js" async></script>         runs whenever, no order

// Critical CSS — inline above-fold
// <style>/* critical styles */</style>

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is CORS and how does it work?
// A: CORS (Cross-Origin Resource Sharing) lets servers permit cross-origin browser requests via response headers (`Access-Control-Allow-Origin`). Without explicit allowance, browsers block reading responses from other origins.
// E: For non-simple requests (custom headers, methods, content-type), browser sends a `OPTIONS` preflight first. CORS is a browser-only protection; servers can talk anywhere.
// code:
// Server sends headers
// Access-Control-Allow-Origin: https://app.com
// Access-Control-Allow-Methods: GET, POST
// Access-Control-Allow-Headers: Content-Type, Authorization

// Client
fetch("https://api.com/data", {
  credentials: "include",       // send cookies
  headers: { "X-Custom": "1" }, // triggers preflight
});

// Common error: "No 'Access-Control-Allow-Origin' header" → server-side fix
// Wildcard `*` doesn't work with credentials

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the Same-Origin Policy?
// A: A foundational browser security rule: documents/scripts from one origin (scheme + host + port) cannot read responses from another origin without permission (CORS).
// E: Prevents malicious sites from reading your bank statement. CORS is the relaxation mechanism. JSONP/postMessage/iframes have their own rules.
// code:
// Origin = scheme + host + port
// https://app.com:443  ≠  https://api.com:443  (different host)
// https://app.com      ≠  http://app.com       (different scheme)
// https://app.com:443  =  https://app.com      (default port)

// Cross-document messaging via postMessage
window.parent.postMessage({ type: "ready" }, "https://parent.com");

window.addEventListener("message", (e) => {
  if (e.origin !== "https://trusted.com") return;
  console.log(e.data);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is a Service Worker?
// A: A script that runs in a separate background thread, intercepts network requests, and can serve cached responses. Powers offline functionality, push notifications, and background sync.
// E: Lifecycle: install → activate → fetch. Cache strategy choices (cache-first, network-first, stale-while-revalidate) define UX trade-offs.
// code:
// register
navigator.serviceWorker.register("/sw.js");

// sw.js
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open("v1").then(c => c.addAll(["/", "/main.css"])));
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});

// stale-while-revalidate
self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        caches.open("v1").then(c => c.put(e.request, res.clone()));
        return res;
      });
      return cached || network;
    })
  );
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the Web Worker API?
// A: Web Workers run JS in a separate thread, with no DOM access. Communicate via `postMessage`. Used to offload CPU-intensive work (parsing, image processing, crypto) from the main thread.
// E: Each worker has its own globals and event loop. Transfer (not copy) `ArrayBuffer`s for performance via `transferable` argument.
// code:
// main.js
const worker = new Worker("./worker.js");
worker.postMessage({ data: bigArray });
worker.onmessage = (e) => console.log("result:", e.data);

// worker.js
self.onmessage = (e) => {
  const result = process(e.data);   // runs off main thread
  self.postMessage(result);
};

// Transfer to avoid copy
const buf = new ArrayBuffer(1e7);
worker.postMessage({ buf }, [buf]);   // buf no longer usable in main

// SharedArrayBuffer + Atomics for true shared memory (advanced)
