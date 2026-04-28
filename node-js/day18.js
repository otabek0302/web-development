// Interview Questions - Answers
// Day 18 (Medium) - Child Processes & Clustering

// Q: 1. What is the `child_process` module?
// A: Built-in module for spawning OS processes. Four APIs: `spawn` (streaming), `exec` (buffered output, with shell), `execFile` (no shell), `fork` (Node child with IPC).
// E: Use `spawn` for long-running or large-output processes; `exec` only for trivial commands; `fork` for Node-to-Node parallelism with message passing.
// code:
const { spawn, exec, execFile, fork } = require("child_process");

// spawn — streams stdout/stderr
const ls = spawn("ls", ["-la"]);
ls.stdout.on("data", c => console.log(c.toString()));
ls.on("close", code => console.log("exit", code));

// exec — buffered (small output only)
exec("uptime", (err, stdout, stderr) => console.log(stdout));

// execFile — no shell (safer)
execFile("/usr/bin/git", ["status"], (err, stdout) => {});

// fork — runs another Node script, with message channel
const child = fork("./worker.js");
child.send({ task: "compute" });
child.on("message", msg => console.log(msg));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between `spawn`, `exec`, `execFile`, `fork`?
// A: `spawn`: low-level, streaming I/O, no shell by default. `exec`: spawns a shell, buffers entire output (memory risk for big output). `execFile`: like `exec` but no shell (safer, faster). `fork`: like `spawn` but specifically for Node scripts, with a built-in IPC channel.
// E: `exec` runs a shell — vulnerable to injection if you concatenate user input. Prefer `execFile`/`spawn` with array args.
// code:
// VULNERABLE — shell injection
exec(`git log ${userBranch}`);   // user passes "; rm -rf /"

// SAFE — no shell, args as array
execFile("git", ["log", userBranch]);
spawn("git", ["log", userBranch]);

// fork — for Node-to-Node comms
const w = fork("./worker.js");
w.send({ work: 1 });
w.on("message", r => console.log(r));

// Promise-based (Node 12+)
const { promisify } = require("util");
const execP = promisify(exec);
const { stdout } = await execP("git status");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you communicate with a forked Node process?
// A: `child.send(msg)` and `process.send(msg)` use the IPC channel. Listen with `.on("message", handler)`. JSON-serializable messages only.
// E: Useful for splitting CPU work across processes (each has its own event loop and V8 instance). For lighter-weight work, prefer worker threads.
// code:
// parent.js
const { fork } = require("child_process");

const child = fork("./child.js");
child.send({ task: "compute", n: 1e7 });
child.on("message", (result) => {
  console.log("got:", result);
  child.disconnect();
});

