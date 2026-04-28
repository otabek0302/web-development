// Interview Questions - Answers
// Day 3 (Easy) - Operators

// Q: 1. What is the ternary (conditional) operator?
// A: `condition ? exprIfTrue : exprIfFalse` is a one-line conditional expression. Unlike `if/else`, it returns a value and can be used inside other expressions.
// E: Use ternaries for short, simple conditions. For complex or nested logic, prefer `if/else` for readability.
// code:
const age = 18;
const status = age >= 18 ? "adult" : "minor";  // "adult"

// In JSX/templates
const greeting = `Hello, ${age >= 18 ? "Sir/Madam" : "Friend"}`;

// Avoid nested ternaries:
// const x = a ? b : c ? d : e;  // hard to read

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the nullish coalescing operator (`??`)?
// A: `a ?? b` returns `a` if it is not `null` or `undefined`; otherwise returns `b`. Unlike `||`, it does NOT treat `0`, `""`, or `false` as fallback triggers.
// E: Use `??` for default values when `0` or `""` are valid inputs. Use `||` only when ANY falsy value should trigger the fallback.
// code:
const port = 0;
const a = port || 3000;   // 3000 (0 is falsy)
const b = port ?? 3000;   // 0   (0 is not nullish)

const name = "" ?? "default";  // ""
const name2 = "" || "default"; // "default"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is optional chaining (`?.`)?
// A: `obj?.prop` returns `undefined` if `obj` is `null` or `undefined`, instead of throwing a TypeError. Works for properties, method calls, and array access.
// E: Reduces defensive null-checking. Combine with `??` for default values: `user?.name ?? "Anonymous"`.
// code:
const user = null;
user?.name;              // undefined (no error)
user?.profile?.email;    // undefined
user?.getName?.();       // undefined (method call)
user?.[0];               // undefined (bracket access)

const data = { items: null };
data.items?.[0];         // undefined

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is short-circuit evaluation?
// A: Logical operators stop evaluating as soon as the result is determined. `&&` returns the first falsy value (or last truthy); `||` returns the first truthy value (or last falsy).
// E: Used as a control-flow shortcut: `isLoggedIn && showDashboard()` runs only if `isLoggedIn` is truthy. `value || defaultValue` provides a fallback.
// code:
true && "yes";       // "yes"
false && "yes";      // false
true || "yes";       // true
false || "yes";      // "yes"

// Common patterns
const cb = onClick && onClick();          // call only if defined
const safeName = user.name || "Guest";    // default value
isProd && analytics.track("event");       // run side-effect conditionally

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between `&&` and `||` in JavaScript vs other languages?
// A: In JS, `&&` and `||` return one of the operands (the value that determined the result), not a boolean. In languages like Java or C, they always return a boolean.
// E: This enables idioms like `value || default` and `condition && action()`. Convert to boolean with `!!` if you need a strict true/false.
// code:
"hello" && 42;     // 42 (last truthy)
0 && "hello";      // 0  (first falsy)
"hello" || 42;     // "hello" (first truthy)
0 || "hello";      // "hello" (last truthy when first is falsy)

!!("hello" && 42); // true (force boolean)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What does the `delete` operator do?
// A: `delete obj.prop` removes a property from an object and returns `true`. It does NOT delete variables (in strict mode it throws), and does NOT free array elements (it leaves a hole).
// E: For arrays, use `splice()` to remove elements. For Maps/Sets, use `.delete()` method. `delete` is rarely needed in modern code.
// code:
const obj = { a: 1, b: 2 };
delete obj.a;
console.log(obj);   // { b: 2 }

const arr = [1, 2, 3];
delete arr[1];
console.log(arr);    // [1, empty, 3]
console.log(arr.length); // still 3

arr.splice(1, 1);    // proper array removal

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the `in` operator used for?
// A: `"prop" in obj` returns `true` if `prop` exists on the object or its prototype chain. It checks for the property's existence, not its value.
// E: Use `hasOwnProperty()` (or `Object.hasOwn()`) to check only own properties (excluding inherited). `in` includes inherited properties — use carefully.
// code:
const obj = { a: 1 };
"a" in obj;             // true
"toString" in obj;      // true (inherited from Object.prototype)
obj.hasOwnProperty("a");// true
obj.hasOwnProperty("toString"); // false
Object.hasOwn(obj, "a");// true (modern, safer)

"length" in [];         // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the `instanceof` operator?
// A: `obj instanceof Constructor` returns `true` if `Constructor.prototype` appears in `obj`'s prototype chain. It checks inheritance lineage.
// E: Doesn't work cross-frame (different windows have different `Array` constructors). For arrays, prefer `Array.isArray()`. Doesn't work on primitives.
// code:
class Animal {}
class Dog extends Animal {}

const d = new Dog();
d instanceof Dog;       // true
d instanceof Animal;    // true
d instanceof Object;    // true

[] instanceof Array;    // true
"hi" instanceof String; // false (primitive, not String object)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What are bitwise operators and when are they used?
// A: Bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`, `>>>`) work on 32-bit integer representations. Useful for flag toggles, low-level optimizations, and protocol parsing.
// E: `~~x` is a fast trick to floor a number to int (faster than `Math.floor()`). `n & 1` checks if `n` is odd. Avoid for general arithmetic.
// code:
5 & 3;       // 1   (0101 & 0011 = 0001)
5 | 3;       // 7   (0101 | 0011 = 0111)
5 ^ 3;       // 6   (0101 ^ 0011 = 0110)
~5;          // -6  (bitwise NOT)
5 << 1;      // 10  (left shift = ×2)
5 >> 1;      // 2   (right shift = ÷2)

~~3.7;       // 3   (truncate to int)
n & 1;       // 1 if odd, 0 if even

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the comma operator?
// A: The comma operator evaluates each operand left-to-right and returns the value of the last one. Often seen in `for` loops with multiple counters.
// E: Mostly obscure — avoid in normal code as it hurts readability. Useful in minified code and advanced patterns. Don't confuse with array literal commas.
// code:
let x = (1, 2, 3);  // x = 3
let y = (10 + 5, 20 + 5);  // y = 25

for (let i = 0, j = 10; i < j; i++, j--) {
  // i++, j-- both run each iteration
}

// In return: be careful
function f() { return 1, 2; }  // returns 2
