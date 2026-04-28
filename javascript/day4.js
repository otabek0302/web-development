// Interview Questions - Answers
// Day 4 (Easy) - Control Flow

// Q: 1. What is the difference between `for...in` and `for...of`?
// A: `for...in` iterates over enumerable property KEYS of an object (including inherited ones). `for...of` iterates over VALUES of any iterable (Array, String, Map, Set).
// E: Use `for...of` for arrays/iterables. Use `for...in` for objects (with `hasOwnProperty` guard) — but `Object.keys()/entries()` is usually cleaner.
// code:
const arr = ["a", "b", "c"];

for (const i in arr) console.log(i);  // "0", "1", "2" (keys/indices)
for (const v of arr) console.log(v);  // "a", "b", "c" (values)

const obj = { x: 1, y: 2 };
for (const key in obj) console.log(key);          // "x", "y"
for (const [k, v] of Object.entries(obj)) console.log(k, v);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How does the `switch` statement work and what are its pitfalls?
// A: `switch` compares an expression against `case` labels using strict equality (`===`). Without `break`, execution "falls through" to the next case.
// E: Common bug: forgetting `break` causes unintended fallthrough. Use `default` for unmatched cases. Prefer object lookup or `if/else if` for complex conditions.
// code:
function getDay(num) {
  switch (num) {
    case 1: return "Mon";
    case 2: return "Tue";
    case 3:
    case 4:           // intentional fallthrough
      return "Mid-week";
    default: return "Unknown";
  }
}

// Object lookup alternative (often cleaner)
const days = { 1: "Mon", 2: "Tue" };
const day = days[num] ?? "Unknown";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the difference between `break` and `continue`?
// A: `break` exits the loop entirely. `continue` skips the rest of the current iteration and moves to the next.
// E: Both can target labeled loops (`break outer`). Used to short-circuit loops based on conditions. Overuse can hurt readability — sometimes restructuring is cleaner.
// code:
for (let i = 0; i < 5; i++) {
  if (i === 2) continue;  // skip 2
  if (i === 4) break;     // stop at 4
  console.log(i);          // 0, 1, 3
}

// Labeled break
outer: for (let i = 0; i < 3; i++) {
  for (let j = 0; j < 3; j++) {
    if (i * j > 2) break outer;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How does `while` differ from `do-while`?
// A: `while` checks the condition BEFORE executing the body — may run 0 times. `do-while` runs the body FIRST, then checks — always runs at least once.
// E: Use `do-while` when you need at least one execution (e.g., prompt user until valid input). Otherwise prefer `while` or `for`.
// code:
let i = 5;
while (i < 5) {
  console.log("won't run");  // condition false initially
}

let j = 5;
do {
  console.log("runs once");
  j++;
} while (j < 5);

// User-input loop
// let answer;
// do { answer = prompt("Y/N?"); } while (!["Y","N"].includes(answer));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is a guard clause and why use it?
// A: A guard clause is an early-return at the top of a function for invalid inputs or edge cases. It avoids deep nesting by handling exceptions first.
// E: Reduces cognitive load — readers don't have to track many nested `if`s. Standard practice in clean code.
// code:
// Without guards (nested):
function process(user) {
  if (user) {
    if (user.active) {
      if (user.role === "admin") {
        return doWork(user);
      }
    }
  }
  return null;
}

// With guards (flat):
function processV2(user) {
  if (!user) return null;
  if (!user.active) return null;
  if (user.role !== "admin") return null;
  return doWork(user);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you iterate over an object's properties?
// A: Use `Object.keys()`, `Object.values()`, or `Object.entries()` with `for...of` or array methods. Avoid `for...in` due to prototype pollution risk.
// E: `Object.entries()` is most flexible — gives both key and value. For Map iteration, use the Map directly with `for...of`.
// code:
const obj = { a: 1, b: 2, c: 3 };

Object.keys(obj);    // ["a", "b", "c"]
Object.values(obj);  // [1, 2, 3]
Object.entries(obj); // [["a",1], ["b",2], ["c",3]]

for (const [key, value] of Object.entries(obj)) {
  console.log(key, value);
}

// Transform with map
const doubled = Object.fromEntries(
  Object.entries(obj).map(([k, v]) => [k, v * 2])
);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is a labeled statement?
// A: A label is an identifier followed by `:` placed before a loop or block. It allows `break`/`continue` to target outer loops directly.
// E: Rarely needed — usually a sign code should be refactored. But useful for breaking out of nested loops cleanly when refactoring isn't worth it.
// code:
search: for (let i = 0; i < 10; i++) {
  for (let j = 0; j < 10; j++) {
    if (i + j === 8) {
      console.log("Found at", i, j);
      break search;  // exits BOTH loops
    }
  }
}

// continue with label
outer: for (let x of [1,2,3]) {
  for (let y of [4,5,6]) {
    if (y === 5) continue outer;  // next iteration of outer
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. When should you use `switch` vs `if/else if` chain?
// A: Use `switch` when comparing one value against many discrete constants. Use `if/else` for complex conditions, ranges, or mixed logic.
// E: Modern JS often replaces `switch` with object lookups (faster, cleaner) or pattern-matching style with early returns.
// code:
// Switch — discrete values
switch (status) {
  case "pending": return "yellow";
  case "active": return "green";
  case "error": return "red";
}

// Object lookup — even cleaner
const colors = { pending: "yellow", active: "green", error: "red" };
return colors[status];

// if/else — complex conditions
if (age < 13) return "child";
else if (age >= 13 && age < 20) return "teen";
else return "adult";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between `return`, `break`, and `throw`?
// A: `return` exits a function with a value. `break` exits a loop or switch. `throw` raises an exception that propagates up the call stack until caught.
// E: They have different scopes — `return` from anywhere in a function, `break` only in loop/switch, `throw` from anywhere. Don't use exceptions for control flow.
// code:
function example(x) {
  if (x < 0) throw new Error("negative");  // propagates up
  for (let i = 0; i < 10; i++) {
    if (i === x) break;        // exits loop only
    if (i === 5) return i;     // exits function entirely
  }
  return -1;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is "early return" and why is it good practice?
// A: Early return means returning from a function as soon as the result is known, instead of nesting logic. It improves readability and reduces complexity.
// E: Combined with guard clauses, early return creates a "happy path" at the bottom of the function. Easier to reason about and test.
// code:
// Without early return (deep nesting):
function discount(user) {
  let result = 0;
  if (user) {
    if (user.isMember) {
      if (user.years > 5) {
        result = 0.2;
      } else {
        result = 0.1;
      }
    }
  }
  return result;
}

// With early return:
function discountV2(user) {
  if (!user || !user.isMember) return 0;
  if (user.years > 5) return 0.2;
  return 0.1;
}
