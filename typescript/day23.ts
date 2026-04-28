// Interview Questions - Answers
// Day 23 (Hard) - Recursive Types

// Q: 1. What is a recursive type in TypeScript?
// A: A type that references itself in its own definition. Used to model trees, linked lists, and JSON. TypeScript supports controlled recursion in type aliases since version 3.7.
// E: Recursion depth has limits (~50 levels for conditionals, deeper for direct references). Engine bails out on infinite/runaway types.
// code:
// JSON value — classic recursion
type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

const v: JsonValue = {
  name: "Alice",
  age: 30,
  tags: ["admin", "active"],
  meta: { last: null },
};

// Tree
type Tree<T> = { value: T; children: Tree<T>[] };

const root: Tree<number> = {
  value: 1,
  children: [
    { value: 2, children: [] },
    { value: 3, children: [{ value: 4, children: [] }] },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you write a `DeepPartial<T>` recursive utility?
// A: Mapped type that makes properties optional. If the value is an object, recurse; otherwise leave as-is.
// E: Watch out for arrays, functions, dates — special-case as needed. The naive version applies DeepPartial to function parameters too.
// code:
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object
    ? T[K] extends Function | Date | RegExp
      ? T[K]
      : DeepPartial<T[K]>
    : T[K];
};

type Settings = {
  theme: { mode: "dark" | "light"; accent: string };
  notifications: { email: boolean; sms: boolean };
};

type Patch = DeepPartial<Settings>;

const p: Patch = {
  theme: { mode: "dark" },     // accent omitted — ok
};

// Without special-casing
type Naive<T> = { [K in keyof T]?: T[K] extends object ? Naive<T[K]> : T[K] };

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you write a `DeepReadonly<T>` recursive utility?
// A: Same idea — mapped type with `readonly`, recursing into nested objects. Special-case arrays, Maps, Sets to use their readonly versions.
// E: For perfectionism, handle Date, RegExp, Function. Most apps tolerate the naive version.
// code:
type DeepReadonly<T> =
  T extends Function ? T :
  T extends ReadonlyArray<infer U> ? ReadonlyArray<DeepReadonly<U>> :
  T extends Map<infer K, infer V> ? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>> :
  T extends Set<infer U> ? ReadonlySet<DeepReadonly<U>> :
  T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } :
  T;

type State = {
  user: { name: string; tags: string[] };
  meta: Map<string, number>;
};

type Locked = DeepReadonly<State>;
// All nested fields are readonly; arrays are ReadonlyArray, etc.

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you build a recursive path type for nested object keys?
// A: Use template literal types and conditional recursion. Walk into nested objects, building dot-separated key paths.
// E: Watch recursion depth. For very deep structures, may bail or slow compilation.
// code:
type Path<T, K extends keyof T = keyof T> =
  K extends string
    ? T[K] extends object
      ? `${K}` | `${K}.${Path<T[K]>}`
      : `${K}`
    : never;

type Data = {
  user: {
    profile: { name: string; age: number };
    settings: { theme: string };
  };
  count: number;
};

type AllPaths = Path<Data>;
// "user" | "user.profile" | "user.profile.name" | "user.profile.age" |
// "user.settings" | "user.settings.theme" | "count"

// Type-safe get
function get<T, P extends Path<T>>(obj: T, path: P): unknown { /* ... */ return null; }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you "flatten" a nested object type?
// A: Recursive mapped type that rewrites each leaf key as a dot-path. Useful for deriving form-field names or generating typed APIs.
// E: A common type-level transform but tricky to get right with arrays, optional, and union types.
// code:
type Flatten<T, Prefix extends string = ""> = {
  [K in keyof T as T[K] extends object
    ? `${Prefix}${string & K}.${string & keyof Flatten<T[K]>}`
    : `${Prefix}${string & K}`]: T[K] extends object ? never : T[K];
};

// Simplified working version
type Leaves<T, Prefix extends string = ""> =
  T extends object
    ? { [K in keyof T]: Leaves<T[K], `${Prefix}${string & K}.`> }[keyof T]
    : Prefix extends `${infer P}.` ? P : Prefix;

