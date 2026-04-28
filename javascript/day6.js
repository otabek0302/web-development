// Interview Questions - Answers
// Day 6 (Easy) - Arrays

// Q: 1. What is the difference between `map`, `filter`, and `reduce`?
// A: `map` transforms each element 1:1, returning a new array of the same length. `filter` keeps elements that pass a predicate, returning a (possibly shorter) array. `reduce` accumulates all elements into a single value.
// E: All return new arrays (no mutation). Chain them for declarative data pipelines. `reduce` is the most flexible but harder to read — prefer `map`/`filter` when applicable.
// code:
const nums = [1, 2, 3, 4, 5];

const doubled = nums.map(n => n * 2);          // [2, 4, 6, 8, 10]
const evens = nums.filter(n => n % 2 === 0);   // [2, 4]
const sum = nums.reduce((acc, n) => acc + n, 0); // 15

// Chained pipeline
const sumOfDoubledEvens = nums
  .filter(n => n % 2 === 0)
  .map(n => n * 2)
  .reduce((a, b) => a + b, 0);   // 12

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the difference between `splice` and `slice`?
// A: `splice` MUTATES the array — adds/removes elements in place and returns the removed ones. `slice` is non-mutating — returns a shallow copy of a portion of the array.
// E: `slice` is safer in functional code. `splice` is for mutation; consider `toSpliced()` (ES2023) for non-mutating alternative.
// code:
const arr = [1, 2, 3, 4, 5];

// slice — non-mutating
const part = arr.slice(1, 3);   // [2, 3]
console.log(arr);                // [1, 2, 3, 4, 5] (unchanged)

// splice — mutating
const removed = arr.splice(1, 2, "a", "b");  // remove 2 starting at idx 1, insert "a","b"
console.log(removed);   // [2, 3]
console.log(arr);        // [1, "a", "b", 4, 5]

// Modern non-mutating
const safe = [1,2,3].toSpliced(1, 1);  // [1, 3]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do `push`, `pop`, `shift`, and `unshift` work?
// A: `push`/`pop` add/remove from the END (fast). `unshift`/`shift` add/remove from the START (slow — re-indexes all elements). All mutate the array.
// E: For frequent front-insertion, use a linked-list pattern or a deque library. For functional code, prefer spread: `[item, ...arr]`.
// code:
const arr = [2, 3, 4];

arr.push(5);     // [2,3,4,5]      adds to end
arr.pop();       // [2,3,4]        removes & returns 5
arr.unshift(1);  // [1,2,3,4]      adds to start
arr.shift();     // [2,3,4]        removes & returns 1

// Non-mutating alternatives
const newArr = [...arr, 5];           // push
const noLast = arr.slice(0, -1);      // pop
const prepended = [0, ...arr];        // unshift
const noFirst = arr.slice(1);         // shift

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What does `Array.from()` do?
// A: `Array.from()` creates a new array from an iterable or array-like object. Optionally accepts a mapping function as the second argument.
// E: Use to convert NodeList, Set, Map, arguments, strings, etc. into real arrays. Common pattern: `Array.from({length: n}, (_, i) => ...)` to generate ranges.
// code:
Array.from("hello");                  // ["h","e","l","l","o"]
Array.from(new Set([1,2,2,3]));       // [1, 2, 3]

// With mapper
Array.from([1, 2, 3], n => n * 2);    // [2, 4, 6]

// Generate range
Array.from({ length: 5 }, (_, i) => i);     // [0, 1, 2, 3, 4]
Array.from({ length: 5 }, (_, i) => i + 1); // [1, 2, 3, 4, 5]

