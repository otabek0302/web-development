// Interview Questions - Answers
// Day 3 (Easy) - File System (fs module)

// Q: 1. What is the `fs` module?
// A: Node's built-in module for filesystem access — read/write files, list directories, stat files, watch for changes. Three APIs: callback (`fs.readFile`), sync (`fs.readFileSync`), Promise (`fs/promises`).
// E: Prefer the Promise API in modern code. Avoid sync calls in servers — they block the event loop.
// code:
// Promise API (recommended)
const fs = require("fs/promises");
const data = await fs.readFile("./README.md", "utf8");

// Callback API (legacy)
require("fs").readFile("./README.md", "utf8", (err, data) => {});

// Sync (CLI tools, startup config only)
const sync = require("fs").readFileSync("./README.md", "utf8");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you read a file in Node.js?
// A: Use `fs.readFile(path, encoding, cb)` (callback), `fs.promises.readFile` (Promise), or `fs.readFileSync` (sync). Without encoding, returns a Buffer.
// E: Specify `"utf8"` for text. For huge files, stream with `fs.createReadStream` to avoid loading everything into memory.
// code:
const fs = require("fs/promises");

const text = await fs.readFile("./hello.txt", "utf8");

// Without encoding → Buffer
const buf = await fs.readFile("./image.png");
console.log(buf.length);

// Streaming a large file
const { createReadStream } = require("fs");
const stream = createReadStream("./big.log", { encoding: "utf8" });
for await (const chunk of stream) {
  process(chunk);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you write to a file in Node.js?
// A: `fs.writeFile(path, data, cb)` overwrites the file (or creates it). `fs.appendFile` appends. `fs.createWriteStream` for streaming writes.
// E: Use `flag: "wx"` to fail if file exists (atomic create). For atomic writes (no partial files on crash), write to a temp file then rename.
// code:
const fs = require("fs/promises");

await fs.writeFile("./out.txt", "hello world");          // overwrite
await fs.appendFile("./log.txt", "line\n");               // append

// Fail if exists
await fs.writeFile("./once.txt", "data", { flag: "wx" });

// Atomic write
await fs.writeFile("./out.txt.tmp", data);
await fs.rename("./out.txt.tmp", "./out.txt");

// Stream
const { createWriteStream } = require("fs");
const out = createWriteStream("./big.log");
out.write("chunk 1\n");
out.end();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you list files in a directory?
// A: `fs.readdir(path)` returns an array of names. Pass `{ withFileTypes: true }` to get `Dirent` objects with type info (file/dir). For recursive listing use `{ recursive: true }` (Node 20+).
// E: For large directories, consider using a library like `fast-glob` for performance and pattern matching.
// code:
const fs = require("fs/promises");

const names = await fs.readdir("./src");

// With type info
const items = await fs.readdir("./src", { withFileTypes: true });
const dirs = items.filter(d => d.isDirectory()).map(d => d.name);
const files = items.filter(d => d.isFile()).map(d => d.name);

// Recursive (Node 20+)
const all = await fs.readdir("./src", { recursive: true });

// Glob
const glob = require("fast-glob");
const tsFiles = await glob("src/**/*.ts");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you check if a file exists?
// A: Use `fs.access()` (Promise) or `fs.existsSync()`. Avoid `fs.exists` (deprecated, race-prone). Often better to just attempt the operation and handle ENOENT.
// E: "Check then act" patterns can race. The recommended pattern is: try to open/read and catch the error.
// code:
const fs = require("fs/promises");

// Method 1 — try/catch
try {
  await fs.access("./file.txt");
  // exists
} catch {
  // doesn't exist
}

// Method 2 — just do it
try {
  const data = await fs.readFile("./file.txt", "utf8");
} catch (err) {
  if (err.code === "ENOENT") return null;
  throw err;
}

// Sync (CLI / startup)
const { existsSync } = require("fs");
if (existsSync("./config.json")) { /* ... */ }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you create a directory?
// A: `fs.mkdir(path, { recursive: true })` creates a directory and any missing parents — like `mkdir -p`. Without `recursive`, fails if parent missing.
// E: Use `recursive: true` for safety. Returns the first created path (or `undefined`).
// code:
const fs = require("fs/promises");

await fs.mkdir("./logs");                              // fails if exists or parent missing
await fs.mkdir("./a/b/c", { recursive: true });        // creates a, a/b, a/b/c

// Remove dir
await fs.rmdir("./empty");                             // empty only
await fs.rm("./mydir", { recursive: true, force: true }); // recursive delete (like rm -rf)

// Temp dir
const tmp = await fs.mkdtemp("/tmp/myapp-");
console.log(tmp);    // /tmp/myapp-Xy3Q

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What does `fs.stat()` return?
// A: An object with file metadata: size, modified time, created time, mode, and methods like `isFile()`, `isDirectory()`, `isSymbolicLink()`.
// E: Use `lstat` to get info on the link itself, not the target. `stat` follows symlinks.
// code:
const fs = require("fs/promises");

const stats = await fs.stat("./README.md");
stats.size;             // bytes
stats.mtime;            // last modified
stats.birthtime;        // created
stats.isFile();         // true
stats.isDirectory();    // false

// Symlinks
const link = await fs.lstat("./shortcut");
link.isSymbolicLink();  // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you copy and move files?
// A: `fs.copyFile(src, dest)` copies. `fs.rename(old, new)` moves/renames (within same filesystem). `fs.cp(src, dest, { recursive: true })` (Node 16+) for directories.
// E: `rename` across filesystems may fail. For cross-fs moves, copy then unlink. For directory copies, prefer `cp` with `recursive`.
// code:
const fs = require("fs/promises");

await fs.copyFile("./src.txt", "./backup.txt");

// Fail if dest exists
const { constants } = require("fs");
await fs.copyFile("./a", "./b", constants.COPYFILE_EXCL);

// Move/rename
await fs.rename("./old.txt", "./new.txt");

// Copy directory recursively
await fs.cp("./src", "./dist", { recursive: true });

// Cross-fs move
await fs.copyFile(src, dst);
await fs.unlink(src);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is `fs.watch()` used for?
// A: Watches a file or directory for changes, firing callbacks on add/modify/delete events. Useful for dev tools, hot reload, file processors.
// E: Behavior is OS-specific. Sometimes events fire twice or miss changes. For reliability, use `chokidar` (npm) which normalizes platforms.
// code:
const fs = require("fs");

const watcher = fs.watch("./src", { recursive: true }, (event, filename) => {
  console.log(event, filename);    // "change" / "rename"
});

// stop
watcher.close();

// Recommended — chokidar
const chokidar = require("chokidar");
chokidar.watch("./src", { ignored: /node_modules/ })
  .on("change", path => console.log("changed:", path))
  .on("add", path => console.log("added:", path));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the difference between sync and async fs methods?
// A: Sync methods (suffix `Sync`) BLOCK the event loop until complete — no other code runs. Async methods return immediately and invoke a callback / resolve a Promise when done.
// E: Use sync only for one-time CLI startup. In servers, sync calls freeze ALL requests during the operation.
// code:
const fs = require("fs");
const fsp = require("fs/promises");

// Sync — blocks
const data = fs.readFileSync("./big.json", "utf8");

// Callback async
fs.readFile("./big.json", "utf8", (err, data) => {});

// Promise async (recommended)
const data2 = await fsp.readFile("./big.json", "utf8");

// In a server, sync IO blocks ALL incoming requests
app.get("/", (req, res) => {
  const data = fs.readFileSync("./big.json", "utf8");  // ← BAD — blocks
  res.send(data);
});