// child.js
process.on("message", (msg) => {
  if (msg.task === "compute") {
    let sum = 0;
    for (let i = 0; i < msg.n; i++) sum += i;
    process.send({ result: sum });
  }
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the Node.js `cluster` module?
// A: Spawns multiple worker processes (typically one per CPU) sharing the same server port. The master coordinates; workers handle requests. Increases throughput on multi-core machines.
// E: Each worker has its own memory and event loop. State must be shared via DB/cache. Modern alternative: PM2, k8s replicas, or `node:cluster` with care.
// code:
const cluster = require("cluster");
const os = require("os");

if (cluster.isPrimary) {
  const cpus = os.cpus().length;
  for (let i = 0; i < cpus; i++) cluster.fork();

  cluster.on("exit", (worker) => {
    console.log(`worker ${worker.process.pid} died, restarting`);
    cluster.fork();
  });
} else {
  require("./server");   // each worker runs the server
}

// PM2 alternative (production-friendly)
// $ pm2 start app.js -i max          // cluster mode, max workers

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. When should you use clustering?
// A: When your app is CPU-bound on a single core but you have multiple cores idle. Each worker uses one CPU. For I/O-bound apps, a single Node process can handle thousands of concurrent connections — clustering may not help much.
// E: Test with realistic load. If single-process throughput is fine, skip cluster. Modern containers (k8s) often replicate at the pod level, making cluster redundant.
// code:
// Profile first
const start = process.cpuUsage();
heavyEndpoint();
const used = process.cpuUsage(start);
console.log("user us:", used.user);

// If CPU is the bottleneck, cluster helps
// If DB/network is the bottleneck, cluster won't help — fix the slow dep

// k8s replicas often replace cluster
// kind: Deployment
// spec: replicas: 4

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are Worker Threads (vs cluster vs child_process)?
// A: Worker Threads (`worker_threads`) run JS in additional THREADS (not processes) within the same Node process. They share memory via SharedArrayBuffer and communicate via `postMessage`. Lower overhead than cluster/fork.
// E: Best for CPU-bound work (image processing, crypto). Forks/clusters give isolation but cost more memory and have slower IPC.
// code:
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");

if (isMainThread) {
  const worker = new Worker(__filename, { workerData: { n: 1e7 } });
  worker.on("message", r => console.log("result:", r));
} else {
  let sum = 0;
  for (let i = 0; i < workerData.n; i++) sum += i;
  parentPort.postMessage(sum);
}

// Pool pattern (real apps)
const { Worker } = require("worker_threads");
class Pool {
  constructor(file, size) { /* ... */ }
  run(data) { /* dispatch to next worker */ }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle errors in child processes?
// A: Listen to `error` (failed to spawn), `exit` (process exited with code), and stderr stream. Don't assume success — always check exit codes and timeouts.
// E: Set `timeout` on `exec`/`spawn` to prevent hangs. Kill stuck children after a deadline.
// code:
const { spawn } = require("child_process");

const cmd = spawn("some-cmd", [], { timeout: 30_000 });

let stderr = "";
cmd.stderr.on("data", c => stderr += c);

cmd.on("error", err => {
  console.error("spawn failed:", err);
});

cmd.on("exit", (code, signal) => {
  if (code !== 0) console.error(`exit ${code}, signal ${signal}, stderr: ${stderr}`);
});

// Kill after a deadline (manual)
const t = setTimeout(() => cmd.kill("SIGKILL"), 30_000);
cmd.on("exit", () => clearTimeout(t));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you safely pass data to child processes?
// A: Pass arguments as an array (not concatenated string). For large data, write to stdin or use IPC `.send()`. Never run `exec` with user input in the command string.
// E: Same principle as SQL injection: separate code from data. Use `execFile` with array args, or `spawn` with no shell.
// code:
// VULNERABLE
exec(`echo ${userText}`);              // shell injection

// SAFE
execFile("echo", [userText]);
spawn("cat", [], { stdio: ["pipe", "inherit", "inherit"] });

// Stdin
const cmd = spawn("grep", ["pattern"]);
cmd.stdin.write(largeBuffer);
cmd.stdin.end();

// IPC with fork
const child = fork("./child.js");
child.send({ data: bigObject });    // JSON-serialized

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you clean up child processes on exit?
// A: Listen to parent's exit/SIGTERM and kill children. Use `subprocess.kill(signal)`. Set `detached: false` (default) so children share parent's process group.
// E: Orphaned processes leak system resources. In containers, processes get cleaned up — but for long-running parents, manage children explicitly.
// code:
const children = new Set();

function spawnTracked(cmd, args) {
  const child = spawn(cmd, args);
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}

async function shutdown() {
  for (const c of children) c.kill("SIGTERM");

  // wait + force after timeout
  const t = setTimeout(() => {
    for (const c of children) c.kill("SIGKILL");
  }, 5000);

  await Promise.all([...children].map(c => new Promise(r => c.on("exit", r))));
  clearTimeout(t);
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When would you use `child_process` over `worker_threads`?
// A: `child_process` for: running non-Node binaries, isolating crashes (worker_threads bring down the parent), heavy memory use (separate heap), shelling out to CLIs. `worker_threads` for: CPU-bound JS, smaller overhead, shared memory.
// E: Modern Node apps: prefer worker_threads for JS work, child_process for OS-level tasks.
// code:
// Use child_process — running external tools
const { spawn } = require("child_process");
spawn("ffmpeg", ["-i", "in.mp4", "out.mp4"]);
spawn("imagemagick", ["convert", "in.png", "out.jpg"]);

// Use worker_threads — JS-only CPU work
const { Worker } = require("worker_threads");
new Worker("./hash-worker.js", { workerData: bigBuffer });

// Use cluster — multi-core HTTP server (legacy; prefer k8s replicas)

// Use fork — distributing JS work + isolating crashes
fork("./risky-script.js");
