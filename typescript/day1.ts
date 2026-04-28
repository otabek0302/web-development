// Interview Questions - Answers
// Day 1 (Easy) - Basic Types

// Q: 1. What is TypeScript?
// A: A statically typed superset of JavaScript that compiles to plain JS. Adds type annotations, interfaces, generics, enums, and compile-time error checking — all stripped at runtime.
// E: Catches bugs early, enables IDE autocomplete and refactoring. Runtime is unchanged — TS doesn't make code faster, just safer to write.
// code:
function add(a: number, b: number): number {
  return a + b;
}

add(1, 2);     // OK → 3
// add(1, "2"); // Compile error: Argument of type 'string' is not assignable to 'number'

// $ tsc app.ts → app.js (no types in output)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What are the basic types in TypeScript?
// A: `number`, `string`, `boolean`, `null`, `undefined`, `symbol`, `bigint`, plus `any`, `unknown`, `never`, `void`, `object`. Arrays as `T[]` or `Array<T>`. Tuples as `[T, U]`. Literal types (`"a" | "b"`).
// E: TypeScript's type system mirrors JS's runtime types but adds the union/intersection/literal/utility types layer.
// code:
let n: number = 42;
let s: string = "hi";
let b: boolean = true;
let u: undefined = undefined;
let nu: null = null;

let arr: number[] = [1, 2, 3];
let arr2: Array<number> = [1, 2, 3];
let tuple: [string, number] = ["a", 1];

let literal: "red" | "green" | "blue" = "red";

let big: bigint = 10n;
let sym: symbol = Symbol();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is type inference?
// A: TypeScript infers a type when none is provided. Inferred types are the most precise possible: literals for `const`, widened to base types for `let`.
// E: Trust inference — fewer annotations = cleaner code. Annotate explicitly only when inference is wrong or for public APIs (params, return types).
// code:
const x = 42;          // inferred: 42 (literal)
let y = 42;             // inferred: number
const greet = "hi";    // inferred: "hi" (literal)
let greet2 = "hi";      // inferred: string

const arr = [1, 2, 3]; // inferred: number[]
const obj = { a: 1, b: "x" }; // inferred: { a: number; b: string }

// Function inference
const double = (n: number) => n * 2;   // return type inferred: number

// Don't annotate unless needed
const user: { name: string } = { name: "Alice" };   // ok but verbose
const user2 = { name: "Alice" };                     // same effect

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the difference between `any`, `unknown`, and `never`?
// A: `any` disables type checking entirely (unsafe escape hatch). `unknown` is type-safe — you must narrow before use. `never` represents a value that never exists (e.g., function that always throws or impossible code paths).
// E: Avoid `any`. Use `unknown` for truly unknown values. Use `never` in exhaustive checks to catch unhandled union cases at compile time.
// code:
let a: any = "anything";
a.foo.bar.baz();          // no error, will crash at runtime

let u: unknown = "anything";
// u.foo;                 // error — must narrow
if (typeof u === "string") u.toUpperCase();   // narrowed → ok

function fail(msg: string): never {
  throw new Error(msg);    // returns nothing — never
}

function exhaustive(x: never): never {
  throw new Error("unreachable: " + x);
}

