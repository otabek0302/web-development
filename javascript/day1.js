// Interview Questions - Answers
// Day 1 (Easy) - Variables & Data Types

// Q: 1. What is the difference between `var`, `let`, and `const`?
// A: `var` is function-scoped and hoisted (initialized as undefined). `let` and `const` are block-scoped and hoisted but uninitialized (Temporal Dead Zone). `const` cannot be reassigned; `let` can.
// E: Use `const` by default; switch to `let` only when reassignment is needed. Avoid `var` to prevent scope-leak bugs in loops and blocks.
// code:
var a = 1;
let b = 2;
const c = 3;
b = 20;        // OK
// c = 30;     // TypeError: Assignment to constant variable
{
  var x = "leaks";
  let y = "block";
}
console.log(x); // "leaks"
// console.log(y); // ReferenceError

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are the primitive data types in JavaScript?
// A: There are 7 primitives: string, number, boolean, null, undefined, symbol, and bigint. Everything else is an object.
// E: Primitives are immutable and compared by value. Objects (including arrays and functions) are compared by reference.
// code:
typeof "hi";        // "string"
typeof 42;          // "number"
typeof true;        // "boolean"
typeof undefined;   // "undefined"
typeof Symbol();    // "symbol"
typeof 10n;         // "bigint"
typeof null;        // "object" (historical bug)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the difference between `null` and `undefined`?
// A: `undefined` means a variable has been declared but not assigned a value. `null` is an explicit "no value" assigned by the developer.
// E: Use `null` to intentionally clear a value; let `undefined` indicate "not set". `null == undefined` is true, but `null === undefined` is false.
// code:
let x;
console.log(x);            // undefined
let y = null;
console.log(y);            // null
console.log(null == undefined);   // true
console.log(null === undefined);  // false

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What does the `typeof` operator return for different values?
// A: `typeof` returns a string indicating the type. Notably, `typeof null === "object"` (legacy quirk) and `typeof function === "function"`.
// E: Use `Array.isArray()` to detect arrays since `typeof []` returns "object". Use `=== null` to check for null specifically.
// code:
typeof [];           // "object"
typeof {};           // "object"
typeof null;         // "object"
typeof function(){}; // "function"
Array.isArray([]);   // true
Array.isArray({});   // false

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `NaN` and how do you check for it?
// A: NaN ("Not a Number") is a numeric value representing an invalid number result. It is the only value in JS not equal to itself.
// E: Use `Number.isNaN()` (strict) instead of the global `isNaN()` which coerces its argument and returns true for non-numeric strings.
// code:
NaN === NaN;             // false
Number.isNaN(NaN);       // true
Number.isNaN("hello");   // false (not coerced)
isNaN("hello");          // true (coerced to NaN first)
0 / 0;                   // NaN
parseInt("abc");         // NaN

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between primitive and reference types?
// A: Primitives are stored by value in the variable. Objects are stored by reference — the variable holds a pointer to the heap-allocated object.
// E: Assigning a primitive copies the value; assigning an object copies the reference. Mutating one reference affects all variables pointing to it.
// code:
let a = 5;
let b = a;
b = 10;
console.log(a); // 5 (independent)

let obj1 = { x: 1 };
let obj2 = obj1;
obj2.x = 99;
console.log(obj1.x); // 99 (same reference)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the Temporal Dead Zone (TDZ)?
// A: TDZ is the period between entering a block scope and the line where a `let`/`const` variable is declared. Accessing the variable in this zone throws a ReferenceError.
// E: This prevents the silent `undefined` reads that `var` allows. Always declare variables at the top of their scope to avoid TDZ surprises.
// code:
{
  // console.log(x); // ReferenceError (TDZ)
  let x = 5;
  console.log(x); // 5
}

// var equivalent
{
  console.log(y); // undefined (no TDZ)
  var y = 5;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. Can you reassign a `const` object's properties?
// A: Yes. `const` only prevents reassignment of the binding, not mutation of the value. The reference is locked, but the contents are mutable.
// E: Use `Object.freeze()` for shallow immutability, or libraries like Immer for deep immutability. `const` alone gives a false sense of safety.
// code:
const user = { name: "Alice" };
user.name = "Bob";    // OK — mutating, not reassigning
user.age = 30;        // OK
// user = {};         // TypeError: Assignment to constant variable

const frozen = Object.freeze({ name: "Alice" });
frozen.name = "Bob";  // silently ignored (or throws in strict mode)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between a shallow copy and a deep copy?
// A: A shallow copy duplicates only the top-level properties; nested objects are still shared by reference. A deep copy recursively duplicates everything.
// E: Use `{ ...obj }` or `Object.assign()` for shallow copies. For deep copies, use `structuredClone()` (modern), `JSON.parse(JSON.stringify())` (lossy), or libraries like lodash.
// code:
const original = { a: 1, nested: { b: 2 } };

const shallow = { ...original };
shallow.nested.b = 99;
console.log(original.nested.b); // 99 (shared reference)

const deep = structuredClone(original);
deep.nested.b = 42;
console.log(original.nested.b); // 99 (independent)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What does the `void` operator do?
// A: `void <expression>` evaluates the expression and returns `undefined`. It is rarely used in modern JS but appears in legacy `javascript:` URLs and IIFE patterns.
// E: `void 0` is a safe way to get `undefined` (since `undefined` could be reassigned in non-strict, ancient code). Today, just use `undefined` directly.
// code:
void 0;                // undefined
void "anything";       // undefined
void (1 + 1);          // undefined (expression evaluated, value discarded)

// Legacy use: link that does nothing
// <a href="javascript:void(0)">click</a>

// IIFE with arrow
void (() => console.log("runs"))();
