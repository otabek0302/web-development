// Interview Questions - Answers
// Day 22 (Hard) - Performance & Profiling

// Q: 1. How do you profile a Node.js application?
// A: Built-in: `node --inspect` + Chrome DevTools, `node --prof` (V8 sampler). Libraries: `clinic.js` suite (doctor, flame, bubbleprof), `0x` (flamegraphs). APMs: Datadog, New Relic, Sentry.
// E: Profile in production-like conditions. Synthetic benchmarks can mislead — measure under real traffic.
// code:
// Inspect with Chrome DevTools
$ node --inspect=0.0.0.0:9229 app.js
// Open chrome://inspect

// V8 sampling profiler
$ node --prof app.js
$ node --prof-process isolate-*.log > profile.txt

// Clinic.js
$ npx clinic doctor -- node app.js
$ npx clinic flame  -- node app.js   // flamegraph

// 0x flamegraph
$ npx 0x app.js

// CPU profile programmatically
const inspector = require("inspector");
const session = new inspector.Session();
session.connect();
session.post("Profiler.enable");
session.post("Profiler.start");
// ...workload...
session.post("Profiler.stop", (err, { profile }) => {
  fs.writeFileSync("./profile.cpuprofile", JSON.stringify(profile));
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you measure memory usage and find leaks?
// A: `process.memoryUsage()` for live stats. Heap snapshots via `--inspect` + DevTools or `v8.writeHeapSnapshot()`. Compare snapshots over time to find growing object types.
// E: Look for unbounded caches, forgotten event listeners, accumulating closures. Use `--max-old-space-size` to set heap cap and reproduce OOM.
// code:
// Live stats
const m = process.memoryUsage();
console.log({
  rss: m.rss / 1e6,            // total memory of process
  heapTotal: m.heapTotal / 1e6,
  heapUsed: m.heapUsed / 1e6,
  external: m.external / 1e6,
});

// Heap snapshot
const v8 = require("v8");
v8.writeHeapSnapshot("./snapshot-1.heapsnapshot");
// Workload...
v8.writeHeapSnapshot("./snapshot-2.heapsnapshot");
// Open both in Chrome DevTools → Memory → Comparison

// Force GC for stable measurements
$ node --expose-gc app.js
global.gc();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is event loop lag and how do you measure it?
// A: The delay between a timer firing and being executed. Reflects how busy the event loop is. High lag = blocked event loop = degraded latency for all requests.
// E: Measure with `perf_hooks.monitorEventLoopDelay()`. Alert when p99 > 100ms. Common causes: sync code (heavy JSON parse, regex, crypto), blocking I/O.
// code:
const { monitorEventLoopDelay } = require("perf_hooks");

const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();

setInterval(() => {
  console.log("loop delay (ms):", {
    min: h.min / 1e6,
    mean: h.mean / 1e6,
    p99: h.percentile(99) / 1e6,
    max: h.max / 1e6,
  });
  h.reset();
}, 1000);

// Simple lag measurement
let last = Date.now();
setInterval(() => {
  const now = Date.now();
  const lag = now - last - 100;     // expected 100, actual difference
  if (lag > 50) console.warn("lag:", lag);
  last = now;
}, 100);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the difference between RSS, heapTotal, and heapUsed?
// A: RSS: total memory (V8 heap + native + buffers + code). heapTotal: V8-allocated heap size. heapUsed: actually used by JS objects in the heap.
// E: heapUsed grows = more JS objects alive. heapTotal grows = V8 expanded its working area. RSS-heapTotal = native code, buffers, modules.
// code:
process.memoryUsage();
// {
//   rss: 50331648,           // 48 MB total process memory
//   heapTotal: 18415616,     // 17 MB V8 heap
//   heapUsed: 12345678,      // 12 MB live JS objects
//   external: 1097192,        // C++ buffers (Buffers, ArrayBuffers)
//   arrayBuffers: 16384,
// }

// Memory cap
$ node --max-old-space-size=2048 app.js   // 2GB heap

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you optimize JSON parsing/stringifying?
// A: Built-in `JSON.parse`/`stringify` are fast but synchronous. For huge payloads, use streaming parsers (`stream-json`, `JSONStream`). For repeated structures, use `fast-json-stringify` (schema-driven, 2-5x faster).
// E: For high-throughput APIs, schema-based serialization is a big win. Avoid stringifying the same object repeatedly — cache or stream.
// code:
// Native
JSON.parse(largeText);            // sync, blocks
JSON.stringify(largeObj);          // sync, blocks

// Schema-based (Fastify uses this)
const fastJson = require("fast-json-stringify");
const stringify = fastJson({
  type: "object",
  properties: {
    id: { type: "number" },
    name: { type: "string" },
  },
});
stringify({ id: 1, name: "Alice" });   // 2-5x faster

// Streaming parse (for huge files)
const { parser } = require("stream-json");
fs.createReadStream("./big.json").pipe(parser()).on("data", chunk => {});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the cost of `try/catch` in V8?
// A: Modern V8 deoptimizes functions containing `try/catch` less aggressively than it used to (post-Node 8). Cost is minimal in normal code paths. Errors are slow when thrown frequently.
// E: Don't avoid try/catch for "performance" reasons in modern Node. Avoid throwing exceptions for control flow.
// code:
// Fine — try/catch in modern V8
function safe(x) {
  try { return parse(x); }
  catch { return null; }
}

// Bad — exceptions for control flow
function find(arr, target) {
  try {
    arr.forEach((x, i) => { if (x === target) throw i; });
  } catch (i) { return i; }
  return -1;
}

// Better
function find(arr, target) {
  return arr.indexOf(target);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you optimize string concatenation?
// A: V8 optimizes string concatenation well — `+` and template literals are fast. For thousands of pieces, build into an array and `.join("")`. Avoid building strings byte-by-byte.
// E: Most "string optimization" advice is outdated. Profile first. Use Buffer.concat for binary, not strings.
// code:
// Fine
let s = "";
for (let i = 0; i < 100; i++) s += `item ${i},`;

// Faster for very large counts
const parts = [];
for (let i = 0; i < 100000; i++) parts.push(`item ${i}`);
const s = parts.join(",");

// Binary
const chunks = [];
for (const r of stream) chunks.push(r);
const result = Buffer.concat(chunks);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How does V8 optimize functions (hidden classes, inline caches)?
// A: V8 assigns a "shape" (hidden class) to each object based on its properties. Functions accessing objects of the same shape get inline-cached and JITted. Adding/removing properties or sparse data invalidates this.
// E: Initialize all properties in constructors. Avoid `delete`. Don't assign properties of varying types. Stable shapes = optimized hot paths.
// code:
// Stable shape — JIT-friendly
function User(name, age) {
  this.name = name;
  this.age = age;
}

// Bad — different shapes
const u1 = new User("A", 30);
const u2 = new User("B");
u2.role = "admin";        // u2 has different shape than u1

// Bad — type changes
const x = { value: 1 };
x.value = "string";       // shape mutated

// Bad — delete
delete x.value;           // shape change, slow path

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you optimize hot paths in HTTP handlers?
// A: (1) Avoid sync I/O. (2) Cache hot reads (Redis, in-memory). (3) Stream large responses. (4) Use Fastify or similar frameworks (faster than Express). (5) Compress JSON. (6) Move CPU work off main thread.
// E: First measure. The biggest wins are usually outside Node — DB queries, missing indexes, network latency to dependencies.
// code:
// Bad — sync IO blocks
app.get("/data", (req, res) => {
  const data = fs.readFileSync("./big.json");   // BLOCKS
  res.send(data);
});

// Better — stream
app.get("/data", (req, res) => {
  fs.createReadStream("./big.json").pipe(res);
});

// Better — cache
const cache = new Map();
app.get("/data", async (req, res) => {
  if (cache.has(req.url)) return res.json(cache.get(req.url));
  const data = await db.find(req.query.id);
  cache.set(req.url, data);
  res.json(data);
});

// Compress
app.use(require("compression")());

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you benchmark Node.js code?
// A: Use `mitata`, `tinybench`, or `benchmark.js` for microbenchmarks. For HTTP, use `autocannon`, `k6`, `wrk`. Always warm up before measuring; run multiple iterations.
// E: Microbenchmarks lie if not isolated. Measure full-system performance under realistic load. Profile in production with APMs.
// code:
// mitata — micro
import { run, bench, baseline } from "mitata";

baseline("native split", () => "a,b,c".split(","));
bench("regex split", () => "a,b,c".split(/,/));
await run();

// HTTP load test
$ npx autocannon -c 100 -d 30 http://localhost:3000

// k6 (more flexible)
// script.js
import http from "k6/http";
export const options = { vus: 100, duration: "30s" };
export default () => http.get("http://localhost:3000/users");

$ k6 run script.js

// Production: APM tools (Datadog, New Relic) for real traffic
