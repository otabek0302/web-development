// Interview Questions - Answers
// Day 14 (Medium) - Conditional Types

// Q: 1. What is a conditional type?
// A: A type expression of the form `T extends U ? X : Y`. If T is assignable to U, resolves to X; otherwise Y. The type-level equivalent of a ternary.
// E: Backbone of advanced types — used to filter unions, extract type info, transform shapes conditionally.
// code:
type IsString<T> = T extends string ? true : false;

type A = IsString<"hi">;       // true
type B = IsString<42>;          // false
type C = IsString<string | number>;   // boolean (distributed!)

// Filter union
type NonNull<T> = T extends null | undefined ? never : T;
type X = NonNull<string | null | undefined>;   // string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is distributive behavior in conditional types?
// A: When the checked type is a "naked" generic (`T extends ...`) and T is a union, the conditional distributes over each union member. Wrap in tuple `[T] extends [U]` to disable.
// E: This is what makes `NonNullable`, `Exclude`, `Extract` work — they apply to each union member separately.
// code:
type ToArray<T> = T extends any ? T[] : never;

// Distributed
type A = ToArray<string | number>;
// applies per member: string[] | number[]

// Non-distributed (wrapped)
type ToArray2<T> = [T] extends [any] ? T[] : never;
type B = ToArray2<string | number>;
// = (string | number)[]

// Common pitfall — wanting non-distribution
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How does `infer` work in conditional types?
// A: `infer X` declares a type variable inside the `extends` clause. TypeScript binds X to the matching position. Used to extract types from generics, function returns, and tuples.
// E: The most powerful conditional-type feature. Every `ReturnType`, `Parameters`, etc. uses it.
// code:
// Extract Promise's resolved value
type UnPromise<T> = T extends Promise<infer U> ? U : T;
type A = UnPromise<Promise<string>>;        // string
type B = UnPromise<number>;                  // number

// Extract function's args and return
type Ret<F> = F extends (...args: any) => infer R ? R : never;
type Args<F> = F extends (...args: infer A) => any ? A : never;

function f(a: string, b: number): boolean { return true; }
type R = Ret<typeof f>;       // boolean
type A2 = Args<typeof f>;      // [string, number]

// First element of tuple
type Head<T> = T extends [infer H, ...any[]] ? H : never;
type H = Head<[1, 2, 3]>;      // 1

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you write a type that extracts the type of a Promise?
// A: `T extends Promise<infer U> ? U : never`. For nested Promises, use the built-in `Awaited<T>` (recursive).
// E: Built-in `Awaited<T>` (TS 4.5+) handles nested Promises and PromiseLike objects.
// code:
// Single level
type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;
type A = UnwrapPromise<Promise<number>>;   // number
type B = UnwrapPromise<Promise<Promise<string>>>;   // Promise<string> (only one level)

// Recursive (built-in: Awaited)
type DeepUnwrap<T> = T extends Promise<infer U> ? DeepUnwrap<U> : T;
type C = DeepUnwrap<Promise<Promise<string>>>;     // string

// Awaited
type D = Awaited<Promise<Promise<string>>>;        // string

// Async function return
async function loadUser() { return { id: 1 }; }
type User = Awaited<ReturnType<typeof loadUser>>;   // { id: number }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Exclude<T, U>` and how is it implemented?
// A: Removes from T's union any type assignable to U. Implemented as: `T extends U ? never : T` — distributes per union member.
// E: One of the cleanest examples of distributive conditional types. The complementary `Extract<T, U>` keeps assignable members.
// code:
// Built-in
type Exclude<T, U> = T extends U ? never : T;
type Extract<T, U> = T extends U ? T : never;

type A = Exclude<"a" | "b" | "c", "a">;   // "b" | "c"
type B = Extract<"a" | "b" | "c", "a" | "b">;   // "a" | "b"

// Filter discriminated union
type Action = { type: "INC" } | { type: "DEC" } | { type: "SET"; v: number };
type SetAction = Extract<Action, { type: "SET" }>;
// = { type: "SET"; v: number }

