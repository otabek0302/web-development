// Interview Questions - Answers
// Day 23 (Hard) - Symbols & Metaprogramming

// Q: 1. What is `Symbol` and why is it unique?
// A: `Symbol()` creates a primitive that is GUARANTEED unique — no two symbols are equal, even with the same description. Used as collision-free property keys.
// E: Symbols are not auto-converted to strings — coercing throws TypeError (use `String(symbol)`). Symbol-keyed properties are excluded from `Object.keys`, `JSON.stringify`, and `for...in`.
// code:
const a = Symbol("id");
const b = Symbol("id");
a === b;            // false — always unique

const obj = { [a]: 1, [b]: 2 };
obj[a];             // 1
Object.keys(obj);   // []  — symbols hidden
Object.getOwnPropertySymbols(obj);   // [a, b]
JSON.stringify(obj);   // "{}"

// String() works, implicit coercion throws
String(a);          // "Symbol(id)"
// `${a}`;          // TypeError

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is `Symbol.iterator`?
// A: A well-known symbol used as the property key for an object's default iterator method. Anything with `[Symbol.iterator]()` returning an iterator is iterable.
// E: Built into all native iterables (Array, Map, Set, String). Implement on custom classes to support `for...of`, spread, destructuring.
// code:
const range = {
  start: 1, end: 4,
  [Symbol.iterator]() {
    let i = this.start;
    const end = this.end;
    return {
      next() {
        return i < end ? { value: i++, done: false } : { value: undefined, done: true };
      },
    };
  },
};

[...range];                      // [1, 2, 3]
for (const n of range) console.log(n);   // 1, 2, 3

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `Symbol.toPrimitive`?
// A: A well-known symbol that customizes how an object is converted to a primitive. The function receives a hint — `"number"`, `"string"`, or `"default"` — and returns a primitive.
// E: Falls back to `valueOf` and `toString` if not defined. Lets you make objects behave intelligently in arithmetic and string contexts.
// code:
class Money {
  constructor(amount, currency) { this.amount = amount; this.currency = currency; }
  [Symbol.toPrimitive](hint) {
    if (hint === "number") return this.amount;
    if (hint === "string") return `${this.amount} ${this.currency}`;
    return `${this.amount} ${this.currency}`;
  }
}

const price = new Money(99, "USD");
+price;               // 99   (number hint)
`${price}`;           // "99 USD"  (string hint)
price + 1;            // "99 USD1" (default hint)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `Symbol.hasInstance`?
// A: A well-known symbol that customizes `instanceof` behavior. Define `[Symbol.hasInstance]` on a class to control what counts as "instance of".
// E: Useful for duck-typing checks or virtual hierarchies. Rarely used but a powerful escape hatch.
// code:
class PositiveNumber {
  static [Symbol.hasInstance](value) {
    return typeof value === "number" && value > 0;
  }
}

5 instanceof PositiveNumber;        // true
-1 instanceof PositiveNumber;       // false
"hi" instanceof PositiveNumber;     // false

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Symbol.species`?
// A: A well-known symbol that lets a subclass control which constructor is used by methods that return new instances (like `Array#map`). Defaults to the actual constructor.
// E: Override to make a subclass's `map`/`filter` return base-class instances instead of the subclass. Used when you don't want to "infect" derived ops with the subclass.
// code:
class MyArray extends Array {
  static get [Symbol.species]() { return Array; }
}

const m = new MyArray(1, 2, 3);
const mapped = m.map(x => x * 2);
mapped instanceof MyArray;   // false — used Array
mapped instanceof Array;     // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `Symbol.for()` vs `Symbol()`?
// A: `Symbol()` always creates a fresh, unique symbol. `Symbol.for(key)` looks up a global registry — same key returns the same symbol across realms (modules, frames).
// E: Use `Symbol.for` when you need cross-module sharing (e.g., framework integration). Use `Symbol()` for internal uniqueness.
// code:
Symbol("a") === Symbol("a");          // false
Symbol.for("a") === Symbol.for("a");  // true — registry

// Cross-module
// ModuleA: const KEY = Symbol.for("myapp.user.id");
// ModuleB: const KEY = Symbol.for("myapp.user.id");  — same!

Symbol.keyFor(Symbol.for("a"));   // "a"
Symbol.keyFor(Symbol("a"));        // undefined (not in registry)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is `Symbol.toStringTag`?
// A: Customizes the string returned by `Object.prototype.toString.call(obj)` — e.g., `"[object MyClass]"` instead of `"[object Object]"`.
// E: Useful for type detection in logging, debugging, and serialization libraries.
// code:
class MyContainer {
  get [Symbol.toStringTag]() { return "MyContainer"; }
}

Object.prototype.toString.call(new MyContainer());   // "[object MyContainer]"

// Built-ins use this
Object.prototype.toString.call(new Map());     // "[object Map]"
Object.prototype.toString.call(new Promise(()=>{})); // "[object Promise]"
Object.prototype.toString.call([]);             // "[object Array]"

// Common tagged-type detection
const tag = (v) => Object.prototype.toString.call(v).slice(8, -1);
tag(new Map());     // "Map"
tag([]);            // "Array"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you make an object behave like a primitive?
// A: Implement `Symbol.toPrimitive` (preferred), or fall back to `valueOf` (numeric/default) and `toString` (string). Engine selects based on context.
// E: Common in domain-specific value types: dates, money, units. Avoid surprising consumers — make conversions intuitive.
// code:
class Duration {
  constructor(ms) { this.ms = ms; }
  valueOf() { return this.ms; }
  toString() { return `${this.ms}ms`; }
}

const d = new Duration(500);
+d;                 // 500
d + 100;            // 600
d > 200;            // true
`${d}`;             // "500ms"

// Symbol.toPrimitive overrides valueOf/toString
class D2 {
  constructor(ms) { this.ms = ms; }
  [Symbol.toPrimitive](h) {
    if (h === "number") return this.ms;
    if (h === "string") return `${this.ms}ms`;
    return this.ms;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between `Symbol.asyncIterator` and `Symbol.iterator`?
// A: `Symbol.iterator` is for synchronous iteration (`for...of`). `Symbol.asyncIterator` is for asynchronous iteration (`for await...of`). Async iterators yield Promises.
// E: Use async iterators for streaming data: file streams, paginated APIs, websocket messages.
// code:
class TickerSync {
  *[Symbol.iterator]() {
    for (let i = 0; i < 3; i++) yield i;
  }
}

class TickerAsync {
  async *[Symbol.asyncIterator]() {
    for (let i = 0; i < 3; i++) {
      await new Promise(r => setTimeout(r, 100));
      yield i;
    }
  }
}

for (const n of new TickerSync()) console.log(n);
for await (const n of new TickerAsync()) console.log(n);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do Symbols provide privacy in objects?
// A: Symbols make property keys that are not discoverable through normal enumeration (`Object.keys`, `for...in`, `JSON.stringify`). Only known holders of the symbol can access the property.
// E: Not "true" privacy — `Object.getOwnPropertySymbols()` exposes them. For real privacy use class private fields (`#`) or WeakMaps.
// code:
const _id = Symbol("id");

class User {
  constructor(id) { this[_id] = id; }
  getId() { return this[_id]; }
}

const u = new User(42);
u.getId();                    // 42
Object.keys(u);                // []
JSON.stringify(u);             // "{}"

// Still accessible (not truly private)
const sym = Object.getOwnPropertySymbols(u)[0];
u[sym];                        // 42

// True private
class TrueUser {
  #id;
  constructor(id) { this.#id = id; }
}
