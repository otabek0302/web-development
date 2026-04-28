// Interview Questions - Answers
// Day 4 (Easy) - Functions in TypeScript

// Q: 1. How do you type function parameters and return values?
// A: Annotate each param with `: type` and the return after the params: `function f(x: number): string {}`. Return is inferred if omitted; annotate exported functions for stable contracts.
// E: TS strict mode requires param types. Default + optional params have specific syntax — see below.
// code:
function add(a: number, b: number): number {
  return a + b;
}

// Inferred return
function double(n: number) { return n * 2; }   // returns number

// Arrow fn
const sub: (a: number, b: number) => number = (a, b) => a - b;
const mul = (a: number, b: number): number => a * b;

// Async — return type wrapped in Promise
async function fetchUser(id: number): Promise<User> { /* ... */ }

// Void
function log(msg: string): void { console.log(msg); }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you handle optional and default parameters?
// A: Optional: `param?: T`. Default: `param: T = value` (also makes it optional in calls). Default-valued params don't need `?`.
// E: Use defaults for common-case defaults; use optional for "may not be supplied". Defaults run only when the arg is `undefined`.
// code:
// Optional
function greet(name: string, greeting?: string): string {
  return `${greeting ?? "Hello"}, ${name}`;
}
greet("Alice");
greet("Alice", "Hi");

// Default — implicitly optional
function greet2(name: string, greeting: string = "Hello"): string {
  return `${greeting}, ${name}`;
}
greet2("Alice");           // uses default
greet2("Alice", undefined); // uses default
// greet2("Alice", null);    // error — null doesn't trigger default

// Optional with default
function f(opts: { retry?: number } = {}): void {
  const retry = opts.retry ?? 3;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are rest parameters?
// A: Rest params (`...args: T[]`) collect remaining arguments into an array. Must be the last parameter. The array has the type you annotate.
// E: Rest params are typed as arrays. For variadic tuple types, use rest in tuples (advanced).
// code:
function sum(...nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}
sum(1, 2, 3, 4);   // 10

function logAll(prefix: string, ...messages: string[]): void {
  for (const m of messages) console.log(prefix, m);
}

// Variadic tuples (TS 4.0+)
function tuple<T extends unknown[]>(...args: T): T { return args; }
const t = tuple("a", 1, true);   // [string, number, boolean]

// Spread with typed tuple
type Args = [string, number];
const args: Args = ["x", 1];
function f(s: string, n: number) {}
f(...args);   // ok

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are function overloads?
// A: Multiple type signatures for the same function — useful when input/output types depend on each other in mutually exclusive ways. Implementation must satisfy all signatures.
// E: TypeScript matches the first overload that fits. Implementation signature is INVISIBLE to callers — they only see the overloads.
// code:
// Overloads
function pad(value: string, length: number): string;
function pad(value: number, length: number): string;
function pad(value: any, length: number): string {
  return String(value).padStart(length, " ");
}

pad("a", 5);     // ok — string overload
pad(42, 5);      // ok — number overload
// pad(true, 5); // error — no matching overload

// Different return shapes
function get(key: "name"): string;
function get(key: "age"): number;
function get(key: "name" | "age"): string | number {
  return store[key];
}
const name = get("name");   // string
const age = get("age");      // number

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you type higher-order functions (functions that return functions)?
// A: Inner function type appears in the return position. Use generics for reusable HOFs that preserve types of their inputs.
// E: Generics here are essential — without them, you lose type info from input to output.
// code:
// Returns function
function multiplier(factor: number): (n: number) => number {
  return (n) => n * factor;
}
const double = multiplier(2);
double(5);   // 10

// Generic HOF — preserves input type
function memoize<Args extends unknown[], R>(fn: (...args: Args) => R): (...args: Args) => R {
  const cache = new Map<string, R>();
  return (...args) => {
    const key = JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, fn(...args));
    return cache.get(key)!;
  };
}

