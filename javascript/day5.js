// Interview Questions - Answers
// Day 5 (Easy) - Functions Basics

// Q: 1. What is the difference between a function declaration and a function expression?
// A: A function declaration (`function foo() {}`) is hoisted with its body — callable before its definition. A function expression (`const foo = function() {}`) is only available after the line where it's assigned.
// E: Use declarations for top-level utility functions, expressions when you need to assign or pass functions as values.
// code:
hello();    // works — declaration is hoisted
function hello() { console.log("Hi"); }

// greet();  // ReferenceError — TDZ for const
const greet = function() { console.log("Hi"); };
greet();    // works after declaration

// Named function expression
const factorial = function fact(n) {
  return n <= 1 ? 1 : n * fact(n - 1);  // can recurse using internal name
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are default parameters?
// A: Default parameters allow you to specify a value if the caller passes `undefined` (or omits the argument). Introduced in ES6 to replace `||` patterns.
// E: Defaults are evaluated at call time, not definition time. They are skipped only for `undefined` — `null` does not trigger them.
// code:
function greet(name = "World", greeting = "Hello") {
  return `${greeting}, ${name}!`;
}
greet();                        // "Hello, World!"
greet("Alice");                 // "Hello, Alice!"
greet(undefined, "Hi");         // "Hi, World!"
greet(null);                    // "Hello, null!" (null doesn't trigger default)

// Default with computed value
function logEvent(msg, time = Date.now()) {
  console.log(time, msg);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the `arguments` object?
// A: `arguments` is an array-like object available inside non-arrow functions, containing all passed arguments. It has a `.length` but lacks array methods.
// E: Avoid in modern JS — use rest parameters (`...args`) instead. Arrow functions don't have their own `arguments`.
// code:
function legacy() {
  console.log(arguments.length);
  console.log(arguments[0]);
}
legacy(1, 2, 3);  // 3, 1

// Modern: use rest
function modern(...args) {
  console.log(args.length);
  console.log(args.reduce((a, b) => a + b, 0));
}
modern(1, 2, 3);  // 3, 6

// Arrow function — no arguments object
// const arrow = () => arguments;  // ReferenceError

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is an IIFE (Immediately Invoked Function Expression)?
// A: An IIFE is a function defined and immediately called: `(function(){ ... })()`. Historically used to create private scopes before block scoping (`let`/`const`) existed.
// E: Mostly obsolete since ES6 modules and block scope. Still useful for one-off async setup at top-level when await isn't available.
// code:
// Classic IIFE
(function() {
  var private = "hidden";
  console.log("runs once");
})();

// Arrow IIFE
(() => {
  console.log("modern style");
})();

// Async IIFE — common in scripts
(async () => {
  const data = await fetch("/api");
  console.log(data);
})();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is a higher-order function?
// A: A higher-order function (HOF) takes one or more functions as arguments, returns a function, or both. Examples: `map`, `filter`, `reduce`, `setTimeout`.
// E: HOFs enable composition and abstraction. Most functional patterns (currying, decorators, middleware) rely on them.
// code:
// Takes a function
function repeat(n, action) {
  for (let i = 0; i < n; i++) action(i);
}
repeat(3, console.log);  // 0, 1, 2

// Returns a function
function multiplier(factor) {
  return (n) => n * factor;
}
const double = multiplier(2);
double(5);  // 10

// Both
const compose = (f, g) => (x) => f(g(x));
const addOneAndDouble = compose(double, n => n + 1);
addOneAndDouble(3);  // 8

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What does it mean for functions to be "first-class citizens"?
// A: Functions in JS are values: they can be assigned to variables, passed as arguments, returned from other functions, and stored in data structures.
// E: This is what enables higher-order functions, callbacks, and functional programming patterns. Most modern languages have first-class functions.
// code:
// Assigned to variable
const f = function() { return 1; };

// Passed as argument
[1,2,3].map(f);  // [1, 1, 1]

// Returned from function
function makeAdder(x) {
  return (y) => x + y;
}

// Stored in data structure
const handlers = {
  click: () => console.log("clicked"),
  hover: () => console.log("hovered"),
};
handlers.click();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is a pure function?
// A: A pure function (1) returns the same output for the same input, and (2) has no side effects (doesn't mutate external state, no I/O, no logging).
// E: Pure functions are easier to test, cache, and reason about. They are the foundation of functional programming.
// code:
// Pure
const add = (a, b) => a + b;
const double = (arr) => arr.map(x => x * 2);  // returns new array

// Impure — mutates input
function pushItem(arr, item) {
  arr.push(item);  // side effect
  return arr;
}

// Impure — depends on external state
let counter = 0;
function increment() {
  return ++counter;  // not idempotent
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is a callback function?
// A: A callback is a function passed as an argument to another function, to be invoked later — typically when an operation completes or an event occurs.
// E: Modern JS often replaces callbacks with Promises or async/await for asynchronous flows. Callbacks are still common for event handlers and array methods.
// code:
// Synchronous callback
[1,2,3].forEach((n) => console.log(n));

// Asynchronous callback
setTimeout(() => console.log("after 1s"), 1000);

// Event callback
button.addEventListener("click", (e) => console.log(e.target));

// Node-style error-first
function readFile(path, callback) {
  // ...
  callback(null, data);  // or callback(err)
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What are arrow functions and how do they differ from regular functions?
// A: Arrow functions are concise function expressions: `(args) => expression`. They lack their own `this`, `arguments`, `super`, and `new.target`, inheriting them from the enclosing scope.
// E: Use arrow functions for callbacks and short utilities. Use regular functions for object methods, constructors, and when you need dynamic `this`.
// code:
// Concise syntax
const add = (a, b) => a + b;
const square = x => x * x;        // single arg, no parens
const obj = () => ({ a: 1 });     // wrap object in parens

// No own `this`
const handler = {
  count: 0,
  start() {
    setInterval(() => this.count++, 100);  // inherits handler's `this`
  },
};

// Cannot be used as constructor
const F = () => {};
// new F();  // TypeError: F is not a constructor

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the difference between parameters and arguments?
// A: Parameters are the variable names listed in the function definition. Arguments are the actual values passed when the function is called.
// E: Easy to confuse. "Function takes parameters; caller passes arguments." Parameters can have defaults; arguments are runtime values.
// code:
function greet(name, greeting) {  // name, greeting = parameters
  return `${greeting}, ${name}`;
}

greet("Alice", "Hello");  // "Alice", "Hello" = arguments

// length on function = number of declared parameters
greet.length;  // 2

// arguments inside function = passed values
function inspect(a, b, c) {
  console.log("params:", inspect.length);     // 3
  console.log("args:", arguments.length);      // varies
}
inspect(1, 2);  // params: 3, args: 2
