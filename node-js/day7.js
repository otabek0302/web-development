// Interview Questions - Answers
// Day 7 (Easy) - Buffers & Streams Basics

// Q: 1. What is a Buffer in Node.js?
// A: A fixed-size chunk of memory holding raw bytes. Node uses Buffers for binary data — file contents, network packets, crypto. Acts like a Uint8Array with extra methods.
// E: Created via `Buffer.from()` (modern) — never use the deprecated `new Buffer()` constructor (security risk).
// code:
// Create
const a = Buffer.from("hello");                // from string (utf8)
const b = Buffer.from([0x48, 0x69]);            // from array
const c = Buffer.alloc(10);                     // 10 zero bytes
const d = Buffer.allocUnsafe(10);               // uninitialized — fast but contains old memory

// Inspect
a.length;               // 5
a.toString();            // "hello"
a.toString("hex");       // "68656c6c6f"
a.toString("base64");    // "aGVsbG8="
a[0];                    // 104

// Concat
const merged = Buffer.concat([a, b]);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What encodings does Buffer support?
// A: `utf8` (default), `utf16le`, `latin1`, `ascii`, `base64`, `hex`, `base64url`. Choose based on data type and protocol.
// E: Always specify encoding explicitly for clarity. Mismatched encodings cause data corruption (e.g., reading utf8 as latin1 garbles non-ASCII chars).
// code:
const buf = Buffer.from("héllo");
buf.toString("utf8");    // "héllo"
buf.toString("latin1");  // "hÃ©llo" — corrupted (multi-byte char misread)

// Convert encodings
const text = Buffer.from("base64-encoded==", "base64").toString("utf8");
const b64 = Buffer.from("hello").toString("base64");

// Hex inspection
Buffer.from("Hi").toString("hex");   // "4869"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is a stream in Node.js?
// A: A stream is an abstraction for sequential data transfer — one chunk at a time. Four types: Readable, Writable, Duplex (both), Transform (modify on the fly). Memory-efficient for large data.
// E: All Node I/O — file, HTTP, sockets, child process — uses streams. Pipe streams together to build data pipelines.
// code:
const fs = require("fs");

// Readable — file
const read = fs.createReadStream("./input.txt");

// Writable — file
const write = fs.createWriteStream("./output.txt");

// Pipe (one-liner copy)
read.pipe(write);

// Listen for events
read.on("data", chunk => console.log("got", chunk.length));
read.on("end", () => console.log("done"));
read.on("error", err => console.error(err));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. Why use streams instead of reading the whole file?
// A: Streams use a small amount of memory regardless of total size. Reading entire files allocates the full size in memory — fails for files larger than RAM and degrades for many concurrent users.
// E: Always stream large files (logs, video, uploads). Use `readFile`/`writeFile` only for small known-bounded files.
// code:
// BAD — loads entire file (could be GB)
const data = await fs.promises.readFile("./big.log");
res.end(data);

// GOOD — streams chunks
fs.createReadStream("./big.log").pipe(res);

