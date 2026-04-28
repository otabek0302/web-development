// Interview Questions - Answers
// Day 17 (Medium) - Streams Advanced

// Q: 1. What are the four types of streams in Node.js?
// A: Readable (data source — `fs.createReadStream`), Writable (data destination — `fs.createWriteStream`), Duplex (both — `net.Socket`), Transform (modifies data passing through — `zlib.createGzip`).
// E: All extend `EventEmitter`. Most APIs you use day-to-day are one of these — HTTP req/res, file streams, sockets.
// code:
const { Readable, Writable, Duplex, Transform } = require("stream");

// Readable
const r = Readable.from(["a", "b", "c"]);

// Writable
class Sink extends Writable {
  _write(chunk, enc, cb) { console.log(chunk.toString()); cb(); }
}

// Duplex — net socket
const net = require("net");
net.createServer(socket => socket.write("hi"));

// Transform — uppercase
const upper = new Transform({
  transform(c, e, cb) { cb(null, c.toString().toUpperCase()); },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is backpressure and how do streams handle it?
// A: Backpressure is when a writable consumer can't keep up with a readable producer. Streams pause/resume the source automatically when piped — `write()` returns false; emit `drain` when ready for more.
// E: With `pipe()` or `pipeline()`, this is automatic. With manual `.write()` + `.on("data")`, you must handle it yourself.
// code:
const fs = require("fs");
const r = fs.createReadStream("./big.in");
const w = fs.createWriteStream("./big.out");

// Manual backpressure handling
r.on("data", chunk => {
  const ok = w.write(chunk);
  if (!ok) {
    r.pause();                    // stop reading
    w.once("drain", () => r.resume());
  }
});
r.on("end", () => w.end());

// pipe() handles all of this for you
r.pipe(w);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you create a custom Transform stream?
// A: Extend `Transform` and implement `_transform(chunk, encoding, callback)`. Call `cb(null, transformed)` to push output, or `cb(err)` to error.
// E: Use `objectMode: true` to pass non-Buffer/string values. Implement `_flush(cb)` for cleanup at end of stream.
// code:
const { Transform } = require("stream");

// Newline-delimited JSON parser
class NDJSONParser extends Transform {
  constructor() { super({ readableObjectMode: true }); this.buf = ""; }
  _transform(chunk, enc, cb) {
    this.buf += chunk.toString();
    const lines = this.buf.split("\n");
    this.buf = lines.pop();    // last (possibly partial) line
    for (const line of lines) {
      if (!line) continue;
      try { this.push(JSON.parse(line)); }
      catch (e) { return cb(e); }
    }
    cb();
  }
  _flush(cb) {
    if (this.buf) try { this.push(JSON.parse(this.buf)); } catch (e) { return cb(e); }
    cb();
  }
}

// Usage
fs.createReadStream("./data.ndjson")
  .pipe(new NDJSONParser())
  .on("data", obj => console.log(obj));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `pipeline()` and why use it instead of `pipe()`?
// A: `pipeline(...streams, cb)` (callback) and `stream/promises.pipeline()` (Promise) chain streams with proper error propagation and resource cleanup. `pipe()` does NOT clean up downstream streams on errors.
// E: Always use `pipeline()` for multi-stage stream chains. Plain `pipe()` is acceptable only for trivial 2-stream cases where you handle errors manually.
// code:
const fs = require("fs");
const zlib = require("zlib");
const { pipeline } = require("stream/promises");

// Recommended
try {
  await pipeline(
    fs.createReadStream("./big.txt"),
    zlib.createGzip(),
    fs.createWriteStream("./big.txt.gz"),
  );
} catch (err) {
  console.error("pipeline failed:", err);
}

// Old (problematic) — error in zip won't clean up files
fs.createReadStream("./big.txt")
  .pipe(zlib.createGzip())
  .pipe(fs.createWriteStream("./big.txt.gz"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is Object Mode in streams?
// A: Normally streams operate on Buffers/strings. In `objectMode: true`, they emit JS objects of any type. Useful for parsers, transformers, and stages that pass structured data.
// E: One object per chunk. `highWaterMark` is in object count, not bytes. Common in parsers (CSV, JSON Lines, message brokers).
// code:
const { Transform } = require("stream");

const csvParser = new Transform({
  readableObjectMode: true,           // OUTPUT objects
  writableObjectMode: false,          // INPUT bytes
  transform(chunk, enc, cb) {
    chunk.toString().split("\n").forEach(line => {
      const [name, age] = line.split(",");
      this.push({ name, age: Number(age) });
    });
    cb();
  },
});

const consumer = new Writable({
  objectMode: true,
  write(obj, enc, cb) { console.log(obj); cb(); },
});

fs.createReadStream("./data.csv").pipe(csvParser).pipe(consumer);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you read a file line-by-line?
// A: Use the `readline` module wrapping a file stream — emits one line per event without loading the whole file. Async iteration (`for await...of`) is the modern API.
// E: Memory-bounded regardless of file size. Avoid `readFile` + `split("\n")` for large files (loads everything).
// code:
const fs = require("fs");
const readline = require("readline");

// Async iter (recommended)
async function processLines(path) {
  const rl = readline.createInterface({
    input: fs.createReadStream(path),
    crlfDelay: Infinity,    // handle \r\n
  });
  let count = 0;
  for await (const line of rl) {
    if (line.includes("ERROR")) console.log(line);
    count++;
  }
  return count;
}

// Event-style
const rl = readline.createInterface({ input: fs.createReadStream("./big.log") });
rl.on("line", line => process(line));
rl.on("close", () => console.log("done"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you fan-out a single readable stream to multiple writables?
// A: Pipe the readable to multiple writables — but each `pipe()` registers a separate "consumer". Or use `PassThrough` to tee. Library `tee-stream` automates this.
// E: Each consumer applies its own backpressure. Slow consumers can pause the source for everyone.
// code:
const fs = require("fs");
const { PassThrough, pipeline } = require("stream");

const source = fs.createReadStream("./big.txt");

// Tee — write to two destinations
const a = new PassThrough();
const b = new PassThrough();
source.pipe(a);
source.pipe(b);

a.pipe(fs.createWriteStream("./out1.txt"));
b.pipe(fs.createWriteStream("./out2.txt"));

// Or with pipeline
async function tee(input, ...outputs) {
  const passes = outputs.map(() => new PassThrough());
  for (let i = 0; i < passes.length; i++) {
    pipeline(passes[i], outputs[i], (err) => err && console.error(err));
  }
  for await (const chunk of input) {
    for (const p of passes) p.write(chunk);
  }
  passes.forEach(p => p.end());
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle errors in streams correctly?
// A: Listen to `"error"` on EVERY stream in a pipeline (or use `pipeline()` which handles it). Unhandled stream errors crash the process.
// E: Streams with `pipe()` don't auto-forward errors — you must add `.on("error", ...)` to each. `pipeline()` solves this.
// code:
const fs = require("fs");
const { pipeline } = require("stream/promises");

// Correct — pipeline handles all errors
try {
  await pipeline(
    fs.createReadStream("./missing.txt"),
    fs.createWriteStream("./out.txt"),
  );
} catch (err) {
  console.error(err.code);   // ENOENT
}

// Manual — each stream needs error handler
const r = fs.createReadStream("./missing.txt");
const w = fs.createWriteStream("./out.txt");
r.on("error", err => { console.error(err); w.destroy(); });
w.on("error", err => { console.error(err); r.destroy(); });
r.pipe(w);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do streams interact with HTTP in Node?
// A: `req` (IncomingMessage) is a Readable stream of the request body. `res` (ServerResponse) is a Writable stream of the response body. Pipe directly between them or files for efficient streaming.
// E: Streaming responses lets you send data as it's produced — no buffering. Common for downloads, video, server-sent events.
// code:
const http = require("http");
const fs = require("fs");
const zlib = require("zlib");
const { pipeline } = require("stream");

http.createServer((req, res) => {
  // Streaming download with gzip
  res.setHeader("Content-Encoding", "gzip");
  res.setHeader("Content-Type", "text/plain");
  pipeline(fs.createReadStream("./big.log"), zlib.createGzip(), res, err => {
    if (err) console.error(err);
  });
}).listen(3000);

// Streaming upload (read req body)
http.createServer(async (req, res) => {
  const out = fs.createWriteStream("./upload.bin");
  await new Promise((resolve, reject) => {
    pipeline(req, out, err => err ? reject(err) : resolve());
  });
  res.end("ok");
}).listen(3001);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are Web Streams (vs Node Streams)?
// A: Web Streams are the W3C standard (`ReadableStream`, `WritableStream`, `TransformStream`) used in browsers, fetch, and edge runtimes. Node now supports them natively (Node 16+).
// E: For new code, prefer Web Streams — they're portable across runtimes (Node, Deno, Bun, Cloudflare Workers, browsers). Node has interop helpers.
// code:
// Web Streams (cross-runtime)
const stream = new ReadableStream({
  start(controller) {
    controller.enqueue("hello ");
    controller.enqueue("world");
    controller.close();
  },
});

const reader = stream.getReader();
while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  console.log(value);
}

// Async iteration
for await (const chunk of stream) console.log(chunk);

// Interop with Node streams
const nodeReadable = require("stream").Readable.fromWeb(stream);
const webReadable = require("stream").Readable.toWeb(nodeReadable);

// fetch returns a web ReadableStream
const res = await fetch("/big");
for await (const chunk of res.body) {}
