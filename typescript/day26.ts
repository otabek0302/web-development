// Interview Questions - Answers
// Day 26 (Hard) - Advanced Type Manipulation

// Q: 1. How do you implement `Record<K, V>` from scratch?
// A: A mapped type with constrained keys: `type Record<K extends keyof any, V> = { [P in K]: V }`. Built-in but instructive to recreate.
// E: Demonstrates mapped types with constrained key sets. The `keyof any` constraint allows string, number, symbol keys.
// code:
type MyRecord<K extends keyof any, V> = { [P in K]: V };

type Status = "active" | "inactive";
type StatusConfig = MyRecord<Status, string>;
// = { active: string; inactive: string }

const config: StatusConfig = {
  active: "green",
  inactive: "gray",
};

// More complex — use existing keys
type FromEntries<T extends [keyof any, any][]> = {
  [E in T[number] as E[0]]: E[1];
};

type X = FromEntries<[["a", 1], ["b", "hi"]]>;
// = { a: 1; b: "hi" }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you implement `Pick<T, K>` from scratch?
// A: Mapped type that iterates over K (constrained to keyof T) and reads the value type from T: `{ [P in K]: T[P] }`.
// E: Foundation of utility types. Combine with `Exclude` to exclude keys instead.
// code:
type MyPick<T, K extends keyof T> = { [P in K]: T[P] };

type User = { id: number; name: string; password: string };
type Public = MyPick<User, "id" | "name">;
// = { id: number; name: string }

// PickByType — pick keys whose value matches a type
type PickByType<T, V> = {
  [K in keyof T as T[K] extends V ? K : never]: T[K];
};

type Strings = PickByType<User, string>;
// = { name: string; password: string }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you implement `Omit<T, K>` from scratch?
// A: Combine `Pick` and `Exclude`: `Pick<T, Exclude<keyof T, K>>`. Built-in `Omit<T, K>` does this; it's defined this way in lib.es5.d.ts.
// E: Showcases composition of utility types. Note: standard `Omit` allows non-keyof T keys; stricter version constrains K to `keyof T`.
// code:
type MyOmit<T, K extends keyof any> = Pick<T, Exclude<keyof T, K>>;

type User = { id: number; name: string; password: string };
type Safe = MyOmit<User, "password">;
// = { id: number; name: string }

// Strict — K must be keyof T
type StrictOmit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
// type Bad = StrictOmit<User, "x">;     // error

// Distributive Omit — preserves union members
type DistributiveOmit<T, K extends keyof any> =
  T extends any ? Omit<T, K> : never;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you implement `Required<T>` and `Partial<T>`?
// A: Mapped types with `+?` (Partial) and `-?` (Required) modifiers. The `?` modifier is removed (or added) per property.
// E: Built-in. Common transforms when working with partial updates and validated outputs.
// code:
type MyPartial<T> = { [K in keyof T]?: T[K] };
type MyRequired<T> = { [K in keyof T]-?: T[K] };

type User = { id: number; name?: string };

type P = MyPartial<User>;        // { id?: number; name?: string }
type R = MyRequired<User>;       // { id: number; name: string }

// Combine
type RequireSome<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

type RequireId = RequireSome<User, "id">;
// = { name?: string } & { id: number }
// = { id: number; name?: string }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you write a `Mutable<T>` that removes readonly?
// A: Mapped type with `-readonly` modifier: `{ -readonly [K in keyof T]: T[K] }`. Strips readonly from all properties.
// E: Useful for working around overly-strict immutable types from libraries. Use sparingly.
// code:
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

type Locked = { readonly id: number; readonly name: string };
type Open = Mutable<Locked>;     // { id: number; name: string }

// Deep mutable
type DeepMutable<T> = T extends object
  ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
  : T;

// Selective — only some keys
type MutableKeys<T, K extends keyof T> =
  Mutable<Pick<T, K>> & Omit<T, K>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you write a type that splits a union into a tuple?