// HTTP example
app.get("/download", (req, res) => {
  res.setHeader("Content-Type", "application/octet-stream");
  fs.createReadStream("./big.zip").pipe(res);   // backpressure handled
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `pipe()` and what is backpressure?
// A: `readable.pipe(writable)` connects a source to a destination. It automatically pauses the readable when the writable can't keep up — that's backpressure. Without it, fast producers would overwhelm slow consumers.
// E: Use `pipeline()` (from `stream`) instead of raw `pipe()` — it handles errors and cleanup correctly.
// code:
const fs = require("fs");
const { pipeline } = require("stream/promises");
const zlib = require("zlib");

// Recommended — proper error/cleanup handling
await pipeline(
  fs.createReadStream("./input.txt"),
  zlib.createGzip(),
  fs.createWriteStream("./output.txt.gz"),
);

// Old style — manual error handling required
fs.createReadStream("./input.txt")
  .on("error", cleanup)
  .pipe(zlib.createGzip())
  .on("error", cleanup)
  .pipe(fs.createWriteStream("./output.txt.gz"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you create a Readable stream?
// A: Extend `Readable` and implement `_read(size)`, or use `Readable.from(iterable)` for arrays/generators. Push chunks via `this.push()`; signal end with `this.push(null)`.
// E: `Readable.from()` is the easiest path — accepts arrays, async iterators, and generators.
// code:
const { Readable } = require("stream");

// From array / iterable
Readable.from([1, 2, 3]).on("data", n => console.log(n));

// From generator
async function* gen() {
  for (let i = 0; i < 1000; i++) yield Buffer.from(`line ${i}\n`);
}
Readable.from(gen()).pipe(process.stdout);

// Custom class
class MyReadable extends Readable {
  constructor(opts) { super(opts); this.i = 0; }
  _read() {
    if (this.i >= 5) return this.push(null);   // end
    this.push(`${this.i++}\n`);
  }
}
new MyReadable().pipe(process.stdout);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you create a Writable stream?
// A: Extend `Writable` and implement `_write(chunk, encoding, callback)`. Each chunk passed to `.write()` triggers `_write`. Call `callback(err?)` when done.
// E: Always call the callback — failing to do so deadlocks the stream. For batch writes, override `_writev` for efficiency.
// code:
const { Writable } = require("stream");

class Logger extends Writable {
  _write(chunk, encoding, cb) {
    console.log("got:", chunk.toString());
    cb();
  }
}

const logger = new Logger();
logger.write("hello\n");
logger.write("world\n");
logger.end();

// Pipe into it
fs.createReadStream("./input.txt").pipe(logger);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is a Transform stream?
// A: A Duplex stream that modifies data passing through. Implement `_transform(chunk, encoding, cb)` — call `cb(null, transformed)` to push the result. Examples: gzip, encryption, parsers.
// E: For 1:1 transformation. Use the `Transform` class. Many built-in modules expose them — `zlib.createGzip()`, `crypto.createCipher()`.
// code:
const { Transform } = require("stream");

const upper = new Transform({
  transform(chunk, encoding, cb) {
    cb(null, chunk.toString().toUpperCase());
  },
});

process.stdin.pipe(upper).pipe(process.stdout);

// Built-ins
const zlib = require("zlib");
fs.createReadStream("./in.txt")
  .pipe(zlib.createGzip())
  .pipe(fs.createWriteStream("./out.gz"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you consume streams with async iteration?
// A: All readable streams implement `Symbol.asyncIterator`. Use `for await...of` to consume chunks. Cleaner than event listeners for sequential processing.
// E: Errors thrown in the loop also abort the stream. Combine with abort signals for cancellation.
// code:
const fs = require("fs");

const stream = fs.createReadStream("./big.log", { encoding: "utf8" });

let lines = 0;
for await (const chunk of stream) {
  lines += chunk.split("\n").length - 1;
}
console.log("lines:", lines);

// Process line-by-line
const readline = require("readline");
const rl = readline.createInterface({ input: stream });

for await (const line of rl) {
  if (line.includes("ERROR")) console.log(line);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `stream.pipeline` vs `pipe()`?
// A: `pipeline(...streams, cb)` (or its Promise version) properly forwards errors and cleans up resources if any stream fails. `pipe()` does NOT — errors must be handled manually on each stream.
// E: Always prefer `pipeline()`. The plain `pipe()` is a known footgun for resource leaks.
// code:
const fs = require("fs");
const zlib = require("zlib");
const { pipeline } = require("stream/promises");

// Modern — Promise based
try {
  await pipeline(
    fs.createReadStream("./input.txt"),
    zlib.createGzip(),
    fs.createWriteStream("./out.gz"),
  );
} catch (err) {
  console.error("pipeline failed:", err);
}

// Old (avoid)
const r = fs.createReadStream("./input.txt");
const w = fs.createWriteStream("./out.txt");
r.pipe(w);   // if r errors, w may leak
