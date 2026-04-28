// Interview Questions - Answers
// Day 2 (Easy) - Type Coercion & Equality

// Q: 1. What is the difference between `==` and `===`?
// A: `==` performs type coercion before comparing (loose equality). `===` compares both value and type without coercion (strict equality).
// E: Always use `===` to avoid surprises. Use `==` only intentionally — e.g., `x == null` to check for both null and undefined.
// code:
0 == false;       // true (coerced)
0 === false;      // false
"5" == 5;         // true
"5" === 5;        // false
null == undefined;  // true (special case)
null === undefined; // false

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are the falsy values in JavaScript?
// A: There are 8 falsy values: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, and `NaN`. Everything else is truthy.
// E: An empty array `[]` and empty object `{}` are TRUTHY — a common gotcha. Use `Array.isArray(x) && x.length === 0` to check for empty arrays.
// code:
Boolean(false);     // false
Boolean(0);         // false
Boolean("");        // false
Boolean(null);      // false
Boolean(undefined); // false
Boolean(NaN);       // false
Boolean([]);        // true  ← truthy!
Boolean({});        // true  ← truthy!
Boolean("0");       // true  ← truthy!

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How does the `+` operator work with mixed types?
// A: If either operand is a string, `+` performs string concatenation. Otherwise, it performs numeric addition (with coercion to number).
// E: This is the source of many bugs — `1 + "1" === "11"` but `1 - "1" === 0`. Always coerce explicitly with `Number()` or `String()`.
// code:
1 + 1;          // 2
1 + "1";        // "11" (string concat)
"1" + 1;        // "11"
1 - "1";        // 0  (numeric subtraction)
[] + [];        // ""
[] + {};        // "[object Object]"
1 + true;       // 2 (true → 1)
1 + null;       // 1 (null → 0)
1 + undefined;  // NaN

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. Why is `typeof null === "object"`?
// A: It's a historical bug from JavaScript's first implementation. Values were tagged with a 3-bit type tag, and objects had tag 000. `null` was represented by the NULL pointer (also 0), so it shared the object tag.
// E: Fixing it would break the web, so it remains. Always check `=== null` explicitly when you need to detect null.
// code:
typeof null;                 // "object"
null === null;               // true
null === undefined;          // false
const isNullish = (v) => v === null || v === undefined;
isNullish(null);      // true
isNullish(undefined); // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Object.is()` and how does it differ from `===`?
// A: `Object.is(a, b)` is similar to `===` but with two differences: it treats NaN as equal to NaN, and it distinguishes +0 from -0.
// E: Use `Object.is()` when you specifically need NaN-equals-NaN or signed-zero handling. Otherwise `===` is more idiomatic.
// code:
Object.is(NaN, NaN);  // true
NaN === NaN;          // false

Object.is(+0, -0);    // false
+0 === -0;            // true

Object.is("a", "a");  // true
Object.is({}, {});    // false (different references)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you explicitly convert between types?
// A: Use the type's constructor without `new`: `Number(x)`, `String(x)`, `Boolean(x)`. For numbers also `parseInt`/`parseFloat`. The unary `+` is shorthand for `Number()`.
// E: `parseInt` reads digits until a non-digit character; `Number()` requires the entire string to be valid. Use `parseInt` for "100px"; use `Number()` for strict validation.
// code:
Number("42");        // 42
Number("42px");      // NaN
parseInt("42px");    // 42
parseInt("42.5");    // 42
parseFloat("42.5");  // 42.5
+"42";               // 42 (unary plus)
String(42);          // "42"
Boolean(1);          // true
Boolean("");         // false
!!"hello";           // true (double-negation idiom)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What happens when you compare two objects with `==` or `===`?
// A: Objects are compared by reference, not by value. Two distinct objects with identical contents are not equal.
// E: To compare object contents, serialize with `JSON.stringify()` (works for simple data), or write a deep-equal function (libraries: lodash.isEqual).
// code:
{} === {};                    // false
[] === [];                    // false

const a = { x: 1 };
const b = a;
a === b;                      // true (same reference)

JSON.stringify({a:1}) === JSON.stringify({a:1}); // true (string compare)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What does `[] + []` evaluate to and why?
// A: It evaluates to `""` (empty string). The `+` operator triggers ToPrimitive on each operand; arrays' `toString()` returns their elements joined by commas — which is empty for `[]` — and string + string concatenates.
// E: This is part of why `===` should always be preferred and why coercion-heavy expressions should be avoided in production code. Be explicit.
// code:
[] + [];           // ""
[] + {};           // "[object Object]"
[1,2] + [3,4];     // "1,23,4"
{} + [];           // 0  (in some contexts) — block stmt + array
[].toString();     // ""

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How does JavaScript decide which type wins during coercion?
// A: For `==`, the abstract equality algorithm follows specific rules: same types use `===`; mixed number/string converts string to number; boolean is converted to number; objects are converted to primitives via `valueOf`/`toString`.
// E: Memorize these rules: number wins over string, boolean → number, null == undefined only. Most coercion bugs come from not knowing these.
// code:
"10" == 10;          // true (string → number)
true == 1;           // true (boolean → number)
true == "1";         // true (both → 1)
[1] == 1;            // true (array → "1" → 1)
[null] == "";        // true ([null] → "")
null == 0;           // false (special-cased!)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the result of `!!value` and when is it useful?
// A: `!!value` converts any value to its boolean equivalent. The first `!` converts to opposite boolean; the second flips it back.
// E: Useful for normalizing truthy/falsy values to actual booleans, especially when storing flags or returning predicates.
// code:
!!"hello";   // true
!!0;         // false
!!null;      // false
!![];        // true
!!{};        // true

function hasValue(x) {
  return !!x;          // ensures boolean return type
}
hasValue("");           // false
hasValue("anything");   // true
