// Interview Questions - Answers
// Day 7 (Easy) - Union & Literal Types

// Q: 1. What is a union type?
// A: A type that can be one of several types: `string | number | boolean`. The variable holds any value matching ANY of the union members. Operations require narrowing to a specific type.
// E: Use unions to model "or" relationships — multiple valid input shapes, polymorphic returns, optional values (`T | null`).
// code:
type ID = string | number;

let id: ID = 42;
id = "abc";              // also ok

function format(id: ID): string {
  if (typeof id === "string") return id.toUpperCase();
  return id.toFixed(0);
}

// Common: nullable types
type MaybeUser = User | null;

// Multi-shape return
function parse(input: string): number | null {
  const n = Number(input);
  return Number.isNaN(n) ? null : n;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is a literal type?
// A: A type that represents a single specific value: `"red"`, `42`, `true`. Combine with unions for finite-set types like `"asc" | "desc"`.
// E: Literal types add safety — only specific values are accepted. Powerful with `as const` to lock object/array values.
// code:
type Direction = "north" | "south" | "east" | "west";
type Status = 200 | 404 | 500;
type Bool = true | false;   // same as boolean

function go(d: Direction) {}
go("north");
// go("up");   // error

// Numeric literal
function setRetry(count: 0 | 1 | 2 | 3) {}

// Literal in inference
const x = "hi";          // type "hi"
let y = "hi";             // type string

// `as const`
const config = { mode: "dark" } as const;   // mode: "dark"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is a discriminated union?
// A: A union of object types where each variant has a common literal-typed field (the "discriminator", often `kind` or `type`). Enables exhaustive narrowing via switch.
// E: Cornerstone of TypeScript pattern matching. Used for state machines, action types (Redux), shape modeling, async results.
// code:
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number }
  | { kind: "triangle"; base: number; height: number };

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return Math.PI * s.radius ** 2;
    case "square": return s.side ** 2;
    case "triangle": return s.base * s.height / 2;
  }
}

// Redux action
type Action =
  | { type: "INCREMENT" }
  | { type: "DECREMENT" }
  | { type: "SET"; value: number };

