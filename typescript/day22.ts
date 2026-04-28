// Interview Questions - Answers
// Day 22 (Hard) - infer Keyword

// Q: 1. What is `infer` in TypeScript?
// A: A keyword used inside conditional types' `extends` clauses to declare a type variable that captures (infers) a specific position. Essential for type-level pattern matching.
// E: All "extract" utility types use `infer`. Without it, you can only check shapes, not extract their parts.
// code:
// Extract array element type
type ElementOf<T> = T extends (infer E)[] ? E : never;
type A = ElementOf<number[]>;        // number
type B = ElementOf<string[]>;         // string
type C = ElementOf<boolean>;          // never (not an array)

// Extract Promise resolved type
type Resolved<T> = T extends Promise<infer R> ? R : T;
type D = Resolved<Promise<User>>;     // User

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you extract function parameters with `infer`?
// A: `T extends (...args: infer P) => any ? P : never`. The rest parameter binds to the parameter tuple. Equivalent to the built-in `Parameters<T>`.
// E: Useful for forwarding signatures and building wrappers that accept any function's args.
// code:
type MyParameters<T> = T extends (...args: infer P) => any ? P : never;

function greet(name: string, age: number) { return `${name} is ${age}`; }

type Args = MyParameters<typeof greet>;       // [name: string, age: number]

// Forwarder
function logCall<F extends (...args: any[]) => any>(fn: F) {
  return (...args: Parameters<F>): ReturnType<F> => {
    console.log(fn.name, args);
    return fn(...args);
  };
}

const logged = logCall(greet);
logged("Alice", 30);              // typed correctly

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you extract a function's return type?
// A: `T extends (...args: any[]) => infer R ? R : never`. Built-in `ReturnType<T>` does this.
// E: Combined with `Awaited<T>` for async functions to extract the resolved value.
// code:
type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never;

function fetchUser(id: number): { id: number; name: string } {
  return { id, name: "x" };
}

type User = MyReturnType<typeof fetchUser>;     // { id: number; name: string }

// Async — use Awaited
async function loadUser() { return { id: 1 }; }
type AsyncUser = Awaited<ReturnType<typeof loadUser>>;
// = { id: number }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you extract specific tuple elements?
// A: Use `infer` with patterns like `[infer First, ...any[]]` or `[any, infer Second, ...any[]]` for positional extraction. Variadic patterns extract from any position.
// E: Useful for typed pipes, function composition, and tuple manipulation utilities.
// code:
type Head<T extends unknown[]> = T extends [infer H, ...any[]] ? H : never;
type Tail<T extends unknown[]> = T extends [any, ...infer Rest] ? Rest : never;
type Last<T extends unknown[]> = T extends [...any[], infer L] ? L : never;

type T = [string, number, boolean];
type H = Head<T>;        // string
type Ta = Tail<T>;        // [number, boolean]
type La = Last<T>;        // boolean

// First N
type Take<T extends unknown[], N extends number, A extends unknown[] = []> =
  A["length"] extends N ? A :
  T extends [infer F, ...infer R] ? Take<R, N, [...A, F]> : A;

type First2 = Take<[1, 2, 3, 4], 2>;     // [1, 2]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does `infer` work with constraints?
// A: TS 4.7+ allows constrained inference: `T extends { x: infer X extends string } ? X : never`. The captured type must extend the constraint.
// E: Useful for narrowing inferred types on the spot — e.g., "infer a string subtype, not just any type".
// code:
// Constrained infer (TS 4.7+)
type FirstStringChar<S> =
  S extends `${infer F extends string}${string}` ? F : never;

type C = FirstStringChar<"hello">;       // "h"

// Without constraint — would have been broader
type FirstChar<S> = S extends `${infer F}${string}` ? F : never;
type C2 = FirstChar<"hello">;             // "h" (still works in this case)

// More useful — constrain to known set
type IsKnownLength<S> =
  S extends { length: infer L extends number } ? L : never;

type L = IsKnownLength<{ length: 5 }>;    // 5

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you "infer" multiple types at once?
// A: Place multiple `infer` keywords in the same conditional. They all bind in the same step. Useful when extracting both args and return, or multiple tuple positions.
// E: Each `infer` binds independently. Order matters in some patterns (last-match wins for some shapes).
// code:
// Extract both
type SplitFn<F> =
  F extends (...args: infer A) => infer R
    ? { args: A; ret: R }
    : never;

