// Interview Questions - Answers
// Day 20 (Medium) - Functional Programming

// Q: 1. What is a pure function?
// A: A function is pure if (1) it returns the same output for the same input, and (2) it has no side effects (no mutation, I/O, network, etc.).
// E: Pure functions are easier to test, cache, and parallelize. They are the building block of functional programming.
// code:
// Pure
const add = (a, b) => a + b;
const double = (xs) => xs.map(x => x * 2);

// Impure — mutates input
function pushItem(arr, x) {
  arr.push(x); return arr;
}

// Impure — depends on external state
let counter = 0;
function increment() { return ++counter; }

// Impure — performs I/O
function logAndAdd(a, b) {
  console.log(a, b);
  return a + b;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is immutability and why does it matter?
// A: Immutability means data isn't modified after creation — instead, new values are produced. Helps avoid bugs from shared state, simplifies reasoning, enables time-travel debugging and efficient diffing (React).
// E: Use spread, `map`, `filter`, `Object.freeze`, or libraries like Immer/Immutable.js. Const only freezes the binding, not the contents.
// code:
// Mutable (avoid in FP)
const arr = [1, 2, 3];
arr.push(4);

// Immutable
const arr2 = [1, 2, 3];
const arr3 = [...arr2, 4];      // new array

// Object update
const user = { name: "Alice", age: 30 };
const older = { ...user, age: 31 };  // new object

// Nested update
const state = { user: { name: "A", prefs: { theme: "dark" } } };
const updated = {
  ...state,
  user: { ...state.user, prefs: { ...state.user.prefs, theme: "light" } },
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is function composition?
// A: Composition combines multiple functions into one: `compose(f, g)(x) === f(g(x))`. Data flows right-to-left through the pipeline.
// E: `pipe` is the same idea but left-to-right (often easier to read). Lets you build complex transformations from small pure pieces.
// code:
const compose = (...fns) => (x) => fns.reduceRight((v, f) => f(v), x);
const pipe = (...fns) => (x) => fns.reduce((v, f) => f(v), x);

const trim = s => s.trim();
const lower = s => s.toLowerCase();
const slug = s => s.replace(/\s+/g, "-");

const slugify = pipe(trim, lower, slug);
slugify("  Hello World  ");   // "hello-world"

const slugifyC = compose(slug, lower, trim);   // same effect

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is currying?
// A: Currying transforms `f(a, b, c)` into `f(a)(b)(c)` — a chain of unary functions. Each call returns a new function until all args are collected.
// E: Common in functional libs (Ramda, Lodash/fp). Enables partial application and easier composition.
// code:
const curry = (fn) =>
  function curried(...args) {
    return args.length >= fn.length
      ? fn(...args)
      : (...rest) => curried(...args, ...rest);
  };

const add3 = curry((a, b, c) => a + b + c);
add3(1)(2)(3);    // 6
add3(1, 2)(3);    // 6
add3(1, 2, 3);    // 6

// Practical use
const map = curry((fn, arr) => arr.map(fn));
const double = map(x => x * 2);
double([1, 2, 3]);   // [2, 4, 6]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is partial application?
// A: Partial application creates a new function by pre-filling SOME arguments of an existing one. The result accepts the remaining args.
// E: Different from currying — partial fixes any number of args at once; currying produces unary functions one at a time. Built-in: `Function.prototype.bind`.
// code:
const partial = (fn, ...preset) => (...later) => fn(...preset, ...later);

const greet = (greeting, name, punct) => `${greeting}, ${name}${punct}`;

const hello = partial(greet, "Hello");
hello("Alice", "!");    // "Hello, Alice!"

// bind is partial for methods
const helloBob = greet.bind(null, "Hi", "Bob");
helloBob("?");          // "Hi, Bob?"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between `map` and `forEach`?
// A: `map` returns a NEW array of transformed values (1:1). `forEach` returns `undefined` — used for side effects only. `map` is for pure transformations; `forEach` is for actions.
// E: Don't use `map` if you don't use the result — it allocates an unnecessary array. Don't use `forEach` if you want a transformed array.
// code:
const nums = [1, 2, 3];

const doubled = nums.map(n => n * 2);          // [2, 4, 6]
const result = nums.forEach(n => console.log(n)); // undefined

// Wrong use
nums.map(n => console.log(n));     // creates wasted array
nums.forEach(n => n * 2);          // doubles discarded — useless

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is point-free (tacit) programming?
// A: Defining functions WITHOUT mentioning the data they operate on — composing existing functions instead. Reduces noise but can hurt readability if overused.
// E: Common in languages with currying built-in (Haskell, Elm). In JS, it's idiomatic only with curried libraries (Ramda).
// code:
// Pointful
const getNames = users => users.map(u => u.name);

// Point-free with helpers
const map = fn => arr => arr.map(fn);
const prop = key => obj => obj[key];

const getNamesPF = map(prop("name"));
getNamesPF([{name:"A"},{name:"B"}]);  // ["A","B"]

// Pipeline (Ramda-style)
// const getActiveNames = R.pipe(R.filter(R.prop("active")), R.map(R.prop("name")));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How does `reduce` implement `map` and `filter`?
// A: `reduce` is the most general higher-order function — it can express both. Conceptually, `map` and `filter` are specializations that ALWAYS append (map) or conditionally append (filter).
// E: Useful interview-trivia and shows deep understanding. In real code, prefer `map`/`filter` for clarity.
// code:
const map = (arr, fn) => arr.reduce((acc, v) => [...acc, fn(v)], []);
const filter = (arr, pred) => arr.reduce((acc, v) => pred(v) ? [...acc, v] : acc, []);

map([1,2,3], x => x * 2);          // [2, 4, 6]
filter([1,2,3,4], x => x % 2);     // [1, 3]

// Single pass: map+filter via reduce (more efficient than chaining)
const evensDoubled = [1,2,3,4].reduce(
  (acc, n) => n % 2 === 0 ? [...acc, n * 2] : acc,
  []
);   // [4, 8]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is a higher-order function (HOF)?
// A: A function that takes a function as argument, returns a function, or both. Examples: `map`, `filter`, `setTimeout`, `addEventListener`, decorators, middleware.
// E: HOFs enable abstraction, composition, and most functional patterns. They are everywhere in modern JS.
// code:
// Takes function
[1,2].map(n => n*2);
setTimeout(() => console.log("hi"), 1000);

// Returns function
function multiplier(factor) {
  return n => n * factor;
}
const double = multiplier(2);

// Both — decorator pattern
function withLogging(fn) {
  return function (...args) {
    console.log("call", fn.name, args);
    const r = fn(...args);
    console.log("ret", r);
    return r;
  };
}
const loggedAdd = withLogging((a, b) => a + b);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is a "monad" in JavaScript (simplified)?
// A: A monad is a container with a `flatMap` (a.k.a. `chain`) operation that lets you chain operations producing more monads, without nesting. Promises and arrays are monad-like.
// E: You don't need to "understand monads" to use them. Promises let you `.then(p => anotherPromise)` without nesting; arrays have `flatMap`.
// code:
// Promise as monad — chain async operations
fetch("/u/1")
  .then(r => r.json())            // Promise<json>
  .then(u => fetch(`/p/${u.id}`)) // returning Promise — flattens
  .then(r => r.json());

// Array.flatMap — same idea
[1, 2, 3].flatMap(n => [n, n * 2]);
// [[1,2],[2,4],[3,6]] would be without flat
// [1, 2, 2, 4, 3, 6] with flatMap

// Maybe/Optional — common functional pattern
const Maybe = {
  of: (v) => ({ value: v, isNothing: v == null }),
  flatMap: (m, fn) => m.isNothing ? m : fn(m.value),
};
