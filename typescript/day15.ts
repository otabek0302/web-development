// Interview Questions - Answers
// Day 15 (Medium) - Type Guards & Narrowing

// Q: 1. What is type narrowing?
// A: TypeScript's process of refining a value's type based on runtime checks. After `typeof x === "string"`, TS knows x is a string within the branch.
// E: Narrowing is what makes union types and `unknown` ergonomic. Several built-in narrowing mechanisms; you can also write your own.
// code:
function process(x: string | number) {
  if (typeof x === "string") {
    x.toUpperCase();    // narrowed to string
  } else {
    x.toFixed(2);        // narrowed to number
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are the built-in type guards?
// A: `typeof` (primitives), `instanceof` (classes), equality checks (`x === "literal"`), `in` operator (property existence), truthiness checks, and discriminator equality.
// E: Each narrows the type within the truthy/false branches. TypeScript's control flow analysis tracks these.
// code:
// typeof
function f(x: string | number) {
  if (typeof x === "string") x.length;
}

// instanceof
function g(x: Error | string) {
  if (x instanceof Error) x.stack;
  else x.toUpperCase();
}

// in
type A = { foo: string }; type B = { bar: number };
function h(x: A | B) {
  if ("foo" in x) x.foo;
  else x.bar;
}

// equality (discriminator)
type Shape = { kind: "circle" } | { kind: "square" };
function i(s: Shape) {
  if (s.kind === "circle") {} else {}
}

// truthy
function j(x: string | null) {
  if (x) x.length;     // narrowed to string
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is a type predicate (`x is T`)?
// A: A function whose return type is `param is Type`. When the function returns true, TS narrows the param to Type in the caller's branch. Used for custom type guards.
// E: Be honest in the implementation — a wrong predicate produces silently wrong types.
// code:
function isString(x: unknown): x is string {
  return typeof x === "string";
}

const v: unknown = getValue();
if (isString(v)) v.toUpperCase();   // narrowed

// More complex
function isUser(x: unknown): x is User {
  return typeof x === "object" && x !== null
    && typeof (x as any).id === "number"
    && typeof (x as any).name === "string";
}

// In array filter
const mixed: (string | number)[] = ["a", 1, "b"];
const onlyStrings = mixed.filter((x): x is string => typeof x === "string");
// onlyStrings: string[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is an assertion function?
// A: A function whose return type is `asserts x is Type`. Throws if the assertion fails; on return, TS narrows the variable in the caller's scope.
// E: Useful for invariants — `assert(x !== null)` then x is non-null below. Functions with `asserts` can't return false; only throw or return undefined.
// code:
function assertString(x: unknown): asserts x is string {
  if (typeof x !== "string") throw new TypeError("expected string");
}

const v: unknown = getValue();
assertString(v);
v.toUpperCase();     // narrowed for rest of scope

// Assert non-null
function assertDefined<T>(x: T | undefined | null): asserts x is T {
  if (x == null) throw new Error("required");
}

const u = users.find(u => u.id === 1);
assertDefined(u);
u.name;     // narrowed

// Combined narrowing
function assert(cond: unknown, msg = "assertion failed"): asserts cond {
  if (!cond) throw new Error(msg);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does control flow analysis work?
// A: TS tracks the type of variables through code paths. Narrowing in `if` only applies to that branch. Reassignments and async boundaries can widen back.
// E: Narrowing is "scoped" — each branch gets its own view. After the branch, types may revert. Awaits also reset narrowing in some cases.
// code:
function f(x: string | null) {
  if (x === null) return;
  x.length;      // narrowed — non-null
  // After return, branch ended
}

// Reassignment widens back
function g(x: string | number) {
  if (typeof x === "string") {
    x.toUpperCase();
    x = 42;            // now number
    x.toFixed(2);       // narrowed to number after assignment
  }
}

// Async boundaries
async function h(user: User | null) {
  if (!user) return;
  await something();
  user.name;          // STILL narrowed in modern TS
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you narrow with discriminated unions?
// A: A common literal-typed field acts as the discriminator. Equality check on it narrows to the matching variant. Switch statements work great here.
// E: Best practice for shape modeling. Pair with exhaustive-check `never` for refactor safety.
// code:
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function handle<T>(r: Result<T>) {
  if (r.ok) {
    r.value;     // narrowed to success
  } else {
    r.error;     // narrowed to failure
  }
}

// switch
type Action =
  | { type: "INC" }
  | { type: "DEC" }
  | { type: "SET"; value: number };

function reduce(s: number, a: Action): number {
  switch (a.type) {
    case "INC": return s + 1;
    case "DEC": return s - 1;
    case "SET": return a.value;     // narrowed
    default: const _: never = a; throw new Error("unhandled");
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the `in` operator narrowing?
// A: `"prop" in obj` narrows obj to types that have prop. Useful when types share no discriminator but differ by property presence.
// E: Modern TS sometimes narrows even without explicit guards (when types differ structurally). `in` is most reliable.
// code:
type Cat = { meow(): void };
type Dog = { bark(): void };

function speak(animal: Cat | Dog) {
  if ("meow" in animal) animal.meow();
  else animal.bark();
}

// Combined with discriminated unions when no explicit kind
type A = { foo: string };
type B = { bar: number };
function f(x: A | B) {
  if ("foo" in x) x.foo;
  else x.bar;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you narrow an array's element type?
// A: Use `.filter` with a type predicate. The result array's element type narrows to the predicate's narrowed type.
// E: Important to declare the predicate (`(x): x is T`) — otherwise TS keeps the original element type even though runtime is filtered.
// code:
const mixed: (string | number | null)[] = [1, "a", null, 2, "b"];

// Without predicate — type stays the same
const noNulls = mixed.filter(x => x !== null);
// noNulls: (string | number | null)[] — null still in type!

// With predicate — narrowed
const noNulls2 = mixed.filter((x): x is string | number => x !== null);
// noNulls2: (string | number)[]

// Helper
function notNull<T>(x: T | null | undefined): x is T {
  return x != null;
}
const cleaned = mixed.filter(notNull);   // (string | number)[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the `unknown` type and how do you narrow it?
// A: `unknown` is the type-safe counterpart to `any`. Any value is assignable TO unknown, but you can't do anything with an `unknown` value until you narrow it.
// E: Use `unknown` for truly unknown data (parsed JSON, errors, library outputs). Forces explicit narrowing.
// code:
function process(x: unknown) {
  // x.foo;             // error — unknown
  if (typeof x === "string") x.length;    // narrowed
  if (Array.isArray(x)) x.length;          // narrowed to any[]
  if (x && typeof x === "object" && "name" in x) {
    (x as { name: unknown }).name;         // assert + narrow
  }
}

// catch with unknown (TS 4.4+)
try { /* ... */ }
catch (err) {
  if (err instanceof Error) console.error(err.message);
  // err is `unknown` by default
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you narrow `Error` types in catch blocks?
// A: TS 4.4+ catch params are `unknown` by default. Narrow with `instanceof Error` or duck-typing. Use specific custom error classes for richer narrowing.
// E: Always handle the `not an Error` case (libraries throw strings, plain objects). Use `cause` for wrapping when re-throwing.
// code:
try {
  await operation();
} catch (err) {
  if (err instanceof Error) {
    console.error(err.message, err.stack);
  } else {
    console.error("Non-Error thrown:", String(err));
  }
}

// Custom error classes
class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

try { /* ... */ }
catch (err) {
  if (err instanceof HttpError) {
    err.status;            // narrowed
  } else if (err instanceof Error) {
    err.message;
  }
}

// `cause` for wrapping
try { /* ... */ }
catch (err) {
  throw new Error("higher-level fail", { cause: err });
}
