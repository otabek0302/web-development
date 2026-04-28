// Interview Questions - Answers
// Day 7 (Easy) - Objects

// Q: 1. What is the difference between dot notation and bracket notation?
// A: Dot notation (`obj.prop`) is shorter and used for fixed property names. Bracket notation (`obj["prop"]`) supports dynamic keys, special characters, and reserved words.
// E: Use bracket notation when the property name is in a variable or contains spaces/dashes. Dot is preferred for static known keys.
// code:
const obj = { name: "Alice", "first-name": "Alice", age: 30 };

obj.name;            // "Alice"
obj["name"];          // "Alice"
obj["first-name"];    // "Alice" (dot won't work)

// Dynamic key
const key = "age";
obj[key];             // 30
// obj.key;          // undefined (literal "key")

// Computed access
obj[`prop_${1+1}`];  // dynamic property name

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is object destructuring?
// A: Destructuring extracts properties from objects into variables in one statement. Supports renaming, defaults, and rest.
// E: Heavily used in function parameters (`function f({ x, y })`), imports (`const { useState } = React`), and config objects.
// code:
const user = { name: "Alice", age: 30, role: "admin" };

const { name, age } = user;            // name="Alice", age=30
const { name: fullName } = user;       // rename: fullName="Alice"
const { city = "NYC" } = user;         // default: city="NYC"
const { name: n, ...rest } = user;     // rest={age:30, role:"admin"}

// Function params
function greet({ name, greeting = "Hello" }) {
  return `${greeting}, ${name}`;
}
greet({ name: "Alice" });

// Nested
const { address: { street } = {} } = user;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are shorthand property names?
// A: When a property's value is a variable with the same name, you can omit the value: `{ x }` instead of `{ x: x }`.
// E: Reduces boilerplate, common in factory functions and module exports. Pairs well with object destructuring.
// code:
const name = "Alice";
const age = 30;

// Shorthand
const user = { name, age };
// equivalent to: { name: name, age: age }

// In return
function createUser(name, email) {
  return { name, email, createdAt: Date.now() };
}

// Method shorthand
const obj = {
  greet() { return "hi"; },     // == greet: function() { return "hi"; }
  *gen() { yield 1; },           // generator method
  async fetch() { /* ... */ },   // async method
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are computed property names?
// A: Computed properties use bracket syntax in object literals to use a dynamic expression as the key: `{ [expression]: value }`.
// E: Used to build keys from variables or template literals. Common in Redux reducers and dynamic state updates.
// code:
const key = "name";
const obj = { [key]: "Alice" };       // { name: "Alice" }

// Template literal as key
const prefix = "user";
const data = { [`${prefix}_id`]: 1, [`${prefix}_name`]: "Alice" };

// In React/Redux pattern
function setField(state, field, value) {
  return { ...state, [field]: value };
}

// Symbol keys
const ID = Symbol("id");
const x = { [ID]: 123 };

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What do `Object.keys`, `Object.values`, and `Object.entries` return?
// A: All return arrays of OWN enumerable string-keyed properties. `keys` returns key names, `values` returns values, `entries` returns `[key, value]` pairs.
// E: Symbol keys are excluded — use `Object.getOwnPropertySymbols()` for those. `Object.fromEntries()` is the inverse of `entries()`.
// code:
const obj = { a: 1, b: 2, c: 3 };

Object.keys(obj);    // ["a","b","c"]
Object.values(obj);  // [1, 2, 3]
Object.entries(obj); // [["a",1],["b",2],["c",3]]

// Iterate
for (const [k, v] of Object.entries(obj)) {
  console.log(k, v);
}

// Transform
const doubled = Object.fromEntries(
  Object.entries(obj).map(([k, v]) => [k, v * 2])
);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What does `Object.assign()` do?
// A: `Object.assign(target, ...sources)` copies enumerable own properties from sources into target, mutating and returning target. Later sources override earlier ones.
// E: Often used for shallow merging or cloning. Spread `{ ...obj }` is the modern equivalent and doesn't mutate.
// code:
const target = { a: 1, b: 2 };
const source = { b: 99, c: 3 };

Object.assign(target, source);
console.log(target);   // { a: 1, b: 99, c: 3 } — target mutated!

// Clone (shallow)
const clone = Object.assign({}, source);

// Modern equivalent
const merged = { ...target, ...source };  // no mutation

// Multiple sources
const config = Object.assign({}, defaults, userPrefs, overrides);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between `Object.assign()` and spread for copying?
// A: Both perform a shallow copy. Spread is non-mutating and creates a new object literal. `Object.assign()` mutates the first argument unless you pass `{}` as target.
// E: Spread is preferred for immutability. `Object.assign()` is still useful when you need to merge into an existing object intentionally.
// code:
const original = { a: 1, b: 2 };

// Spread
const copy1 = { ...original };
console.log(copy1 === original);  // false (new object)

// Object.assign
const copy2 = Object.assign({}, original);
const mutated = Object.assign(original, { c: 3 });  // mutates original!

// Both are SHALLOW
const nested = { a: { b: 1 } };
const c = { ...nested };
c.a.b = 99;
console.log(nested.a.b);   // 99 (shared reference)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you check if a property exists in an object?
// A: Use `"prop" in obj` (checks own + inherited), `obj.hasOwnProperty("prop")` (own only), or `Object.hasOwn(obj, "prop")` (modern, safer).
// E: `obj.prop !== undefined` fails if the property explicitly has the value `undefined`. Prefer `Object.hasOwn()` for clarity.
// code:
const obj = { a: 1, b: undefined };

"a" in obj;                       // true
"b" in obj;                       // true (exists, even if undefined)
"toString" in obj;                // true (inherited)

obj.hasOwnProperty("toString");   // false (own only)
Object.hasOwn(obj, "toString");   // false (modern, recommended)

obj.b !== undefined;              // false ← misleading! property exists

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is optional chaining with objects?
// A: `obj?.prop` returns `undefined` if `obj` is `null` or `undefined`, instead of throwing. Chains safely through deep paths.
// E: Combine with `??` for defaults: `data?.user?.name ?? "Anonymous"`. Don't overuse — sometimes you want errors to surface.
// code:
const user = { profile: null };

user.profile?.name;          // undefined (no error)
user.profile?.address?.city; // undefined

// Method calls
user.getName?.();            // undefined if no method

// Array access
user.tags?.[0];              // undefined if no tags

// With default
const name = user?.profile?.name ?? "Anonymous";

// Don't overuse — masks bugs:
// requiredConfig?.apiKey  // hides missing config

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `Object.freeze()` and `Object.seal()`?
// A: `freeze()` makes an object fully immutable — no add/remove/change of properties. `seal()` prevents adding/removing properties but allows modification of existing ones.
// E: Both are SHALLOW — nested objects remain mutable. For deep immutability, recursively freeze (`deepFreeze`) or use libraries like Immer.
// code:
const obj = Object.freeze({ a: 1, b: { c: 2 } });

obj.a = 99;            // silently ignored (or throws in strict)
obj.d = 4;             // silently ignored
delete obj.a;          // silently ignored
obj.b.c = 99;          // ✓ nested still mutable!

Object.isFrozen(obj);  // true

// seal
const sealed = Object.seal({ x: 1 });
sealed.x = 99;         // OK (modify allowed)
sealed.y = 2;          // ignored (no add)
delete sealed.x;       // ignored

// Deep freeze
function deepFreeze(o) {
  Object.values(o).forEach(v => {
    if (typeof v === "object" && v !== null) deepFreeze(v);
  });
  return Object.freeze(o);
}