function reduce(state: number, action: Action): number {
  switch (action.type) {
    case "INCREMENT": return state + 1;
    case "DECREMENT": return state - 1;
    case "SET": return action.value;     // narrowed to SET
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you narrow union types?
// A: Use type guards: `typeof` (primitives), `instanceof` (classes), `in` (property check), discriminator equality (`x.kind === "circle"`), custom type predicates (`x is T`).
// E: After a successful guard, TypeScript narrows the variable's type within the branch. Outside the branch, the type may widen back.
// code:
// typeof
function f(x: string | number) {
  if (typeof x === "string") x.toUpperCase();
  else x.toFixed(2);
}

// instanceof
function g(e: Error | { message: string }) {
  if (e instanceof Error) e.stack;
  else e.message;
}

// in operator
type A = { foo: string };
type B = { bar: number };
function h(x: A | B) {
  if ("foo" in x) x.foo;     // narrowed to A
  else x.bar;                  // narrowed to B
}

// Custom type guard
function isUser(x: unknown): x is User {
  return typeof x === "object" && x !== null && "id" in x;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is exhaustiveness checking?
// A: Ensuring every variant of a union is handled. Achieved with a `never` case in switch defaults — TypeScript errors if a new variant is added but not handled.
// E: Refactor-safe: adding a new union member surfaces all the places needing updates. Indispensable for maintainable polymorphic logic.
// code:
type Shape =
  | { kind: "circle"; radius: number }
  | { kind: "square"; side: number };

function exhaustive(x: never): never {
  throw new Error("unreachable: " + JSON.stringify(x));
}

function area(s: Shape): number {
  switch (s.kind) {
    case "circle": return s.radius * s.radius * Math.PI;
    case "square": return s.side * s.side;
    default: return exhaustive(s);
  }
}

// Add new variant: type Shape = ... | { kind: "triangle"; ... };
// → switch's default now errors: "Argument of type ... is not assignable to never"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between `string | undefined` and `string?`?
// A: `string | undefined` is a regular union. `?` on object properties or function params makes them optional — they can be missing entirely (the key may not exist; the arg may not be passed).
// E: `?` and `| undefined` are subtly different in object property contexts. `?` is more permissive. Use `?` for "may not be supplied".
// code:
// Object property
type A = { name?: string };           // name may be missing
type B = { name: string | undefined }; // name must exist; can be undefined

const a1: A = {};                      // ok
const a2: A = { name: undefined };     // ok
const b1: B = { name: undefined };     // ok
// const b2: B = {};                   // error — name missing

// Function param
function f(x?: number) {}              // can omit
function g(x: number | undefined) {}   // must pass (can be undefined)

f();              // ok
// g();           // error
g(undefined);     // ok

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you combine union types?
// A: Unions of unions automatically flatten: `(A | B) | C` is `A | B | C`. Intersections distribute over unions: `(A | B) & C` becomes `(A & C) | (B & C)`.
// E: Useful for building larger types from smaller pieces. Conditional types operate on each union member individually (distributive conditional types).
// code:
type Animal = "cat" | "dog";
type Bird = "sparrow" | "eagle";

type Pet = Animal | Bird;       // "cat" | "dog" | "sparrow" | "eagle"

// Intersection over union — distributes
type WithName = { name: string };
type Tagged<T> = T & WithName;

type TaggedPet = Tagged<{ kind: "cat" } | { kind: "dog" }>;
// = ({kind:"cat"} & {name:string}) | ({kind:"dog"} & {name:string})

// Combined APIs
type EventInput = { sync: () => void } | { async: () => Promise<void> };
type Event = EventInput & { id: string };

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you type a tagged union for Redux-style actions?
// A: Each action type is an object with a `type` literal field and any payload. Union them. Reducers switch on `type` for exhaustive handling.
// E: Modern Redux Toolkit uses `createSlice` to generate this; under the hood it's still discriminated unions.
// code:
type Action =
  | { type: "user/login"; payload: { email: string; password: string } }
  | { type: "user/logout" }
  | { type: "user/update"; payload: Partial<User> };

type State = { user: User | null };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "user/login":
      return { ...state, user: login(action.payload) };
    case "user/logout":
      return { ...state, user: null };
    case "user/update":
      return { ...state, user: { ...state.user!, ...action.payload } };
  }
}

// Modern: Redux Toolkit
// const slice = createSlice({ name: "user", initialState, reducers: { login, logout, update } });
// slice.actions.login({ email, password });   // typed for free

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the never type and how does it relate to unions?
// A: `never` is the empty set — no value inhabits it. In a union, `never` is absorbed: `A | never` = `A`. Useful for filtering union members and signaling unreachable code.
// E: A function returning `never` doesn't return normally (throws/loops). `never` in a switch default catches unhandled variants.
// code:
type T1 = string | never;          // string
type T2 = never;                    // never
type T3 = "a" | "b" | never;        // "a" | "b"

// Filter union via conditional
type NonNullable<T> = T extends null | undefined ? never : T;
type X = NonNullable<string | null | undefined>;   // string

// Exhaustive check
function exhaustive(x: never): never { throw new Error(); }

// Function returning never
function fail(msg: string): never { throw new Error(msg); }
function loop(): never { while (true) {} }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. Can you have a union of object types with different keys?
// A: Yes — the result is a type where only COMMON properties are accessible without narrowing. Property-specific access requires a discriminator or `in` guard.
// E: Different shapes without a common discriminator are awkward to use. Always prefer adding a `kind`/`type` field for clear narrowing.
// code:
type A = { x: number; y: string };
type B = { x: number; z: boolean };

type AB = A | B;

const v: AB = getValue();
v.x;                    // ok — common
// v.y;                 // error — only on A
// v.z;                 // error — only on B

if ("y" in v) v.y;       // narrowed to A
if ("z" in v) v.z;       // narrowed to B

// Better — add discriminator
type C = { kind: "a"; y: string };
type D = { kind: "b"; z: boolean };
function f(x: C | D) {
  switch (x.kind) {
    case "a": x.y; break;
    case "b": x.z; break;
  }
}
