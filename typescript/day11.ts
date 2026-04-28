// Interview Questions - Answers
// Day 11 (Medium) - Generics Basics

// Q: 1. What are generics and why use them?
// A: Type parameters that let you write reusable code working with multiple types while preserving type safety. The caller (or inference) supplies the concrete type.
// E: Without generics, you'd lose type info (use `any`) or duplicate code per type. Generics keep types flowing through.
// code:
// Without generics — lose type info
function identityAny(x: any): any { return x; }
const a = identityAny(42);     // a: any (lost number)

// With generics
function identity<T>(x: T): T { return x; }
const b = identity(42);         // b: number
const c = identity("hi");       // c: string

// Generic class
class Box<T> {
  constructor(public value: T) {}
}
const numBox = new Box<number>(42);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How does TypeScript infer generic types?
// A: From the arguments. If a generic param `T` appears in argument positions, TS unifies them across args to deduce T. If the param can't be inferred, it falls back to its constraint or `unknown`.
// E: Most calls don't need explicit type args. Provide them only when inference is wrong or ambiguous.
// code:
function pair<T>(a: T, b: T): [T, T] { return [a, b]; }

pair(1, 2);           // T = number
pair("a", "b");       // T = string
// pair(1, "a");      // T = number | string (widened)

// Multiple type params
function entry<K, V>(key: K, value: V): [K, V] { return [key, value]; }
entry("name", 42);    // [string, number]

// Default type parameter
function arrayOf<T = string>(...items: T[]): T[] { return items; }
const arr = arrayOf();    // string[]
const arr2 = arrayOf<number>(1, 2);   // number[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are generic constraints (`extends`)?
// A: `T extends Constraint` restricts T to types compatible with the constraint. Inside the function, T has at least the constraint's properties.
// E: Most useful constraint: `T extends object` or specific shape. `T extends keyof U` for keys of another type.
// code:
// T must have a length property
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

longest("foo", "bars");      // ok — strings have length
longest([1, 2], [1, 2, 3]);  // ok — arrays have length
// longest(1, 2);            // error — number doesn't have length

// Key of an object
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const u = { name: "Alice", age: 30 };
getProp(u, "name");          // string
getProp(u, "age");            // number
// getProp(u, "x");           // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is a generic interface?
// A: An interface parameterized by one or more types. Used for containers, callbacks, repositories — any structure that varies by element type.
// E: Heavily used in stdlib (`Array<T>`, `Map<K, V>`, `Promise<T>`). Define your own for collection types and abstractions.
// code:
interface Container<T> {
  value: T;
  set(v: T): void;
  get(): T;
}

class Box<T> implements Container<T> {
  constructor(public value: T) {}
  set(v: T) { this.value = v; }
  get() { return this.value; }
}

// Repository pattern
interface Repo<T> {
  findById(id: number): Promise<T | null>;
  save(item: T): Promise<T>;
  delete(id: number): Promise<void>;
}

class UserRepo implements Repo<User> { /* ... */ }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is a generic type alias?
// A: A type alias parameterized by types. Same syntax as interfaces but works for any type, including unions, mapped types, conditionals.
// E: Use type aliases for unions, intersections, and computed types — anything beyond simple object shapes.
// code:
type Pair<A, B> = [A, B];
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

const ok: Result<number> = { ok: true, value: 42 };
const err: Result<number> = { ok: false, error: new Error("bad") };

// More complex
type AsyncFn<Args extends unknown[], R> = (...args: Args) => Promise<R>;

const fetchUser: AsyncFn<[number], User> = async (id) => { /* ... */ };

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `keyof` and how does it work with generics?
// A: `keyof T` produces a union of T's property keys. Combined with generics, lets you write functions over any property of any type.
// E: Foundational for type-safe property access, picks, and mapped types.
// code:
type User = { id: number; name: string; age: number };
type UserKey = keyof User;       // "id" | "name" | "age"

// Type-safe getter
function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const u = { id: 1, name: "Alice", age: 30 };
const name: string = get(u, "name");
const age: number = get(u, "age");

// keyof on classes
class C {
  static x = 1;
  y = 2;
}
type CKeys = keyof C;            // "y"
type CStaticKeys = keyof typeof C;  // "prototype" | "x" | ...

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you constrain a generic to keys of another type?
// A: `K extends keyof T`. Used for property access, picks, and renames where K must be a valid key of T.
// E: Combined with mapped/conditional types, enables advanced type-level programming. Refactor-safe.
// code:
function pick<T, K extends keyof T>(obj: T, ...keys: K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const k of keys) out[k] = obj[k];
  return out;
}

const user = { id: 1, name: "Alice", age: 30 };
const summary = pick(user, "id", "name");
// summary: { id: number; name: string }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the `infer` keyword and when do you encounter it?
// A: Used in conditional types to extract a type. `T extends Promise<infer U> ? U : never` extracts the resolved type from a Promise. Powerful for type-level pattern matching.
// E: Every utility type that "extracts" something (`ReturnType`, `Parameters`, `Awaited`) uses `infer`.
// code:
// Built-in
type Awaited<T> = T extends Promise<infer U> ? U : T;
type R = Awaited<Promise<number>>;          // number
type R2 = Awaited<Promise<Promise<string>>>;  // Promise<string> (one level)

type ReturnType<T> = T extends (...args: any[]) => infer R ? R : never;
type Parameters<T> = T extends (...args: infer P) => any ? P : never;

function f(a: number, b: string) { return true; }
type FRet = ReturnType<typeof f>;       // boolean
type FArgs = Parameters<typeof f>;       // [number, string]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you create a generic class?
// A: `class Foo<T> { ... }` with T used in fields/methods. Instantiate with `new Foo<string>()` or rely on inference from constructor args.
// E: Used in generic containers (Stack, Queue), state managers, event emitters with typed events.
// code:
class Stack<T> {
  private items: T[] = [];
  push(item: T): void { this.items.push(item); }
  pop(): T | undefined { return this.items.pop(); }
  peek(): T | undefined { return this.items[this.items.length - 1]; }
  get size() { return this.items.length; }
}

const s = new Stack<number>();
s.push(1);
s.push(2);
s.peek();        // number | undefined

// Inferred from initial usage
class StateStore<T> {
  constructor(public state: T) {}
}
const store = new StateStore({ count: 0 });   // T = { count: number }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you use generics vs `any`?
// A: Generics preserve type information through a function. `any` discards it. Always prefer generics when type-flow matters; reach for `any` only when you genuinely don't care about types.
// E: `any` is contagious — once a type is `any`, downstream code loses safety. Generics keep the chain typed.
// code:
// Generic — preserves types
function first<T>(arr: T[]): T | undefined { return arr[0]; }
const x = first([1, 2, 3]);    // number | undefined

// any — loses everything
function firstAny(arr: any[]): any { return arr[0]; }
const y = firstAny([1, 2, 3]); // any — toUpperCase, .foo all "ok"

// unknown — type-safe alternative
function firstUnknown(arr: unknown[]): unknown { return arr[0]; }
const z = firstUnknown([1, 2, 3]);
// z.toFixed(2);  // error — must narrow
