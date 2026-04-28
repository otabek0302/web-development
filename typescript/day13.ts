// Interview Questions - Answers
// Day 13 (Medium) - Mapped Types

// Q: 1. What is a mapped type?
// A: A type that creates a new type by iterating over the keys of another type: `{ [K in Keys]: ValueExpr }`. The basis for `Partial`, `Readonly`, `Record`, etc.
// E: Powerful for transforming types programmatically. Combine with conditional types for advanced logic.
// code:
type User = { id: number; name: string; age: number };

// All optional
type PartialUser = { [K in keyof User]?: User[K] };
// = { id?: number; name?: string; age?: number }

// All readonly
type ReadonlyUser = { readonly [K in keyof User]: User[K] };

// All to string
type Stringified = { [K in keyof User]: string };
// = { id: string; name: string; age: string }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you make properties optional/readonly via mapped types?
// A: Use `?` and `readonly` modifiers. Use `-?` and `-readonly` to REMOVE them. Built into TypeScript via Partial, Required, Readonly utility types.
// E: Plus modifier (`+?`) is the default; minus (`-?`) is the inverse — strips the modifier when present.
// code:
type User = { id: number; name?: string };

// Add optional
type T1 = { [K in keyof User]?: User[K] };
// = { id?: number; name?: string }

// Remove optional (Required)
type T2 = { [K in keyof User]-?: User[K] };
// = { id: number; name: string }

// Add readonly
type T3 = { readonly [K in keyof User]: User[K] };

// Remove readonly (Mutable)
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const ro: Readonly<User> = { id: 1, name: "A" };
const m = ro as Mutable<User>;
m.id = 2;     // ok now

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you use `as` to remap keys (key remapping)?
// A: TypeScript 4.1 introduced `as` in mapped types: `{ [K in keyof T as NewKey]: T[K] }`. Lets you transform keys via template literal types or filter them with `never`.
// E: Used to derive getter names, filter properties by predicate, etc.
// code:
type User = { id: number; name: string; password: string };

// Add prefix to keys
type Prefixed = { [K in keyof User as `user_${string & K}`]: User[K] };
// = { user_id: number; user_name: string; user_password: string }

// Generate getter signatures
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};
type UserGetters = Getters<User>;
// = { getId: () => number; getName: () => string; getPassword: () => string }

// Filter out keys
type RemovePassword<T> = {
  [K in keyof T as K extends "password" ? never : K]: T[K];
};
type SafeUser = RemovePassword<User>;
// = { id: number; name: string }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `keyof` and how does it relate to mapped types?
// A: `keyof T` produces a union of T's keys. Mapped types iterate over these keys with `[K in keyof T]`. Together they enable type transformations.
// E: Foundational pair. Use `keyof T` whenever you need to enumerate properties at the type level.
// code:
type User = { id: number; name: string };
type Keys = keyof User;        // "id" | "name"

// Mapped over keys
type Stringify<T> = { [K in keyof T]: string };
type AllStrings = Stringify<User>;   // { id: string; name: string }

// keyof returns ALL keys — use Pick to limit
type IdOnly = Pick<User, "id">;        // { id: number }

// keyof on arrays (numeric)
type Arr = string[];
type ArrKeys = keyof Arr;     // number | "length" | "push" | ...

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you write a `Mutable<T>` utility?
// A: Mapped type with `-readonly` modifier: `{ -readonly [K in keyof T]: T[K] }`. Strips readonly from all properties.
// E: Useful when interop with mutable APIs requires escaping `Readonly<T>`. Use sparingly — defeats the point of immutability.
// code:
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

type Locked = { readonly id: number; readonly name: string };
type Open = Mutable<Locked>;     // { id: number; name: string }

// Deep mutable
type DeepMutable<T> = T extends object
  ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
  : T;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What's the relationship between mapped types and `Record`?
// A: `Record<K, V>` is a mapped type: `{ [P in K]: V }`. Used for typed dictionaries with finite keys.
// E: Equivalent to a mapped type with all-V values. Use `Record` for clarity; manual mapped types when you need per-key logic.
// code:
type Role = "admin" | "user" | "guest";

// Equivalent
type Perms1 = Record<Role, string[]>;
type Perms2 = { [K in Role]: string[] };

// Each constructor for HTTP status
type Status = 200 | 404 | 500;
const labels: Record<Status, string> = {
  200: "OK",
  404: "Not Found",
  500: "Error",
};

// Per-key value type — manual mapped
type PerKey = {
  [K in Role]: K extends "admin" ? string[] : string;
};
// admin: string[]; user/guest: string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you implement a `Pick`-like function with type safety?
// A: `function pick<T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K>`. Generic constraint ensures only valid keys can be passed.
// E: TypeScript's built-in `Pick<T, K>` plus generic constraints make it both safe and ergonomic.
// code:
function pick<T, K extends keyof T>(obj: T, ...keys: K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const k of keys) out[k] = obj[k];
  return out;
}

const user = { id: 1, name: "Alice", email: "a@b", password: "x" };

const safe = pick(user, "id", "name", "email");
// safe: { id: number; name: string; email: string }
// pick(user, "x");  // error — "x" not in keyof user

// Variant — with object input
function pickKeys<T, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const k of keys) out[k] = obj[k];
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you write a type that filters object properties by their value type?
// A: Combine mapped types and conditional types. Map keys to themselves if value matches predicate, `never` otherwise. Then pick those keys.
// E: A common idiom. Useful for deriving "only string fields" types, etc.
// code:
type PickByValue<T, V> = {
  [K in keyof T as T[K] extends V ? K : never]: T[K];
};

type User = {
  id: number;
  name: string;
  age: number;
  email: string;
  active: boolean;
};

type StringFields = PickByValue<User, string>;
// = { name: string; email: string }

type NumberFields = PickByValue<User, number>;
// = { id: number; age: number }

// Functions only
type FunctionFields<T> = PickByValue<T, Function>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between mapped types and index signatures?
// A: Index signatures (`{ [k: string]: V }`) describe arbitrary keys. Mapped types iterate a specific key set (`keyof T` or a string literal union). Mapped types preserve precise keys; index signatures are open.
// E: Use mapped types when keys are known. Index signatures for truly dynamic data.
// code:
// Index signature — any string keys
type Open = { [key: string]: string };
const o: Open = { foo: "a", bar: "b", anything: "c" };

// Mapped — fixed keys
type Closed = { [K in "foo" | "bar"]: string };
const c: Closed = { foo: "a", bar: "b" };
// const bad: Closed = { foo: "a", bar: "b", x: "c" };  // error

// Combine — fixed + open
type Mixed = {
  id: number;
  [extra: string]: any;
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you write a type that adds properties to all members of a union?
// A: Distribute over the union with a conditional type. `T extends any ? T & Extra : never`. Otherwise the intersection only adds to the union as a whole.
// E: This trick (`T extends any ? ... : never`) is called "distribution". It applies the operation to each union member individually.
// code:
type WithId<T> = T extends any ? T & { id: number } : never;

type Shape = { kind: "circle" } | { kind: "square" };

type IdShape = WithId<Shape>;
// = ({ kind: "circle" } & { id: number }) | ({ kind: "square" } & { id: number })

// Without distribution — different result
type Raw = Shape & { id: number };
// = { kind: "circle" | "square" } & { id: number }   — kind union narrows differently

// Distributed conditional
type ToString<T> = T extends any ? `${string & T}` : never;
type S = ToString<"a" | "b">;     // "a" | "b" (per member)
