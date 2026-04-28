// Interview Questions - Answers
// Day 12 (Medium) - Utility Types

// Q: 1. What is `Partial<T>`?
// A: Maps over T's keys and makes each optional. Result: `{ [K in keyof T]?: T[K] }`. Used for patches, partial updates, default-merging.
// E: Shallow only. For deep partial, use a custom recursive type. Beware: even required properties become optional, so all consumers must handle missing fields.
// code:
type User = {
  id: number;
  name: string;
  email: string;
};

type UserUpdate = Partial<User>;
// = { id?: number; name?: string; email?: string }

function updateUser(id: number, patch: Partial<Omit<User, "id">>) {
  return db.users.update(id, patch);
}

updateUser(1, { name: "Bob" });    // ok
updateUser(1, {});                  // ok
// updateUser(1, { id: 999 });      // error — Omit excluded

// Deep partial
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is `Required<T>`?
// A: Inverse of Partial — makes every property required (removes `?`). Used to assert all fields are present after validation/initialization.
// E: Useful in builders and factories where defaults are filled in but the type starts as `Partial`.
// code:
type Config = {
  port?: number;
  host?: string;
  debug?: boolean;
};

type ResolvedConfig = Required<Config>;
// = { port: number; host: string; debug: boolean }

function resolve(c: Config): ResolvedConfig {
  return {
    port: c.port ?? 3000,
    host: c.host ?? "localhost",
    debug: c.debug ?? false,
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `Pick<T, K>`?
// A: Selects a subset of T's properties, keeping their types. `Pick<User, "id" | "name">` = `{ id: User["id"]; name: User["name"] }`.
// E: Useful for view models, response shapes, "lite" versions of larger types.
// code:
type User = {
  id: number;
  name: string;
  email: string;
  password: string;
};

type PublicUser = Pick<User, "id" | "name" | "email">;
// = { id: number; name: string; email: string }

function toPublic(u: User): PublicUser {
  return { id: u.id, name: u.name, email: u.email };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `Omit<T, K>`?
// A: Inverse of Pick — removes K from T's keys. `Omit<User, "password">` excludes password while keeping the rest.
// E: Common for response models (strip secrets) or input models (strip server-controlled fields).
// code:
type User = {
  id: number;
  name: string;
  password: string;
};

type CreateUser = Omit<User, "id">;       // server assigns id
type SafeUser = Omit<User, "password">;   // strip secret

const createInput: CreateUser = { name: "Alice", password: "..." };
// const bad: CreateUser = { id: 1, name: "A", password: "..." };   // error

// Multiple keys
type Trimmed = Omit<User, "id" | "password">;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `Record<K, V>`?
// A: Creates an object type with keys K (string/number/symbol union) and values of type V. Essentially `{ [key in K]: V }`.
// E: Used for typed maps, lookup tables, fixed-key dictionaries. Pairs well with enums and string literal unions.
// code:
type Role = "admin" | "user" | "guest";
type Permissions = Record<Role, string[]>;

const perms: Permissions = {
  admin: ["read", "write", "delete"],
  user: ["read", "write"],
  guest: ["read"],
};
// Missing role → error

// String dict
type Headers = Record<string, string>;
const h: Headers = { "Content-Type": "application/json" };

// HTTP status code → message
type Status = 200 | 404 | 500;
const labels: Record<Status, string> = {
  200: "OK",
  404: "Not Found",
  500: "Server Error",
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `Readonly<T>`?
// A: Makes all top-level properties readonly. Equivalent to `{ readonly [K in keyof T]: T[K] }`. Compile-time only.
// E: Shallow. For deep, write or import a `DeepReadonly` recursive type. Useful for function parameters you don't mutate.
// code:
type User = { id: number; name: string };
type LockedUser = Readonly<User>;
// = { readonly id: number; readonly name: string }

const u: LockedUser = { id: 1, name: "Alice" };
// u.name = "Bob";        // error

// Function param
function format(u: Readonly<User>): string {
  // u.name = "X";         // error
  return `${u.name} (#${u.id})`;
}

// ReadonlyArray
type Nums = ReadonlyArray<number>;
const n: Nums = [1, 2, 3];
// n.push(4);              // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What are `ReturnType<T>` and `Parameters<T>`?
// A: `ReturnType<T>` extracts the return type of a function type. `Parameters<T>` extracts a tuple of its parameter types.
// E: Use to derive types from existing function signatures — avoid duplicating types.
// code:
function getUser(id: number, opts?: { include: string[] }) {
  return { id, name: "Alice" };
}

type User = ReturnType<typeof getUser>;
// = { id: number; name: string }

type Args = Parameters<typeof getUser>;
// = [id: number, opts?: { include: string[] }]

// Useful with hooks
function useCounter() {
  const [count, setCount] = useState(0);
  return { count, increment: () => setCount(count + 1) };
}
type Counter = ReturnType<typeof useCounter>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is `Awaited<T>`?
// A: Recursively unwraps Promise types: `Awaited<Promise<Promise<number>>>` = `number`. Models the type you'd get from `await`-ing the value.
// E: Built-in in TypeScript 4.5+. Useful for typing return types of async functions.
// code:
type A = Awaited<Promise<number>>;          // number
type B = Awaited<Promise<Promise<string>>>; // string (recursive)
type C = Awaited<number>;                    // number (no-op for non-promises)

// Awaiting a function's return
async function fetchUser(): Promise<User> { /* ... */ }
type User2 = Awaited<ReturnType<typeof fetchUser>>;   // User

// All-settled
async function loadAll() {
  return Promise.allSettled([fetchUser(), fetchPosts()]);
}
type AllSettled = Awaited<ReturnType<typeof loadAll>>;
// = PromiseSettledResult<...>[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What are `NonNullable<T>` and `Exclude<T, U>` / `Extract<T, U>`?
// A: `NonNullable<T>` removes null and undefined from T. `Exclude<T, U>` removes types from T's union that are assignable to U. `Extract<T, U>` keeps types in T's union assignable to U.
// E: Useful for narrowing union types programmatically. `Exclude` is filter-out; `Extract` is filter-in.
// code:
type Maybe = string | number | null | undefined;
type Defined = NonNullable<Maybe>;       // string | number

type Status = "active" | "inactive" | "banned";
type Active = Exclude<Status, "banned">;  // "active" | "inactive"
type Banned = Extract<Status, "banned">;  // "banned"

// Filter discriminated union
type Action =
  | { type: "INC" }
  | { type: "DEC" }
  | { type: "SET"; value: number };

type SetAction = Extract<Action, { type: "SET" }>;
// = { type: "SET"; value: number }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`?
// A: String literal type transformations introduced in TS 4.1. Apply at the type level — no runtime effect.
// E: Useful in template literal types (e.g., generating event names from properties).
// code:
type U = Uppercase<"hello">;           // "HELLO"
type L = Lowercase<"HELLO">;           // "hello"
type C = Capitalize<"hello">;          // "Hello"
type Un = Uncapitalize<"Hello">;       // "hello"

// In template literals
type EventName<T extends string> = `on${Capitalize<T>}`;
type Click = EventName<"click">;       // "onClick"
type Hover = EventName<"hover">;       // "onHover"

// Generate getter names
type Getter<T extends string> = `get${Capitalize<T>}`;
type GetName = Getter<"name">;          // "getName"
