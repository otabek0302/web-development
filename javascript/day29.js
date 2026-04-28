// Interview Questions - Answers
// Day 29 (Hard) - Advanced Object Manipulation

// Q: 1. What is `Object.defineProperty()` and what does its descriptor do?
// A: Defines or modifies a property with explicit attributes via a descriptor object. Lets you precisely control writability, enumerability, configurability, and add getters/setters.
// E: The foundation under property access. Used by Vue 2's reactivity, ORMs, and library internals. Most apps don't need it directly.
// code:
const obj = {};

Object.defineProperty(obj, "name", {
  value: "Alice",
  writable: false,
  enumerable: true,
  configurable: false,
});

obj.name = "Bob";        // silently ignored (or throws strict)
Object.keys(obj);         // ["name"]
delete obj.name;          // false — not configurable

// Accessor descriptor
Object.defineProperty(obj, "full", {
  get() { return `${this.name} L`; },
  set(v) { this.name = v.split(" ")[0]; },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are property descriptors (writable, enumerable, configurable)?
// A: writable: can the value be reassigned. enumerable: shows in `for...in`/`Object.keys`. configurable: can the descriptor be changed/property deleted. All default to `false` with `defineProperty`, `true` with literal/assignment.
// E: Used to hide internal properties (enumerable: false), lock config (writable/configurable: false), and create "real" constants.
// code:
const obj = { a: 1 };

Object.getOwnPropertyDescriptor(obj, "a");
// { value: 1, writable: true, enumerable: true, configurable: true }

// Hide from enumeration
Object.defineProperty(obj, "_internal", {
  value: 42,
  enumerable: false,    // hidden in iteration
  writable: true,
  configurable: true,
});

Object.keys(obj);                            // ["a"]
Object.getOwnPropertyNames(obj);             // ["a", "_internal"]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the difference between `Object.freeze`, `Object.seal`, and `Object.preventExtensions`?
// A: `preventExtensions`: no NEW properties (existing still mutable). `seal`: + can't delete (writable but not configurable). `freeze`: + can't modify (full immutability). All are SHALLOW.
// E: For deep immutability, recursively freeze nested objects, or use libraries like Immer.
// code:
const o1 = Object.preventExtensions({ a: 1 });
o1.a = 2;        // OK
o1.b = 3;        // ignored

const o2 = Object.seal({ a: 1 });
o2.a = 2;        // OK
delete o2.a;     // ignored
o2.b = 3;        // ignored

const o3 = Object.freeze({ a: 1, nested: { b: 2 } });
o3.a = 2;        // ignored
o3.nested.b = 99;// OK — shallow!

Object.isFrozen(o3);   // true (shallow check)

// Deep freeze
function deepFreeze(o) {
  Object.values(o).forEach(v => {
    if (typeof v === "object" && v !== null) deepFreeze(v);
  });
  return Object.freeze(o);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you implement a custom `toString()` and `valueOf()`?
// A: Override the methods on the class/object. `valueOf` is preferred for numeric/default coercion, `toString` for string contexts. `Symbol.toPrimitive` overrides both with explicit hints.
// E: Engine asks `valueOf` first for default/number hints, `toString` for string hints. If `Symbol.toPrimitive` exists, only that runs.
// code:
class Money {
  constructor(amount, currency) { this.amount = amount; this.currency = currency; }
  valueOf() { return this.amount; }
  toString() { return `${this.amount} ${this.currency}`; }
}

const p = new Money(99, "USD");
+p;              // 99
p > 50;          // true
`${p}`;          // "99 USD"
p + " extra";    // "99 extra"  (default → valueOf → 99 → "99 extra")

// Override behavior
class Money2 {
  [Symbol.toPrimitive](hint) {
    if (hint === "number") return this.amount;
    if (hint === "string") return `${this.amount} ${this.currency}`;
    return `${this.amount}`;     // default
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Reflect.ownKeys()` vs `Object.keys()`?
// A: `Object.keys()` returns ENUMERABLE STRING-keyed properties only. `Reflect.ownKeys()` returns ALL own keys (string + symbol, enumerable + non-enumerable).
// E: Use `Reflect.ownKeys` when implementing meta utilities (cloners, serializers) that need full property visibility.
// code:
const sym = Symbol("s");
const obj = Object.create(null, {
  a: { value: 1, enumerable: true },
  b: { value: 2, enumerable: false },
  [sym]: { value: 3, enumerable: true },
});

Object.keys(obj);                      // ["a"]
Object.getOwnPropertyNames(obj);       // ["a", "b"]
Object.getOwnPropertySymbols(obj);     // [Symbol(s)]
Reflect.ownKeys(obj);                  // ["a", "b", Symbol(s)]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is a tagged template literal?
// A: A function called with template literal parts. The function receives an array of static string segments and the interpolated values, allowing custom processing.
// E: Powers DSLs (styled-components, GraphQL, lit-html), safe SQL builders, i18n. The `strings` array also has a `raw` property with unescaped strings.
// code:
function html(strings, ...values) {
  return strings.reduce((out, str, i) => {
    const v = values[i] != null ? escape(String(values[i])) : "";
    return out + str + v;
  }, "");
}

const name = "<bob>";
html`<p>Hello, ${name}</p>`;   // "<p>Hello, &lt;bob&gt;</p>"

// strings.raw
function tag(strings) { return strings.raw[0]; }
tag`a\nb`;              // "a\\nb" (escapes preserved)

// String.raw is itself a tag
String.raw`C:\path\file`;   // "C:\\path\\file"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you implement a DSL (Domain Specific Language) with Proxy?
// A: Use a Proxy to interpret arbitrary property/method access as DSL operations. Each access returns a builder/runner. Common in query builders, fluent APIs, mock libraries.
// E: Powerful but obscures behavior. Document well; consider TypeScript types to guide users.
// code:
function query() {
  const parts = { table: null, where: [], select: ["*"] };
  return new Proxy({}, {
    get(_, prop) {
      if (prop === "build") {
        return () => `SELECT ${parts.select.join(",")} FROM ${parts.table}` +
          (parts.where.length ? ` WHERE ${parts.where.join(" AND ")}` : "");
      }
      return (...args) => {
        if (prop === "from") parts.table = args[0];
        else if (prop === "where") parts.where.push(args[0]);
        else if (prop === "select") parts.select = args;
        return new Proxy({}, this);
      };
    },
  });
}

query().from("users").where("age > 18").select("id", "name").build();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the `@@toPrimitive` hint and how is it used?
// A: When converting an object to a primitive, the engine calls `Symbol.toPrimitive` (if defined) with a hint: `"number"`, `"string"`, or `"default"`. The function returns a primitive matching the context.
// E: `default` hint is used by `+` and `==`. `number` by `<`, `Number()`, math. `string` by template literals, `String()`, property keys. Falls back to `valueOf`/`toString`.
// code:
const v = {
  [Symbol.toPrimitive](hint) {
    if (hint === "number") return 42;
    if (hint === "string") return "forty-two";
    return "?";
  },
};

+v;                  // 42
`${v}`;              // "forty-two"
v + "";              // "?" (default hint)

// Date uses default → "string"; most others default → "number"
+new Date();         // timestamp (number-y default)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you detect and prevent prototype pollution programmatically?
// A: Reject keys `__proto__`, `constructor`, `prototype` in any user-data merge/clone. Use `Object.create(null)` for maps. Freeze critical prototypes at startup.
// E: Many libraries had CVEs around this. Modern lodash, jQuery, etc. include patches. Static linters (eslint-plugin-security) catch some patterns.
// code:
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function safeAssign(target, source) {
  for (const k of Object.keys(source)) {
    if (FORBIDDEN.has(k)) continue;
    target[k] = source[k];
  }
  return target;
}

// Freeze prototype
Object.freeze(Object.prototype);
({}).__proto__.polluted = true;       // silently ignored

// Use null-prototype map
const userData = Object.create(null);
"toString" in userData;               // false

// JSON.parse with reviver to scrub
const safe = JSON.parse(json, (k, v) => FORBIDDEN.has(k) ? undefined : v);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `Object.getOwnPropertyDescriptor` vs `Object.getPrototypeOf`?
// A: `getOwnPropertyDescriptor(obj, key)` returns the property's full descriptor (value, writable, enumerable, configurable, get, set). `getPrototypeOf(obj)` returns `obj`'s prototype.
// E: Both are introspection. Use the descriptor API to copy properties precisely (preserving accessors), and `getPrototypeOf` to walk inheritance.
// code:
const obj = { a: 1, get b() { return 2; } };

Object.getOwnPropertyDescriptor(obj, "a");
// { value: 1, writable: true, enumerable: true, configurable: true }

Object.getOwnPropertyDescriptor(obj, "b");
// { get: f, set: undefined, enumerable: true, configurable: true }

// True clone — preserve accessors
function clone(obj) {
  return Object.create(
    Object.getPrototypeOf(obj),
    Object.getOwnPropertyDescriptors(obj)
  );
}

// Walk prototype chain
let p = obj;
while (p = Object.getPrototypeOf(p)) {
  console.log(p.constructor.name);
}
