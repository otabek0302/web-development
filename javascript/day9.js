// Interview Questions - Answers
// Day 9 (Easy) - ES6+ Syntax

// Q: 1. What are the most important ES6+ features?
// A: Key additions: `let`/`const`, arrow functions, template literals, destructuring, spread/rest, default params, classes, modules (`import`/`export`), Promises, `Map`/`Set`, `Symbol`, `for...of`, generators, and async/await (ES2017).
// E: Modern JS = ES6+. These features are standard everywhere; no transpilation needed for evergreen browsers.
// code:
// let/const
const x = 1;

// Arrow function
const sum = (a, b) => a + b;

// Template literal
const msg = `Sum is ${sum(1, 2)}`;

// Destructuring
const { name } = { name: "Alice" };
const [first] = [1, 2, 3];

// Spread/rest
const merged = [...[1,2], ...[3,4]];
const fn = (...args) => args.length;

// Default params
const greet = (name = "World") => `Hi, ${name}`;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are tagged template literals?
// A: A tagged template is a template literal preceded by a function name. The function receives the string parts and interpolated values as arguments, allowing custom processing.
// E: Used in libraries like styled-components, lit-html, GraphQL clients, and SQL builders for safe interpolation, escaping, or DSLs.
// code:
function tag(strings, ...values) {
  return strings.raw[0]; // raw access
}

// Custom processor
function html(strings, ...values) {
  return strings.reduce((out, str, i) => {
    const v = values[i] != null ? String(values[i]).replace(/</g, "&lt;") : "";
    return out + str + v;
  }, "");
}

const userInput = "<script>";
html`<p>${userInput}</p>`;   // "<p>&lt;script></p>"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are `Map` and `Set`?
// A: `Map` is a key-value collection where keys can be ANY type (including objects/functions). `Set` stores unique values of any type. Both maintain insertion order.
// E: Use `Map` over plain objects when keys are dynamic, non-string, or you need true size/iteration. Use `Set` for deduplication and uniqueness checks.
// code:
const map = new Map();
map.set("name", "Alice");
map.set(42, "answer");
map.set({}, "obj key");
map.get("name");             // "Alice"
map.size;                    // 3
map.has("name");             // true

const set = new Set([1, 2, 2, 3, 3]);
set.size;                    // 3
[...set];                    // [1, 2, 3]

// Quick deduplication
const unique = [...new Set([1,1,2,3,3])];

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the difference between `Map` and a regular Object?
// A: Maps allow any key type, preserve insertion order, have a `.size`, and are easier to iterate. Objects only support string/symbol keys and inherit from `Object.prototype`.
// E: Use Maps when keys are dynamic data. Use objects for fixed structural data (records, configs).
// code:
// Object — string/symbol keys only
const obj = { name: "Alice" };
Object.keys(obj).length;          // size — manual

