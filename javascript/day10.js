// Interview Questions - Answers
// Day 10 (Easy) - Error Handling Basics

// Q: 1. What is the `try/catch/finally` block?
// A: `try` wraps risky code. `catch(err)` runs if an exception is thrown. `finally` always runs, whether or not an error occurred — used for cleanup.
// E: Don't catch errors you can't handle — let them propagate. `finally` runs even if `try` or `catch` returns/throws.
// code:
try {
  riskyOperation();
} catch (err) {
  console.error("Failed:", err.message);
} finally {
  cleanup();   // always runs
}

// Optional catch binding (ES2019)
try { /* ... */ }
catch { console.log("error, don't care which"); }

// Returns + finally
function test() {
  try { return 1; }
  finally { console.log("runs before return"); }
}
test();   // logs, then returns 1

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What built-in Error types exist in JavaScript?
// A: `Error` (base), `TypeError`, `ReferenceError`, `SyntaxError`, `RangeError`, `URIError`, `EvalError`, and `AggregateError` (for `Promise.any`). All inherit from `Error`.
// E: Throw the most specific type for clarity. Catch can use `instanceof` to handle different types differently.
// code:
new TypeError("Invalid type");
new ReferenceError("Variable not defined");
new RangeError("Out of range");

try {
  null.foo;                         // TypeError
} catch (err) {
  if (err instanceof TypeError) {
    console.log("Type issue");
  }
}

// AggregateError (Promise.any)
new AggregateError([new Error("e1"), new Error("e2")], "all failed");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you create a custom error?
// A: Extend the `Error` class. Set `name` to your class name (so stack traces are clear) and add custom properties as needed.
// E: Custom errors enable specific catching and richer error data. Always preserve the stack trace.
// code:
class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

try {
  throw new ValidationError("Required", "email");
} catch (err) {
  if (err instanceof ValidationError) {
    console.log(err.field, err.message);
  }
}

// With cause (ES2022)
try { /* ... */ }
catch (err) {
  throw new Error("Wrapped error", { cause: err });
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What properties does an `Error` object have?
// A: Standard properties: `name`, `message`, `stack` (non-standard but ubiquitous). Custom errors can add their own. ES2022 added `cause`.
// E: `stack` is invaluable for debugging — preserve it when re-throwing. Don't include sensitive data in error messages exposed to clients.
// code:
const err = new Error("Something broke");
err.name;       // "Error"
err.message;    // "Something broke"
err.stack;      // "Error: Something broke\n    at ..."

// Re-throw preserving stack
function wrap() {
  try { thing(); }
  catch (e) {
    throw new Error("Wrap failed", { cause: e });
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between `throw` and `return`?
// A: `return` exits a function with a value. `throw` raises an exception that propagates up the call stack until caught (or crashes if uncaught).
// E: Throw for exceptional/unexpected conditions; return for normal control flow. Don't use exceptions for routine logic — they're slow and obscure intent.
// code:
function divide(a, b) {
  if (b === 0) throw new Error("Division by zero");
  return a / b;
}

try {
  divide(10, 0);
} catch (err) {
  console.error(err.message);
}

// Anti-pattern — using throw for control flow
function find(arr, target) {
  try {
    arr.forEach((x, i) => { if (x === target) throw i; });
  } catch (i) { return i; }
  return -1;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. When does the `finally` block run?
// A: `finally` runs after `try`/`catch`, regardless of whether an exception occurred or was caught. It runs even if `try` or `catch` contains `return`, `throw`, or `break`.
// E: Use for cleanup that must always happen — closing files, releasing locks, hiding loaders. Don't return from `finally` — it overrides outer returns silently.
// code:
function test(throwErr) {
  try {
    if (throwErr) throw new Error("oops");
    return "from try";
  } catch (e) {
    return "from catch";
  } finally {
    console.log("always runs");
  }
}
test(false);  // "from try" (logs)
test(true);   // "from catch" (logs)

// Anti-pattern: return in finally
function bad() {
  try { return 1; }
  finally { return 2; }   // returns 2, swallows 1!
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is error propagation (bubbling)?
// A: An uncaught error propagates UP through the call stack: from the function that threw it, to its caller, to the caller's caller, etc. — until caught or it reaches the top.
// E: Catch errors at the level where you can meaningfully handle them. Don't catch and silently ignore — log or re-throw.
// code:
function a() { throw new Error("from a"); }
function b() { a(); }
function c() { b(); }

try { c(); }
catch (err) { console.log(err.message); }   // "from a"

// Don't swallow!
function bad() {
  try { thing(); }
  catch (e) { /* silently ignored — don't do this */ }
}

// Re-throw with context
function good() {
  try { thing(); }
  catch (e) {
    log(e);
    throw e;     // let caller handle
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle async errors with try/catch?
// A: Use `try/catch` with `async/await`. Pure Promises require `.catch()` since `try/catch` only catches synchronous throws.
// E: Forgetting `await` is a common bug — the Promise is not awaited, so the `try/catch` won't catch its rejection.
// code:
async function fetchUser(id) {
  try {
    const res = await fetch(`/users/${id}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("Fetch failed:", err);
    throw err;     // optional re-throw
  }
}

// Bug: missing await — error not caught!
async function bad() {
  try {
    fetch("/api");   // forgot await
  } catch (e) { /* never catches */ }
}

// Promise without await — use .catch
fetch("/api").catch(err => console.error(err));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the `cause` property in errors?
// A: `cause` (ES2022) is an optional property for chaining errors. Pass `{ cause: originalError }` as the second arg to the `Error` constructor.
// E: Lets you wrap low-level errors with high-level context while preserving the original. Tools like Node.js display the chain.
// code:
async function getUser(id) {
  try {
    return await db.find(id);
  } catch (err) {
    throw new Error(`Could not load user ${id}`, { cause: err });
  }
}

try {
  await getUser(42);
} catch (err) {
  console.error(err.message);   // wrapper message
  console.error(err.cause);     // original error
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are global error handlers in JavaScript?
// A: Browser: `window.onerror` and `window.addEventListener("error")` for sync errors; `unhandledrejection` for Promise rejections. Node: `process.on("uncaughtException")` and `process.on("unhandledRejection")`.
// E: Use these as a last-resort safety net for logging/monitoring. Never swallow errors — log and crash gracefully.
// code:
// Browser
window.addEventListener("error", (e) => {
  console.error("Sync error:", e.error);
});

window.addEventListener("unhandledrejection", (e) => {
  console.error("Unhandled promise:", e.reason);
});

// Node.js
process.on("uncaughtException", (err) => {
  console.error("Uncaught:", err);
  process.exit(1);    // restart process — don't continue in unknown state
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});
