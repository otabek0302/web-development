// Interview Questions - Answers
// Day 11 (Medium) - Scope & Closures

// Q: 1. What is lexical scope?
// A: Lexical (static) scope means a variable's accessibility is determined by its position in the source code at WRITE time, not at runtime. Inner scopes can read outer variables; outer cannot read inner.
// E: This is what enables closures. Compare with dynamic scope (used in some other languages) where scope is determined by the call stack.
// code:
const outer = "I'm outer";

function parent() {
  const middle = "I'm middle";
  function child() {
    const inner = "I'm inner";
    console.log(outer, middle, inner);  // all visible
  }
  child();
  // console.log(inner);  // ReferenceError
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is a closure and how does it work?
// A: A closure is a function that retains access to variables from its lexical scope even after the outer function has returned. The function "closes over" those variables.
// E: Closures are why `setInterval` callbacks remember outer variables, why event handlers work, and the basis for module privacy and currying.
// code:
function makeCounter() {
  let count = 0;
  return function () {
    return ++count;     // remembers `count`
  };
}

const counter = makeCounter();
counter();   // 1
counter();   // 2
counter();   // 3

// Each call to makeCounter creates a separate closure
const c1 = makeCounter();
const c2 = makeCounter();
c1();        // 1
c2();        // 1 — independent

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the classic closure bug with `var` in loops?
// A: Using `var` in a loop with async callbacks creates ONE shared variable. By the time callbacks run, the loop has finished and `i` holds its final value. `let` creates a new binding per iteration.
// E: This was a famous interview gotcha pre-ES6. Solution: use `let`, or wrap in IIFE to capture the current value.
// code:
// Bug with var
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
// Output: 3, 3, 3 — all share the same `i`

// Fix with let
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
// Output: 0, 1, 2

// Pre-ES6 fix with IIFE
for (var j = 0; j < 3; j++) {
  ((j) => setTimeout(() => console.log(j), 0))(j);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are common use cases for closures?
// A: Data privacy (module pattern), function factories, memoization, event handlers retaining state, currying/partial application, callbacks remembering context.
// E: Closures are everywhere in JS — virtually every callback or factory function relies on them.
// code:
// Data privacy
function createAccount(balance) {
  return {
    deposit(n) { balance += n; },
    getBalance() { return balance; },
  };
  // `balance` is private — no external access
}

// Factory
const adder = (x) => (y) => x + y;
const add5 = adder(5);
add5(10);   // 15

// Memoization
function memoize(fn) {
  const cache = new Map();
  return (n) => {
    if (!cache.has(n)) cache.set(n, fn(n));
    return cache.get(n);
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the module pattern using closures?
// A: An IIFE that returns an object exposing only public methods. Variables and functions inside are private — accessible only via the closure.
// E: Pre-ES6 way to achieve encapsulation. Now mostly replaced by ES modules and class private fields, but still seen in older code.
// code:
const counter = (function () {
  let count = 0;            // private
  function log(action) {    // private
    console.log(action, count);
  }
  return {
    increment() { count++; log("inc"); },
    decrement() { count--; log("dec"); },
    get value() { return count; },
  };
})();

counter.increment();
counter.value;     // 1
// counter.count;  // undefined — private

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How does memoization use closures?
// A: A memoized function caches previous results in a closure-scoped Map/object. On subsequent calls with the same input, it returns the cached value instead of recomputing.
// E: Speeds up expensive pure functions (fibonacci, parsing). Be careful with large argument spaces — cache can grow unbounded. Use WeakMap for object keys.
// code:
function memoize(fn) {
  const cache = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key);
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}

const slowSquare = (n) => { /* expensive */ return n * n; };
const fastSquare = memoize(slowSquare);

fastSquare(5);   // computed
fastSquare(5);   // cached

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do closures cause memory leaks?
// A: A closure keeps its captured variables alive as long as the closure exists. If a long-lived closure captures a large object, that object cannot be garbage-collected — leaking memory.
// E: Common in event listeners and timers that aren't cleaned up. Solution: nullify references, remove listeners, or use WeakRef/WeakMap.
// code:
function attachListener() {
  const huge = new Array(1e6).fill("data");   // big
  document.getElementById("btn").addEventListener("click", () => {
    console.log(huge.length);   // captures `huge`
  });
}
// `huge` lives as long as the listener — leak risk

// Fix: remove listener
const handler = () => { /* ... */ };
btn.addEventListener("click", handler);
btn.removeEventListener("click", handler);

// Or null out
let cache = makeBigData();
useIt(cache);
cache = null;   // release for GC

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the difference between closure and scope?
// A: Scope defines where variables are visible (lexical rules). A closure is a function PLUS the scope chain it captured. Every function in JS technically forms a closure.
// E: "Closure" specifically refers to the function still having access to its outer scope after that scope would normally be gone.
// code:
function outer() {
  const x = 10;
  return function inner() {
    return x;     // inner is a closure over x
  };
}

const fn = outer();   // outer's scope would normally be gone
fn();                 // 10 — closure keeps x alive

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is partial application using closures?
// A: Partial application creates a new function by pre-filling some arguments of an existing function. Closures hold the pre-filled values.
// E: Different from currying — partial application can fix any number of args at once; currying produces unary functions one at a time.
// code:
function partial(fn, ...preset) {
  return (...later) => fn(...preset, ...later);
}

function greet(greeting, name, punct) {
  return `${greeting}, ${name}${punct}`;
}

const hello = partial(greet, "Hello");
hello("Alice", "!");           // "Hello, Alice!"

const helloAlice = partial(greet, "Hello", "Alice");
helloAlice("?");               // "Hello, Alice?"

// `bind` is built-in partial application
const helloFn = greet.bind(null, "Hi");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is currying and how is it implemented with closures?
// A: Currying transforms a function `f(a, b, c)` into a chain of unary functions: `f(a)(b)(c)`. Each call returns a new function via closure until all args are collected.
// E: Common in functional libraries (Ramda, Lodash/fp). Enables easier function composition and partial application.
// code:
// Manual curry
const add = (a) => (b) => (c) => a + b + c;
add(1)(2)(3);    // 6

// Generic curry helper
function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return (...rest) => curried.apply(this, [...args, ...rest]);
  };
}

const sum3 = curry((a, b, c) => a + b + c);
sum3(1)(2)(3);    // 6
sum3(1, 2)(3);    // 6
sum3(1)(2, 3);    // 6