// Map — any key
const map = new Map();
map.set(true, "yes");
map.set(window, "global");
map.set([1,2], "array");
map.size;                          // 3
for (const [k, v] of map) { /* iterates in insertion order */ }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Symbol` and why use it?
// A: `Symbol()` creates a unique, immutable primitive. Each Symbol is distinct, even with the same description. Used as unique object keys to avoid collisions.
// E: Common uses: well-known symbols (`Symbol.iterator`), private-ish properties, library identifiers. Symbols are not enumerable by default.
// code:
const s1 = Symbol("id");
const s2 = Symbol("id");
s1 === s2;          // false (always unique)

const ID = Symbol("user-id");
const user = { name: "Alice", [ID]: 42 };
user[ID];           // 42

// Hidden from normal iteration
Object.keys(user);                       // ["name"]
Object.getOwnPropertySymbols(user);      // [Symbol(user-id)]

// Global registry
const a = Symbol.for("shared");
const b = Symbol.for("shared");
a === b;            // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are `WeakMap` and `WeakSet`?
// A: `WeakMap`/`WeakSet` hold weak references to their KEYS (must be objects). When no other reference to the key exists, it is garbage-collected and the entry disappears.
// E: Useful for attaching metadata to objects without preventing them from being collected. Cannot be iterated. Common in caching and DOM-node tracking.
// code:
const wm = new WeakMap();
let user = { name: "Alice" };

wm.set(user, { lastLogin: Date.now() });
wm.get(user);          // { lastLogin: ... }

user = null;            // user object can now be GC'd
// wm entry auto-removed when GC runs

// Typical use: private data
const privateData = new WeakMap();
class User {
  constructor(name) {
    privateData.set(this, { name });
  }
  getName() { return privateData.get(this).name; }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the `for...of` loop?
// A: `for...of` iterates over values of any ITERABLE — arrays, strings, Maps, Sets, NodeLists, generators, etc. Works with anything that has a `Symbol.iterator`.
// E: Replaces verbose `for (let i = 0; i < arr.length; i++)`. Supports `break`/`continue`. Use `entries()` for index access.
// code:
for (const ch of "abc") console.log(ch);     // a, b, c
for (const n of [10, 20]) console.log(n);    // 10, 20
for (const v of new Set([1,2,3])) { /* */ }
for (const [k, v] of new Map([["a",1]])) { /* */ }

// With index
for (const [i, v] of ["a","b"].entries()) {
  console.log(i, v);                          // 0 "a", 1 "b"
}

// Async iteration
// for await (const item of asyncIter) { ... }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is destructuring with default values?
// A: When a destructured property is `undefined`, the default value is used. Defaults can be any expression, including function calls.
// E: Defaults trigger ONLY for `undefined`, not `null`. Combine with renaming: `const { a: x = 10 } = obj`.
// code:
const { name = "Anonymous", age = 0 } = {};
// name="Anonymous", age=0

const [a = 1, b = 2] = [10];
// a=10, b=2

// Doesn't trigger for null
const { x = 99 } = { x: null };   // x=null

// In function params
function greet({ name = "World", greeting = "Hello" } = {}) {
  return `${greeting}, ${name}`;
}
greet();                           // "Hello, World" (default empty obj)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the rest pattern in destructuring?
// A: The rest pattern (`...rest`) collects remaining elements/properties into an array or object. Must be the LAST element in the pattern.
// E: Common uses: separating first item, omitting properties, generic wrappers. With objects, gives you "everything else".
// code:
// Array rest
const [first, ...others] = [1, 2, 3, 4];
// first=1, others=[2,3,4]

// Object rest — exclude properties
const { password, ...safeUser } = { name: "A", password: "x", age: 30 };
// safeUser = { name: "A", age: 30 }

// In function
function log(prefix, ...messages) {
  messages.forEach(m => console.log(prefix, m));
}

// Must be last
// const [...all, last] = [1,2,3];   // SyntaxError

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are some lesser-known but useful ES2020+ features?
// A: Optional chaining (`?.`), nullish coalescing (`??`), `BigInt` for large ints, `Promise.allSettled`/`any`, `String.replaceAll`, logical assignment (`??=`, `||=`, `&&=`), top-level `await`, `Object.hasOwn`, `Array.findLast`, `Object.groupBy` (ES2024).
// E: Most are widely supported in modern browsers and Node 18+. Reduce boilerplate significantly compared to ES5 idioms.
// code:
// Optional chaining + nullish coalescing
const v = obj?.foo?.bar ?? "default";

// Logical assignment
let a = null;
a ??= 5;        // 5  (assign if nullish)
let b = 0;
b ||= 10;       // 10 (assign if falsy)
let c = 1;
c &&= 10;       // 10 (assign if truthy)

// BigInt
const big = 9007199254740993n;

// Object.hasOwn (ES2022)
Object.hasOwn({ a: 1 }, "a");

// Array.findLast (ES2023)
[1,2,3,4].findLast(n => n < 4);   // 3

// Object.groupBy (ES2024)
// Object.groupBy([1,2,3,4], n => n % 2 ? "odd" : "even");
