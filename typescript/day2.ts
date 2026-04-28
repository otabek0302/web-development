// Interview Questions - Answers
// Day 2 (Easy) - Type Annotations & Inference

// Q: 1. When should you annotate types vs let TypeScript infer them?
// A: Annotate at API boundaries — function parameters, exported functions' return types, public class members. Let TS infer everything else (local variables, internal returns, simple expressions).
// E: Over-annotation is noise. Trust inference for simple cases. Annotate when inference is wrong or when a contract should be enforced.
// code:
// Annotate parameters (always — required at boundaries)
function greet(name: string) { return `hi, ${name}`; }

// Inferred return type — fine for internal functions
function double(n: number) { return n * 2; }   // return: number

// Annotate exported function return types — stable contract
export function getUser(id: number): User | null { /* ... */ }

// Don't annotate locals
const x = 42;             // ok
const x: number = 42;      // unnecessary

// Annotate when inference is wrong
const arr: string[] = [];   // otherwise inferred as never[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between `let x: number = 5` and `const x = 5` in inference?
// A: `let` widens literals to base type; `const` keeps the literal. So `let x = 5` is `number`; `const x = 5` is `5`. Mutability affects what types make sense.
// E: This is why function args inferred from `const` config objects are often more useful — you keep precise literal types.
// code:
let a = 5;          // number (widened)
const b = 5;        // 5 (literal preserved)

let c = "hi";       // string
const d = "hi";     // "hi"

// In objects
const obj = { mode: "dark" };           // { mode: string }
const obj2 = { mode: "dark" } as const; // { readonly mode: "dark" }

function f(mode: "dark" | "light") {}
f(obj.mode);         // error — string not assignable
f(obj2.mode);        // ok

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is contextual typing?
// A: TypeScript infers types from the surrounding context. E.g., a callback's parameters are inferred from the function signature it's passed to.
// E: Lets you write callbacks without re-typing their args. Works for object literals matching a type, JSX props, and many other places.
// code:
const arr = [1, 2, 3];
arr.map((n) => n * 2);   // n: number — inferred from Array<number>.map

window.addEventListener("click", (e) => {
  e.clientX;             // e: MouseEvent — inferred from event name
});

// Object literal inference
type User = { name: string; age: number };
const u: User = { name: "Alice", age: 30 };   // u: User exactly

// Returning function — return type inferred from usage
const fns: Array<(n: number) => string> = [
  (n) => String(n),       // n: number, return: string — both inferred
];

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is type widening and narrowing?
// A: Widening: TS makes a type broader so it's reusable (e.g., string literal → string for `let`). Narrowing: TS makes a type more specific based on runtime checks (typeof, instanceof, equality).
// E: Use type guards to narrow. Use `as const` to prevent widening when literal types are useful.
// code:
let x = "red";           // widened to string
const y = "red";         // not widened — "red" literal

// Narrowing
function area(s: string | number) {
  if (typeof s === "string") return s.length;  // narrowed to string
  return s * s;                                  // narrowed to number
}

function handle(e: Error | { message: string }) {
  if (e instanceof Error) e.stack;               // narrowed to Error
  else e.message;                                 // narrowed to other
}

// `as const` prevents widening
const config = { mode: "dark" } as const;        // { readonly mode: "dark" }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between `string` and `String`?
// A: `string` is the primitive type. `String` is the constructor function/object wrapper class. Almost always use lowercase `string`. Same goes for `number`/`Number`, `boolean`/`Boolean`.
// E: `String` instances are objects, not primitives — `typeof new String("x") === "object"`. Confusing and rarely useful.
// code:
let a: string = "hi";
let b: String = "hi";   // legal but unusual

// Differences
typeof a;               // "string"
typeof new String("x"); // "object"

a === a;                 // true (primitive)
new String("x") === new String("x");   // false (different objects)

// ESLint usually warns against capital-S types

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How does function parameter inference work?
// A: When passing a function as an argument, TS uses the expected signature to infer parameter types. When defining a standalone function, params must be annotated (or default to `any` with `noImplicitAny: false`).
// E: Always run `tsc` with `strict: true` (which enables `noImplicitAny`). Forces explicit param types where inference can't help.
// code:
const arr: number[] = [1, 2, 3];
arr.map(n => n * 2);    // n: number — inferred

// Standalone — no context, must annotate
function greet(name) { /* error in strict mode */ }
function greet(name: string) { /* ok */ }

// Generic inference
function identity<T>(x: T): T { return x; }
identity(42);            // T = number
identity("hi");          // T = string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between `Object`, `object`, and `{}`?
// A: `Object` is the JS Object class (allows almost anything). `object` is any non-primitive (excludes string, number, etc.). `{}` is an "empty object" — confusingly assignable from any non-null/undefined value.
// E: All three are mostly footguns. Prefer specific types or `Record<string, unknown>` for "some object". `unknown` for "any value".
// code:
function f1(x: Object) {}          // permissive — almost anything
function f2(x: object) {}           // any non-primitive
function f3(x: {}) {}               // any non-null/undefined!

f3("hello");        // ok — string is not null
f3(42);              // ok
f3(null);            // error
f3(undefined);       // error

// Better
function f4(x: Record<string, unknown>) {}    // truly an object map
function f5(x: unknown) {}                     // explicitly unknown

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the `Function` type and why avoid it?
// A: `Function` is the broad type covering all JS functions. It allows any number of args of any type and returns `any` — losing type safety. Use specific signatures instead.
// E: For "some function" use `(...args: any[]) => any` or a generic. For known signatures, use a typed function type.
// code:
// Bad
function exec(fn: Function) {
  fn(1, 2, 3);
  fn();         // both ok — Function loses safety
}

// Good — specific
function exec2(fn: (a: number, b: number) => number) {
  return fn(1, 2);
}

// Generic
function map<T, U>(arr: T[], fn: (x: T) => U): U[] {
  return arr.map(fn);
}

// Type alias for callbacks
type Callback = (err: Error | null, value?: string) => void;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is `noImplicitAny` and why enable it?
// A: A `tsconfig` strict-mode flag that errors when a value would be implicitly `any` (parameters without annotations, untyped objects, etc.). Forces you to think about types.
// E: Enabled by `strict: true`. Catches bugs where you forgot to type something. Always on for new projects.
// code:
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,             // enables noImplicitAny + others
  }
}

// Without strict
function f(x) { return x.toUpperCase(); }   // x: any — runtime crashes if not string

// With strict
function f(x: string) { return x.toUpperCase(); }   // safer

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you type a function that returns multiple types?
// A: Use a union return type. Callers must narrow before using. Or use overloads for distinct argument-driven behaviors.
// E: Prefer narrow return types over `any`. Overloads document mutually exclusive forms; unions document one return that's "either-or".
// code:
// Union return
function parse(input: string): number | null {
  const n = Number(input);
  return Number.isNaN(n) ? null : n;
}

const r = parse("42");
if (r !== null) r.toFixed(2);     // narrowed

// Discriminated union
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function safeParse(s: string): Result<number> {
  const n = Number(s);
  return Number.isNaN(n) ? { ok: false, error: "NaN" } : { ok: true, value: n };
}

// Overloads
function pad(value: string, len: number): string;
function pad(value: number, len: number): string;
function pad(value: any, len: number): string {
  return String(value).padStart(len, " ");
}