type Shape = { kind: "circle" } | { kind: "square" };
function area(s: Shape) {
  switch (s.kind) {
    case "circle": return 1;
    case "square": return 2;
    default: return exhaustive(s);    // catches unhandled cases
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between `void` and `undefined`?
// A: `void` is a function return type meaning "the caller shouldn't use the return value". `undefined` is the actual value. A `void`-returning function can return undefined, but its return value is meaningless.
// E: Use `void` for functions intended to be called for side effects. Use `undefined` for explicit undefined values.
// code:
function log(msg: string): void {
  console.log(msg);
  // implicit return undefined
}

const result = log("hi");   // type: void — but value is undefined

function maybe(): undefined {
  return undefined;          // explicit undefined
}

// Common gotcha — void allows any return type in callbacks
const arr = [1, 2, 3];
arr.forEach((x: number): void => x);    // OK — return ignored

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you type arrays and tuples?
// A: Array: `T[]` or `Array<T>`. Tuple: fixed-length, typed positions: `[string, number]`. Tuples can have optional/rest elements: `[string, ...number[]]`.
// E: Use tuples for fixed-shape sequences (function args, coordinate pairs). For homogeneous lists, use `T[]`. ReadonlyArray for immutable arrays.
// code:
const a: number[] = [1, 2, 3];
const b: Array<string> = ["x", "y"];

// Tuple
const point: [number, number] = [3, 4];
const named: [string, number] = ["age", 30];

// Optional / rest in tuples
type Args = [string, number?, ...boolean[]];
const ok1: Args = ["a"];
const ok2: Args = ["a", 1];
const ok3: Args = ["a", 1, true, false];

// Readonly
const ro: readonly number[] = [1, 2, 3];
// ro.push(4);   // error

const tup: readonly [string, number] = ["x", 1];

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you type objects?
// A: Inline object types `{ name: string; age: number }`, type aliases `type User = {...}`, or interfaces `interface User {...}`. Use `?` for optional properties, `readonly` for immutable.
// E: Type aliases and interfaces are mostly interchangeable for object shapes. Interfaces are extendable; type aliases are more flexible.
// code:
// Inline
function greet(user: { name: string; age?: number }) {
  return `Hello, ${user.name}`;
}

// Type alias
type User = {
  readonly id: number;
  name: string;
  age?: number;
};

// Interface
interface User2 {
  id: number;
  name: string;
}

// Index signature for dynamic keys
type Dict = { [key: string]: string };
const d: Dict = { foo: "bar", baz: "qux" };

// Record (utility)
type Scores = Record<string, number>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What are type assertions and when should you use them?
// A: `value as Type` (or older `<Type>value`) tells the compiler to treat a value as a specific type. Used when you know more than the compiler can infer.
// E: A type assertion is NOT a runtime cast — it just changes how TS sees the value. Wrong assertions cause runtime errors.
// code:
const el = document.getElementById("x");          // HTMLElement | null
const input = el as HTMLInputElement;              // assert
input.value = "hi";

// Or in TSX, use `as` (angle-bracket clashes with JSX)
const v = someValue as string;

// Double-assert when shapes are unrelated
const x = "hi" as unknown as number;     // bypass safety — be careful

// `as const` — narrow to literal types
const tuple = [1, 2, 3] as const;        // readonly [1, 2, 3]
const config = { mode: "dark" } as const; // { readonly mode: "dark" }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What are literal types?
// A: A type that represents a specific value, not a category. `"red"` is a literal type whose only value is the string `"red"`. Numeric and boolean literals work too. Combined with unions, they make string-enum-like types.
// E: Use string literal unions for finite sets (status, role, direction). Adds compile-time enforcement vs free-form strings.
// code:
type Direction = "up" | "down" | "left" | "right";

function move(d: Direction) { /* ... */ }
move("up");        // OK
// move("UP");     // error

type Status = 200 | 404 | 500;
function statusName(s: Status) {
  switch (s) { case 200: return "OK"; case 404: return "Not Found"; case 500: return "Error"; }
}

// `as const` on objects/arrays to get literal-typed members
const ROLES = ["admin", "editor", "viewer"] as const;
type Role = typeof ROLES[number];   // "admin" | "editor" | "viewer"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the difference between a type alias and a primitive type?
// A: A primitive (`string`, `number`) is built into TypeScript. A type alias `type X = ...` gives a name to ANY type — primitive, object, union, intersection, function. Useful for reuse and documentation.
// E: Type aliases are 100% compile-time — they don't exist at runtime. Use them for clarity in complex codebases.
// code:
type ID = string;                   // alias for string
type UserID = string;               // distinct alias, but same as string
type Pair = [number, number];
type Callback = (err: Error | null, value?: string) => void;
type Status = "active" | "inactive" | "banned";

// They're erased at runtime
function isID(x: unknown): x is ID {
  return typeof x === "string";
}

// Branded types for nominal typing
type Brand<T, B> = T & { __brand: B };
type Email = Brand<string, "Email">;
const e = "a@b.com" as Email;