// Usage examples — can hit limits on complex types
type Data = { user: { name: string; age: number } };
// type Leafs = Leaves<Data>;
// "user.name" | "user.age"

// Practical alternative — type-fest or tree-shaking utility libs

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you write a type-level array reverse?
// A: Recursive conditional type that takes the head off and pushes to the result. Bounded by recursion depth.
// E: Works for moderate-sized tuples. For longer, hit limits. Great for understanding tuple manipulation.
// code:
type Reverse<T extends unknown[]> =
  T extends [infer F, ...infer Rest]
    ? [...Reverse<Rest>, F]
    : [];

type R = Reverse<[1, 2, 3, 4]>;     // [4, 3, 2, 1]

// String reverse
type ReverseString<S extends string> =
  S extends `${infer F}${infer Rest}` ? `${ReverseString<Rest>}${F}` : "";

type RS = ReverseString<"hello">;    // "olleh"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you write a type-level length function?
// A: Use a tuple's `["length"]` property — TypeScript provides this directly on tuple types.
// E: For type-level number ops, build with tuples — TS doesn't have type-level arithmetic, but tuple lengths approximate small numbers.
// code:
type Length<T extends unknown[]> = T["length"];

type L = Length<[1, 2, 3]>;         // 3
type L2 = Length<["a", "b"]>;        // 2
type L3 = Length<[]>;                 // 0

// String length (recursive, slower)
type StringLength<S extends string, A extends unknown[] = []> =
  S extends `${infer _}${infer Rest}`
    ? StringLength<Rest, [...A, unknown]>
    : A["length"];

type SL = StringLength<"hello">;    // 5

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What are the recursion limits in TypeScript?
// A: Type instantiation depth limit ~50 for conditional types, ~5000 for recursive type aliases (in TS 4.1+). Going beyond bails with "Type instantiation is excessively deep" error.
// E: Strategies to avoid: tail recursion (single recursive call last), tuple-based iteration, and aliasing intermediate results to cache them.
// code:
// Bad — non-tail recursion
type BadRepeat<T, N, A extends T[] = []> =
  A["length"] extends N ? A : [T, ...BadRepeat<T, N, [...A, T]>];

// Good — tail recursion (single call at end)
type Repeat<T, N, A extends T[] = []> =
  A["length"] extends N ? A : Repeat<T, N, [...A, T]>;

type R = Repeat<"x", 5>;            // ["x","x","x","x","x"]

// Use generics to break recursion
// type DeepThing<T, Depth extends number = 0> = ...

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you define a Linked List type?
// A: Self-referential type with a value and an optional `next` of the same type. Useful for trees, graphs, and ordered collections.
// E: Type-level recursion is constrained; runtime linked lists can be deeper.
// code:
type LinkedList<T> = {
  value: T;
  next: LinkedList<T> | null;
};

const list: LinkedList<number> = {
  value: 1,
  next: { value: 2, next: { value: 3, next: null } },
};

// Or generic class
class Node<T> {
  constructor(public value: T, public next: Node<T> | null = null) {}
}

// Tree
type TreeNode<T> = {
  value: T;
  children: TreeNode<T>[];
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you debug excessively-deep recursion errors?
// A: (1) Add base case earlier. (2) Convert to tail recursion. (3) Use type alias caching. (4) Reduce the input size at the call site. (5) Set `noImplicitAny: false` temporarily to isolate.
// E: Type instantiation budget is shared per file. Heavy types early can starve later ones. Profile with `tsc --extendedDiagnostics`.
// code:
// Common cause — non-tail recursion
type BadFlatten<T> = T extends (infer U)[]
  ? U extends unknown[]
    ? BadFlatten<U>      // recursive call
    : U
  : T;
// usually ok, but can blow up on edge cases

// Add depth limit
type Flatten<T, Depth extends number = 5> =
  Depth extends 0 ? T :
  T extends (infer U)[]
    ? U extends unknown[]
      ? Flatten<U, /* dec depth */ Subtract<Depth, 1>>
      : U
    : T;

// Cache types
type Step1 = ComplexType<Args>;
type Step2 = AnotherComplex<Step1>;     // each cached, faster

// Profile
// $ tsc --extendedDiagnostics
// Look at "Types instantiated" and "Total time"
