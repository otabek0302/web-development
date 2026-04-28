// Interview Questions - Answers
// Day 8 (Easy) - Path & OS Modules

// Q: 1. What is the `path` module?
// A: Built-in module for working with file paths in a cross-platform way. Handles join, resolve, parse, format, and normalization.
// E: Always use `path.join`/`path.resolve` instead of string concatenation — Windows uses `\\`, Unix uses `/`. The path module abstracts this.
// code:
const path = require("path");

path.join("a", "b", "c");                // "a/b/c"
path.join("a", "..", "b");                // "b"
path.resolve("./src");                    // absolute, cwd-relative
path.resolve("/usr", "local", "bin");    // "/usr/local/bin"

path.basename("/foo/bar/baz.js");        // "baz.js"
path.basename("/foo/bar/baz.js", ".js"); // "baz"
path.dirname("/foo/bar/baz.js");         // "/foo/bar"
path.extname("file.test.js");            // ".js"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between `path.join` and `path.resolve`?
// A: `join` simply concatenates segments with the platform separator (and normalizes). `resolve` produces an ABSOLUTE path, walking from the current directory or given anchor.
// E: Use `join` for relative paths (URLs, glob patterns). Use `resolve` when you need an absolute filesystem path.
// code:
process.cwd();    // "/Users/me/project"

path.join("a", "b");                  // "a/b"
path.resolve("a", "b");               // "/Users/me/project/a/b"

path.join("/foo", "..", "bar");        // "/bar"
path.resolve("/foo", "..", "bar");     // "/bar"

path.join("foo", "/bar");              // "foo/bar"  (treats "/" as inner separator)
path.resolve("foo", "/bar");           // "/bar"     (abs path resets)

// Build absolute path to a file
const file = path.resolve(__dirname, "./data/users.json");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you parse and format a path?
// A: `path.parse(p)` splits a path into `{ root, dir, base, name, ext }`. `path.format(obj)` does the inverse.
// E: Useful for renaming or building related paths. Saves string juggling.
// code:
const parsed = path.parse("/foo/bar/baz.js");
// {
//   root: '/',
//   dir: '/foo/bar',
//   base: 'baz.js',
//   name: 'baz',
//   ext: '.js'
// }

// Build a sibling
const sibling = path.format({ ...parsed, base: "other.js" });
// "/foo/bar/other.js"

// Change extension
const formatted = path.format({ ...parsed, base: undefined, ext: ".ts" });
// "/foo/bar/baz.ts"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are absolute vs relative paths?
// A: Absolute paths start from the root (`/` on Unix, `C:\` on Windows). Relative paths are resolved against the current working directory or another anchor. `path.isAbsolute(p)` checks.
// E: Avoid relying on `process.cwd()` for module-relative paths — use `__dirname` (CJS) or `import.meta.url` (ESM) instead.
// code:
path.isAbsolute("/foo");           // true
path.isAbsolute("./foo");          // false

// CJS — file's directory
const config = path.join(__dirname, "config.json");

// ESM — file's directory
import { fileURLToPath } from "url";
import { dirname, join } from "path";
const __dirname = dirname(fileURLToPath(import.meta.url));
const config = join(__dirname, "config.json");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `path.normalize` used for?
// A: Normalizes a path — resolves `.` and `..`, collapses multiple separators. Useful for cleaning up user-supplied or computed paths.
// E: Doesn't access the filesystem. To resolve symlinks, use `fs.realpath`.
// code:
path.normalize("/foo//bar/../baz");      // "/foo/baz"
path.normalize("foo/bar/./baz/");        // "foo/bar/baz/"
path.normalize("//user/./../home");      // "/home"

// Path traversal guard (basic)
function safeJoin(root, userPath) {
  const resolved = path.resolve(root, userPath);
  if (!resolved.startsWith(path.resolve(root))) {
    throw new Error("path traversal");
  }
  return resolved;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the `os` module?
// A: Node's built-in module exposing operating-system info: hostname, platform, CPU, memory, network interfaces, user, etc.
// E: Useful for diagnostics, logging context, environment-specific logic. Don't use for things environment variables or DI can express better.
// code:
const os = require("os");

os.platform();        // "darwin", "linux", "win32"
os.arch();             // "x64", "arm64"
os.hostname();
os.tmpdir();           // "/tmp"
os.homedir();          // "/Users/me"
os.cpus().length;      // CPU count
os.totalmem();         // bytes
os.freemem();
os.uptime();           // seconds
os.networkInterfaces();
os.userInfo();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you detect the operating system?
// A: Use `os.platform()` (returns "darwin", "linux", "win32", etc.) or `process.platform` (same value, no module needed).
// E: Avoid OS-specific behavior unless necessary. Use cross-platform libraries for things like running shell commands.
// code:
const isWin = process.platform === "win32";
const isMac = process.platform === "darwin";
const isLinux = process.platform === "linux";

// Path separator
path.sep;            // "/" or "\\"
path.delimiter;      // ":" or ";" (PATH separator)

// Line ending
const eol = require("os").EOL;     // "\n" or "\r\n"

// Cross-platform CLI args
const cmd = isWin ? "dir" : "ls";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you get system information for monitoring?
// A: Use `os.cpus()` for CPU times, `os.loadavg()` for load (Unix), `os.totalmem()`/`os.freemem()` for RAM, `process.memoryUsage()` for Node-specific heap.
// E: For actual production monitoring, expose metrics via Prometheus, Datadog, or similar — don't roll your own polling loop in app code.
// code:
const os = require("os");

// System
console.log({
  cpus: os.cpus().length,
  load: os.loadavg(),               // 1, 5, 15 min
  totalMem: os.totalmem(),
  freeMem: os.freemem(),
  uptime: os.uptime(),
});

// Process
process.memoryUsage();
// { rss, heapTotal, heapUsed, external, arrayBuffers }

process.cpuUsage();
// { user, system } — microseconds

// Timer for CPU%
const start = process.cpuUsage();
heavyWork();
const used = process.cpuUsage(start);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is `os.tmpdir()`?
// A: Returns the OS-specific temp directory ("/tmp", "/var/folders/...", "C:\\Users\\..\\Temp"). Use for safe scratch space that the OS may clean up.
// E: For unique temp directories, use `fs.mkdtemp(prefix)` to create one. Always clean up after yourself; don't rely on auto-cleanup.
// code:
const os = require("os");
const fs = require("fs/promises");
const path = require("path");

// Quick temp file
const tmp = path.join(os.tmpdir(), `myapp-${Date.now()}.txt`);
await fs.writeFile(tmp, "data");
await fs.unlink(tmp);    // explicit cleanup

// Unique temp dir
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "myapp-"));
// dir ≈ /tmp/myapp-aBcD3
await fs.rm(dir, { recursive: true });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you handle paths with special characters or Unicode?
// A: Node handles Unicode in paths natively (strings are JS UTF-16). No special encoding needed for `fs` ops on most systems. URLs need `encodeURIComponent`.
// E: Some filesystems (HFS+, NTFS) normalize Unicode (NFD vs NFC). When matching paths between sources, normalize first with `String.prototype.normalize`.
// code:
const fs = require("fs/promises");

await fs.writeFile("./café.txt", "data");      // works
await fs.readFile("./日本語.txt", "utf8");

// URL encoding
const url = new URL(`/files/${encodeURIComponent("a&b")}`, "http://x.com");
// /files/a%26b

// Unicode normalization (cross-OS file matching)
const a = "café".normalize("NFC");
const b = "café".normalize("NFD");
a === b;                // false
a.normalize() === b.normalize();   // true if normalized to same form