const mAdd = memoize((a: number, b: number) => a + b);
mAdd(1, 2);   // typed: number

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between method shorthand and property syntax in interfaces?
// A: Functionally equivalent in modern TS. The historical difference: methods are bivariant in their parameters (less strict); property-typed functions are contravariant (stricter, safer). Modern strict mode treats them the same.
// E: Style choice. Most teams use method shorthand for object methods, property syntax for callbacks/handlers.
// code:
interface User {
  greet(name: string): string;            // method shorthand
  format: (input: string) => string;       // property syntax
}

const u: User = {
  greet(name) { return `Hi ${name}`; },
  format: (s) => s.toUpperCase(),
};

// Practical equivalence in strict mode
// Both enforce the same call signature

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you type `this` in a function?
// A: First (fake) parameter named `this`: `function f(this: HTMLElement, e: Event)`. The compiler enforces correct context. Removed at compile time.
// E: Useful for callbacks where `this` is set by the caller (DOM listeners, jQuery, Mocha). For arrow functions, `this` is lexical — no annotation needed.
// code:
interface HTMLElement {}

function onClick(this: HTMLElement, e: Event) {
  this.id;          // typed as HTMLElement
}

// Method preserving `this`
class Counter {
  count = 0;
  increment(this: Counter) { this.count++; }
}

// Detached method (lost binding)
const c = new Counter();
const fn = c.increment;
// fn();   // error: `this` would be undefined

// Arrow methods — `this` lexical, no concern
class Counter2 {
  count = 0;
  increment = () => this.count++;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you type async functions?
// A: An `async` function always returns a `Promise<T>`. Annotate the return as `Promise<T>` (or rely on inference). Inside, returned values are wrapped automatically.
// E: A `void`-returning async function is typed `Promise<void>`. Don't return `Promise<Promise<T>>` — TS unwraps automatically.
// code:
async function fetchUser(id: number): Promise<User> {
  const res = await fetch(`/users/${id}`);
  return res.json();        // already wrapped in Promise
}

// Inferred
async function double(n: number) { return n * 2; }   // Promise<number>

// Multiple awaits
async function loadAll(): Promise<User[]> {
  const ids = await fetchIds();
  const users = await Promise.all(ids.map(fetchUser));
  return users;
}

// async iteration
async function* paginate(): AsyncIterable<User> {
  let next = "/users";
  while (next) {
    const r = await fetch(next).then(r => r.json());
    yield* r.items;
    next = r.next;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is `never` as a return type?
// A: `never` means the function never returns normally — it throws, or loops forever. Useful for assertion functions, exhaustive checks, and panic helpers.
// E: A `never` return tells the compiler "code after this point is unreachable" — enables better narrowing.
// code:
function fail(msg: string): never {
  throw new Error(msg);
}

function infiniteLoop(): never {
  while (true) {}
}

// Exhaustive check
type Shape = { kind: "circle" } | { kind: "square" };

function area(s: Shape) {
  switch (s.kind) {
    case "circle": return 1;
    case "square": return 2;
    default:
      const _: never = s;     // error if Shape gains a new variant
      throw new Error("unhandled");
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you type assertions in functions?
// A: Use a type predicate `x is T` for boolean type guards: `function isString(x: unknown): x is string`. Use `assertion functions` (`asserts x is T`) for throw-on-fail invariants.
// E: Type predicates change a value's narrow type after a successful check. Assertion functions narrow after the call regardless of return.
// code:
// Type predicate
function isString(x: unknown): x is string {
  return typeof x === "string";
}

const v: unknown = "hi";
if (isString(v)) v.toUpperCase();   // narrowed

// Assertion function
function assertString(x: unknown): asserts x is string {
  if (typeof x !== "string") throw new TypeError("expected string");
}

const u: unknown = getValue();
assertString(u);
u.toUpperCase();    // narrowed after call

// Combined: discriminated union narrowing
function isAdmin(u: User): u is User & { role: "admin" } {
  return u.role === "admin";
}