// NodeList → Array
Array.from(document.querySelectorAll("li"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does the spread operator work with arrays?
// A: Spread (`...arr`) expands an iterable into individual elements. Used for copying, concatenating, passing arguments, and combining arrays.
// E: Creates a SHALLOW copy — nested arrays/objects are still shared. For deep copies use `structuredClone()`.
// code:
const a = [1, 2];
const b = [3, 4];

const copy = [...a];               // [1, 2]
const merged = [...a, ...b];       // [1, 2, 3, 4]
const withInsert = [...a, 99, ...b]; // [1, 2, 99, 3, 4]

// Pass as arguments
Math.max(...[1, 5, 3]);            // 5

// Convert iterable to array
[..."abc"];                         // ["a","b","c"]
[...new Set([1,1,2])];             // [1, 2]

// Shallow! nested objects shared
const arr = [{x: 1}];
const copy2 = [...arr];
copy2[0].x = 99;
console.log(arr[0].x);              // 99

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between `find` and `findIndex`?
// A: `find` returns the FIRST element matching the predicate, or `undefined`. `findIndex` returns its INDEX, or `-1`.
// E: Both stop at the first match (unlike `filter` which checks all). Use when you need just one item by condition.
// code:
const users = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
  { id: 3, name: "Carol" },
];

users.find(u => u.id === 2);       // { id: 2, name: "Bob" }
users.findIndex(u => u.id === 2);  // 1
users.find(u => u.id === 99);      // undefined
users.findIndex(u => u.id === 99); // -1

// findLast / findLastIndex (ES2023) — search from end
users.findLast(u => u.name.startsWith("B"));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What does `flat()` and `flatMap()` do?
// A: `flat(depth)` flattens nested arrays up to the given depth (default 1). `flatMap(fn)` is `map` followed by `flat(1)` — useful for one-to-many transformations.
// E: `flat(Infinity)` flattens all levels. `flatMap` is more efficient than `.map().flat()` for one-level flattening.
// code:
[1, [2, 3], [4, [5]]].flat();          // [1, 2, 3, 4, [5]]
[1, [2, 3], [4, [5]]].flat(2);         // [1, 2, 3, 4, 5]
[1, [2, [3, [4]]]].flat(Infinity);     // [1, 2, 3, 4]

// flatMap — one-to-many
[1, 2, 3].flatMap(n => [n, n * 2]);    // [1, 2, 2, 4, 3, 6]

// Split sentences into words
["hello world", "foo bar"].flatMap(s => s.split(" "));
// ["hello", "world", "foo", "bar"]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How does `sort()` work and what are its pitfalls?
// A: `sort()` sorts in place and returns the array. Without a compare function, it converts elements to strings and sorts lexicographically — so numbers sort wrong!
// E: Always provide a compare function for numbers: `(a, b) => a - b`. Use `toSorted()` (ES2023) for non-mutating sort.
// code:
[10, 1, 5, 2].sort();             // [1, 10, 2, 5]  ← string sort!
[10, 1, 5, 2].sort((a, b) => a - b); // [1, 2, 5, 10]

// Sort objects
const users = [{age: 30}, {age: 25}, {age: 40}];
users.sort((a, b) => a.age - b.age);

// Sort strings
["b", "a", "C"].sort((a, b) => a.localeCompare(b));

// Non-mutating
const sorted = [3,1,2].toSorted();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What does `includes()` do, and how does it differ from `indexOf()`?
// A: `includes()` returns a boolean. `indexOf()` returns the index of the first match, or -1. `includes()` correctly handles `NaN`; `indexOf()` does not.
// E: Use `includes()` for clean boolean checks. Use `indexOf()` when you need the position. Both are O(n).
// code:
const arr = [1, 2, NaN, 3];

arr.includes(2);    // true
arr.includes(NaN);  // true  ← works with NaN
arr.indexOf(2);     // 1
arr.indexOf(NaN);   // -1    ← fails with NaN
arr.indexOf(99);    // -1

// Cleaner check
if (arr.includes(target)) { /* ... */ }

// vs old style
if (arr.indexOf(target) !== -1) { /* ... */ }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is array destructuring?
// A: Destructuring lets you unpack array values into named variables in one statement, with support for defaults, rest, and skipping elements.
// E: Used heavily in modern JS — function returns, hooks (e.g., `const [state, setState] = useState()`), iteration (`for (const [k, v] of map)`).
// code:
const [a, b] = [1, 2];          // a=1, b=2
const [, , c] = [1, 2, 3];       // skip — c=3
const [x, ...rest] = [1, 2, 3, 4]; // x=1, rest=[2,3,4]
const [p = 10, q = 20] = [5];    // p=5, q=20 (default)

// Swap variables
let m = 1, n = 2;
[m, n] = [n, m];   // m=2, n=1

// Function returning multiple values
function range() { return [0, 100]; }
const [min, max] = range();