type S = SplitFn<(a: number, b: string) => boolean>;
// { args: [a: number, b: string]; ret: boolean }

// First and last of tuple
type FirstAndLast<T extends unknown[]> =
  T extends [infer F, ...any[], infer L]
    ? [F, L]
    : never;

type FL = FirstAndLast<[1, 2, 3, 4]>;    // [1, 4]

// Object key + value
type Entries<T> = {
  [K in keyof T]: [K, T[K]];
}[keyof T];
// effectively returns key+value pairs

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between `infer` and a generic parameter?
// A: A generic param is supplied by the caller. `infer` captures a type from a structural match within a conditional type. They serve different purposes.
// E: Use `infer` to extract type info from a known shape. Use generic params when the caller chooses the type.
// code:
// Generic — caller supplies T
function identity<T>(x: T): T { return x; }
identity<number>(42);

// infer — extract from caller-supplied type
type ArgOf<F> = F extends (x: infer A) => any ? A : never;
type Arg = ArgOf<(n: number) => boolean>;     // number — extracted from F

// Sometimes both
function wrap<F extends (...args: any[]) => any>(fn: F) {
  return function (...args: Parameters<F>): ReturnType<F> {
    // Parameters/ReturnType use infer internally
    return fn(...args);
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you flatten a nested array type with `infer`?
// A: Recursive conditional type that uses `infer` to peel one level of array, then recurses on the result.
// E: Demonstrates the power of `infer` + recursion. TS limits recursion depth — works for reasonable shapes.
// code:
type Flatten<T> = T extends (infer U)[]
  ? U extends unknown[]
    ? Flatten<U>
    : U
  : T;

type N = Flatten<number>;                       // number
type A = Flatten<number[]>;                     // number
type B = Flatten<number[][]>;                   // number
type C = Flatten<number[][][]>;                 // number
type D = Flatten<(number | string)[][]>;        // number | string

// One-level flatten (built-in for arrays at runtime)
type FlattenOne<T> = T extends (infer U)[]
  ? U extends unknown[]
    ? U[number]
    : U
  : T;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you implement `Awaited<T>` from scratch?
// A: Recursive conditional that unwraps Promise<U> repeatedly until U is not a Promise.
// E: Built-in since TS 4.5. Models the type you'd get from `await`-ing a value (handles `Promise<Promise<...>>` chains).
// code:
type MyAwaited<T> =
  T extends null | undefined ? T :
  T extends object & { then(onfulfilled: infer F, ...args: any): any }
    ? F extends ((value: infer V, ...args: any) => any) ? MyAwaited<V> : never
    : T;

type A = MyAwaited<Promise<number>>;             // number
type B = MyAwaited<Promise<Promise<string>>>;    // string
type C = MyAwaited<{ then(): void }>;             // never (no value)

// Actual Awaited (built-in)
type D = Awaited<Promise<Promise<{ user: User }>>>;   // { user: User }

// Useful for typed wrappers
async function loadAll<T>(items: T[]): Promise<Awaited<T>[]> {
  return Promise.all(items as any);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are common mistakes when using `infer`?
// A: (1) Forgetting `extends` — `infer` only works in conditional types. (2) Using `infer` outside `extends` clause. (3) Distribution over unions when not desired (wrap in tuple). (4) Hitting recursion limits with deep types.
// E: When `infer` doesn't work, check: is it inside a conditional? Are unions distributing? Is the recursion bounded?
// code:
// Wrong — infer outside conditional
// type X<T> = infer R;       // error

// Wrong — distributive when you want non-distributive
type Single<T> = T extends infer U ? U : never;     // distributes!
type X = Single<string | number>;     // string | number — each handled separately

// Non-distributive
type Whole<T> = [T] extends [infer U] ? U : never;
type Y = Whole<string | number>;       // string | number — but treated as one

// Recursion limit
type Repeat<T, N, A extends T[] = []> =
  A["length"] extends N ? A : Repeat<T, N, [...A, T]>;
// type R = Repeat<"x", 100>;          // hits limit (~50)

// Solution — bound recursion or use iterative type-level helpers