// A: This is "union to tuple" — possible but with caveats. Uses a recursive approach with `Last<U>` (extract one) and `Exclude<U, Last>` (remove it).
// E: Order is implementation-defined and unstable across TS versions. Use only when order doesn't matter.
// code:
// Hacky but works for most cases
type UnionToIntersection<U> =
  (U extends any ? (x: U) => any : never) extends ((x: infer I) => any) ? I : never;

type LastOf<U> = UnionToIntersection<U extends any ? () => U : never> extends () => infer R ? R : never;

type UnionToTuple<U, A extends any[] = []> =
  [U] extends [never] ? A : UnionToTuple<Exclude<U, LastOf<U>>, [LastOf<U>, ...A]>;

type T = UnionToTuple<"a" | "b" | "c">;
// often ["a", "b", "c"] but order is unstable

// Caveat: order may change between TS versions
// Don't depend on specific order in production

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you implement a type-safe deep merge?
// A: Recursive conditional type that combines two types' properties. For overlapping keys, recurse into nested objects; otherwise pick the override.
// E: Real implementations get complex (arrays, optional fields). Use libraries (`type-fest` `Merge`, `MergeDeep`) for production.
// code:
type Merge<A, B> = {
  [K in keyof A | keyof B]:
    K extends keyof B
      ? K extends keyof A
        ? A[K] extends object
          ? B[K] extends object
            ? Merge<A[K], B[K]>
            : B[K]
          : B[K]
        : B[K]
      : K extends keyof A
        ? A[K]
        : never;
};

type X = Merge<{ a: 1; b: { x: 1 } }, { b: { y: 2 }; c: 3 }>;
// { a: 1; b: { x: 1; y: 2 }; c: 3 }

// type-fest's MergeDeep handles edge cases (arrays, undefined, etc.)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you write a `XOR` type (exclusive or)?
// A: Define `XOR<A, B>` so a value is either A OR B but not both. Excludes the union of keys with intersection.
// E: Useful when you have flag-driven shapes — exactly one configuration mode active.
// code:
type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };
type XOR<T, U> = (T | U) extends object
  ? (Without<T, U> & U) | (Without<U, T> & T)
  : T | U;

type Cash = { cashAmount: number };
type Card = { cardNumber: string; cvv: string };

type Payment = XOR<Cash, Card>;

const c1: Payment = { cashAmount: 100 };
const c2: Payment = { cardNumber: "...", cvv: "123" };
// const c3: Payment = { cashAmount: 100, cardNumber: "..." };  // error — XOR

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you create a type-safe state machine?
// A: Discriminated union for states; transitions are functions accepting one state variant and returning another. Generic constraints ensure transitions are valid.
// E: Type system enforces valid transitions at compile time — no invalid state mutations.
// code:
type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: User }
  | { status: "error"; error: Error };

type Transition<From extends State, To extends State> = (s: From) => To;

const startLoading: Transition<{ status: "idle" }, { status: "loading" }> =
  () => ({ status: "loading" });

const success: Transition<{ status: "loading" }, { status: "success"; data: User }> =
  () => ({ status: "success", data: { id: 1, name: "A" } as User });

// Compile error if transition is invalid
// const bad: Transition<{ status: "success" }, { status: "loading" }> =
//   (s) => ({ status: "loading" });    // Allowed by types — but logically wrong
// Add domain constraints with extra checks if needed

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is "type-level testing" and why use it?
// A: Writing types that assert other types behave as expected. Tools: `@type-challenges/utils`, `tsd`, `expect-type`, manual with `Equal<X, Y>` helpers.
// E: Catches type-level regressions during refactors of utility types. Essential for libraries with non-trivial types.
// code:
// Manual Equal
type Equal<X, Y> =
  (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;

type Expect<T extends true> = T;

// Test
type test1 = Expect<Equal<Pick<{ a: 1; b: 2 }, "a">, { a: 1 }>>;   // ok
// type test2 = Expect<Equal<string, number>>;                     // error

// expect-type library
import { expectTypeOf } from "expect-type";

expectTypeOf<MyPick<User, "id">>().toEqualTypeOf<{ id: number }>();
expectTypeOf(myFunction).parameter(0).toBeString();

// Use in test files alongside runtime tests