type NonSetActions = Exclude<Action, { type: "SET" }>;

// Remove null/undefined
type NonNullable<T> = T extends null | undefined ? never : T;
type C = NonNullable<string | null>;     // string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you implement `ReturnType<T>` from scratch?
// A: `T extends (...args: any[]) => infer R ? R : never`. The conditional with `infer R` extracts the return type.
// E: Built-in. Useful to derive types from existing function signatures without duplication.
// code:
type MyReturnType<F> = F extends (...args: any[]) => infer R ? R : never;

function fetchUser(id: number) { return { id, name: "Alice" }; }

type User = MyReturnType<typeof fetchUser>;
// = { id: number; name: string }

// Built-in
type User2 = ReturnType<typeof fetchUser>;

// Async function — wrap with Awaited for resolved type
async function asyncFetch() { return { id: 1 }; }
type Async = Awaited<ReturnType<typeof asyncFetch>>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle "if/else if/else" at the type level?
// A: Chain conditional types. Each `extends ? ... : ...` is one branch. Falls through to the next on mismatch.
// E: Readability suffers with deep chains. Sometimes a lookup type (`{ [K in keyof Map]: ... }[K]`) is clearer.
// code:
type TypeName<T> =
  T extends string ? "string" :
  T extends number ? "number" :
  T extends boolean ? "boolean" :
  T extends Function ? "function" :
  "object";

type A = TypeName<"hi">;      // "string"
type B = TypeName<42>;         // "number"
type C = TypeName<() => void>; // "function"
type D = TypeName<{}>;          // "object"

// Lookup-style (alternative to deep chain)
type Lookup = { string: "S"; number: "N"; boolean: "B" };
type L<T extends keyof Lookup> = Lookup[T];
type LR = L<"number">;          // "N"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is `Parameters<T>` and how does it work?
// A: Extracts a tuple of parameter types from a function type. `T extends (...args: infer A) => any ? A : never`. The `infer A` binds to the rest tuple of params.
// E: Useful for deriving wrapper signatures, decorators, and forwarding types.
// code:
type MyParameters<F> = F extends (...args: infer A) => any ? A : never;

function f(name: string, age: number, opts?: { admin: boolean }) {}

type Args = MyParameters<typeof f>;
// = [name: string, age: number, opts?: { admin: boolean }]

// Forwarding wrapper
function logCall<F extends (...args: any[]) => any>(fn: F) {
  return (...args: Parameters<F>): ReturnType<F> => {
    console.log(args);
    return fn(...args);
  };
}

const wrapped = logCall(f);
wrapped("Alice", 30);    // typed correctly

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you create a "is one of" type check?
// A: Distribute over a union. Use `T extends U ? true : false` or build complex predicates by combining `extends`.
// E: Useful for compile-time exhaustiveness, structural validations, and type guards.
// code:
type IsString<T> = T extends string ? true : false;
type IsArray<T> = T extends any[] ? true : false;
type IsFunction<T> = T extends (...args: any[]) => any ? true : false;

type A = IsString<"x">;        // true
type B = IsArray<number[]>;    // true
type C = IsFunction<() => 0>;  // true

// "extends one of these"
type IsPrimitive<T> = T extends string | number | boolean | null | undefined ? true : false;
type D = IsPrimitive<"hi">;    // true
type E = IsPrimitive<{}>;       // false

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you make a conditional type non-distributive?
// A: Wrap the checked type in a tuple: `[T] extends [U] ? X : Y`. Tuples don't distribute; the union is checked as a whole.
// E: Standard trick when you want "is the entire union assignable to U", not "for each member".
// code:
// Distributive — check each member
type IsString<T> = T extends string ? true : false;
type A = IsString<string | number>;    // boolean (each: true | false)

// Non-distributive — check whole
type IsAllString<T> = [T] extends [string] ? true : false;
type B = IsAllString<string | number>;  // false (union has number)
type C = IsAllString<string>;            // true

// Useful in equality checks
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;
type E1 = Equal<string, string>;   // true
type E2 = Equal<string, number>;   // false
