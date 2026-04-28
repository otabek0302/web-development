// Interview Questions - Answers
// Day 21 (Hard) - Worker Threads

// Q: 1. What are Worker Threads?
// A: A Node API (`worker_threads`) for running JavaScript in additional threads within the same process. Each worker has its own V8 instance, event loop, and memory. Communicate via `postMessage`.
// E: Use for CPU-bound tasks (image processing, crypto, parsing). Workers don't help with I/O-bound work — that's already non-blocking on the main thread.
// code:
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");

if (isMainThread) {
  const worker = new Worker(__filename, {
    workerData: { numbers: [1, 2, 3, 4, 5] },
  });
  worker.on("message", (sum) => console.log("sum:", sum));
  worker.on("error", (err) => console.error(err));
  worker.on("exit", (code) => console.log("exit", code));
} else {
  const sum = workerData.numbers.reduce((a, b) => a + b, 0);
  parentPort.postMessage(sum);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. When should you use Worker Threads vs child_process?
// A: Worker Threads: JS-only CPU work, smaller overhead, can share memory via `SharedArrayBuffer`. child_process: separate processes, better isolation (crash doesn't kill parent), running non-Node binaries.
// E: For pure JS CPU work, prefer worker_threads. For external CLIs or "if it crashes don't take me down", use child_process.
// code:
// Worker thread — CPU-bound JS
new Worker("./hash-worker.js", { workerData: bigBuffer });

// Child process — external tool
spawn("ffmpeg", ["-i", "in.mp4", "out.mp4"]);

// Child process — risky JS in isolation
fork("./untrusted-script.js");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you communicate between main thread and workers?
// A: `worker.postMessage(data)` from main; `parentPort.postMessage(data)` from worker. Listen with `.on("message", handler)`. Data is structured-cloned (not stringified) — handles ArrayBuffers, Maps, Sets, etc.
// E: For frequent or large messages, transfer ArrayBuffers (zero-copy) or use SharedArrayBuffer for true shared memory.
// code:
// Main
const worker = new Worker("./worker.js");
worker.postMessage({ task: "hash", data: bigBuffer });
worker.on("message", (result) => console.log(result));

// Worker
const { parentPort } = require("worker_threads");
parentPort.on("message", ({ task, data }) => {
  if (task === "hash") {
    const hash = computeHash(data);
    parentPort.postMessage({ hash });
  }
});

// Transfer (no copy)
worker.postMessage({ buffer }, [buffer.buffer]);   // arrayBuffer transferred
// `buffer` is detached in main thread now

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `SharedArrayBuffer` and `Atomics`?
// A: `SharedArrayBuffer` is memory accessible from multiple workers simultaneously. `Atomics` provides synchronization primitives (load, store, compareExchange, wait, notify) to safely coordinate access.
// E: True shared memory — no copy. Powerful but error-prone (race conditions). Required headers (COOP/COEP) in browser; Node-only is straightforward.
// code:
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");

if (isMainThread) {
  const sab = new SharedArrayBuffer(4);
  const arr = new Int32Array(sab);

  const worker = new Worker(__filename, { workerData: sab });
  setTimeout(() => {
    Atomics.store(arr, 0, 42);
    Atomics.notify(arr, 0);
  }, 1000);
} else {
  const arr = new Int32Array(workerData);
  Atomics.wait(arr, 0, 0);    // block until value changes from 0
  console.log("got:", Atomics.load(arr, 0));
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you implement a worker pool?
// A: Manage a fixed number of workers, queue tasks, dispatch to free workers. Recycle workers on completion. Saves the cost of creating workers per task.
// E: Worker creation has overhead (V8 init). For frequent short tasks, pooling is essential. For long-running tasks, creating per task may be fine.
// code:
const { Worker } = require("worker_threads");
const os = require("os");

class Pool {
  constructor(file, size = os.cpus().length) {
    this.workers = [];
    this.queue = [];
    for (let i = 0; i < size; i++) this._spawn(file);
  }
  _spawn(file) {
    const w = new Worker(file);
    w.busy = false;
    w.on("message", (result) => {
      w.resolve(result);
      w.busy = false;
      const next = this.queue.shift();
      if (next) this._dispatch(w, next);
    });
    this.workers.push(w);
  }
  run(data) {
    return new Promise((resolve) => {
      const free = this.workers.find((w) => !w.busy);
      if (free) this._dispatch(free, { data, resolve });
      else this.queue.push({ data, resolve });
    });
  }
  _dispatch(w, task) {
    w.busy = true; w.resolve = task.resolve;
    w.postMessage(task.data);
  }
}

const pool = new Pool("./worker.js", 4);
const result = await pool.run({ work: 1 });

// Library: piscina (production-ready)
// const Piscina = require("piscina");
// const pool = new Piscina({ filename: "./worker.js" });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are the limitations of Worker Threads?
// A: (1) Each worker has its own memory — copies are expensive. (2) Can't share most non-typed-array objects without cloning. (3) Not for I/O-bound work. (4) Startup overhead (~30-50ms). (5) Some Node modules (like fs) are scoped per worker.
// E: Don't workerify everything. Profile first. For trivial work, the messaging overhead exceeds the gains.
// code:
// Bad — work too small
worker.postMessage(1);   // overhead > benefit

// Good — heavy CPU work
worker.postMessage({ image: bigBuffer, filter: "blur" });

// Per-worker state — each has its own
// connections, caches, modules instantiate separately
// const cache = new Map();   // not shared!

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle errors in workers?
// A: Listen for `error` (uncaught exception in worker) and `messageerror` (deserialization fail). Workers may also exit unexpectedly — listen for `exit`.
// E: Treat workers like child processes — log the error, replace the worker if you have a pool, surface failures to callers.
// code:
const worker = new Worker("./worker.js");

worker.on("error", (err) => {
  console.error("worker error:", err);
  // worker is dead at this point — replace if pooled
});

worker.on("messageerror", (err) => {
  console.error("message deser error:", err);
});

worker.on("exit", (code) => {
  if (code !== 0) console.error("worker exited:", code);
});

// In a pool — replace dead worker
worker.on("exit", () => {
  this.workers.splice(this.workers.indexOf(worker), 1);
  this._spawn(file);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you cleanly terminate a worker?
// A: `worker.terminate()` returns a Promise that resolves with the exit code. This forcibly kills the worker — pending messages are dropped.
// E: For graceful shutdown, send a "shutdown" message and have the worker close connections, then exit. Use terminate as fallback after timeout.
// code:
// Force terminate
const code = await worker.terminate();
console.log("terminated with", code);

// Graceful with timeout
async function shutdown(worker) {
  worker.postMessage({ cmd: "shutdown" });
  const t = setTimeout(() => worker.terminate(), 5000);
  await new Promise(r => worker.once("exit", r));
  clearTimeout(t);
}

// Worker side
parentPort.on("message", async (msg) => {
  if (msg.cmd === "shutdown") {
    await db.close();   // graceful
    process.exit(0);
  }
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do `MessageChannel` and `MessagePort` work?
// A: `new MessageChannel()` creates two ports (`port1`, `port2`). Each can `postMessage` to the other. Useful for direct worker-to-worker comms or carving out subchannels within a worker.
// E: Standard cross-runtime API (browsers too). Transfer one port to a worker, keep the other in main — direct line.
// code:
const { Worker, MessageChannel } = require("worker_threads");

const { port1, port2 } = new MessageChannel();
const worker = new Worker("./worker.js", { transferList: [port2] });
worker.postMessage({ port: port2 }, [port2]);

port1.on("message", (msg) => console.log("from worker:", msg));
port1.postMessage("ready");

// In worker
const { parentPort } = require("worker_threads");
parentPort.on("message", ({ port }) => {
  port.postMessage("hi via channel");
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the cost of creating a worker?
// A: ~20-50ms for V8 isolation + module loading. Memory: each worker carries its own V8 heap (~10-20MB minimum). For frequent tasks, reuse workers via a pool.
// E: Profile your bottleneck. If single-thread Node handles your throughput, workers add complexity for no gain. Workers shine when CPU work dominates.
// code:
console.time("spawn");
const w = new Worker(__filename);
console.timeEnd("spawn");          // ~30ms

// Reuse via pool
const pool = new Piscina({ filename: "./worker.js", maxThreads: 4 });
for (let i = 0; i < 1000; i++) pool.run(data);   // amortized cost low

// Microbenchmarks
// CPU-heavy work + worker:        much faster (uses all cores)
// I/O-heavy work + worker:        same or slower (overhead)
// Tiny work + worker:             slower (msg overhead)
