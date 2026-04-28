// Interview Questions - Answers
// Day 10 (Easy) - Readonly & Immutability

// Q: 1. What does the `readonly` modifier do?
// A: Marks a property as immutable after initialization. Cannot be reassigned — only set in constructor or initializer. Compile-time only; runtime can still bypass via `as any` or property descriptors.
// E: Communicates immutability intent. Pairs with `Object.freeze()` for runtime enforcement.
// code:
interface User {
  readonly id: number;
  name: string;
}

const u: User = { id: 1, name: "Alice" };
u.name = "Bob";      // ok
// u.id = 2;         // error — readonly

// In classes
class Point {
  readonly x: number;
  readonly y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

const p = new Point(3, 4);
// p.x = 5;          // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is `readonly T[]` vs `T[]`?
// A: `readonly T[]` (or `ReadonlyArray<T>`) is an array without mutating methods (push, pop, splice, sort). The TS type system blocks mutation; the runtime array is identical.
// E: Use for function params you don't mutate. Communicates intent and prevents accidental mutation.
// code:
function sum(nums: readonly number[]): number {
  return nums.reduce((a, b) => a + b, 0);
  // nums.push(0);       // error
}

const arr = [1, 2, 3];
sum(arr);                // ok — mutable assignable to readonly

// Get readonly view
const ro: readonly number[] = arr;
// ro.push(4);            // error
arr.push(4);             // mutating original DOES affect ro
console.log(ro);         // [1, 2, 3, 4]

// `as const` makes an array readonly
const tup = [1, 2, 3] as const;     // readonly [1, 2, 3]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `Readonly<T>`?
// A: Built-in utility type that makes ALL top-level properties of T readonly. Equivalent to `{ readonly [K in keyof T]: T[K] }`.
// E: Shallow only. For deep immutability, write a `DeepReadonly<T>` recursive utility.
// code:
type User = { id: number; name: string };
type ReadonlyUser = Readonly<User>;
// = { readonly id: number; readonly name: string }

const u: ReadonlyUser = { id: 1, name: "Alice" };
// u.name = "Bob";       // error

// Shallow only
type Nested = { a: { b: number } };
const n: Readonly<Nested> = { a: { b: 1 } };
// n.a = { b: 2 };       // error
n.a.b = 2;                // OK — nested still mutable!

// Deep readonly
type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K];
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do `Object.freeze` and `readonly` interact?
// A: `Object.freeze(obj)` is a runtime mutation block. `readonly` is a compile-time block. Combine for both — `Object.freeze` returns the object typed as `Readonly<T>`.
// E: `Object.freeze` is shallow. For deep, recursively freeze. Frozen objects throw in strict mode on write attempts; silently fail otherwise.
// code:
const config = Object.freeze({ name: "Alice", age: 30 });
// TypeScript treats this as Readonly<{...}>
// config.name = "Bob";          // error in TS, throws in strict-mode JS

// Runtime check
Object.isFrozen(config);          // true

// Deep freeze
function deepFreeze<T>(obj: T): Readonly<T> {
  if (typeof obj === "object" && obj !== null) {
    for (const key of Object.keys(obj as object)) {
      deepFreeze((obj as any)[key]);
    }
    Object.freeze(obj);
  }
  return obj;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you make function parameters immutable?
// A: Use `readonly` for arrays, tuples, and `Readonly<T>` for objects. Communicates intent and prevents in-function mutation.
// E: A common pattern — pure functions take readonly inputs, return new values.
// code:
// Array
function double(nums: readonly number[]): number[] {
  // nums.push(0);            // error
  return nums.map(n => n * 2);
}

// Object
function format(user: Readonly<User>): string {
  // user.name = "X";         // error
  return `${user.name} (${user.id})`;
}

// Deep
type DeepReadonly<T> = { readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K]; };
function process(config: DeepReadonly<Config>): void {
  // config.theme.mode = "x"; // error
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you create immutable update patterns?
// A: Use spread to create new objects/arrays. Don't mutate. Libraries like Immer give a "mutating" API that produces immutable results.
// E: Standard in Redux, React state, FP code. Spread is shallow — for deep, spread at each level or use Immer.
// code:
const user = { name: "Alice", age: 30 };

// Update one field
const older = { ...user, age: 31 };

// Add to array
const arr = [1, 2, 3];
const arr2 = [...arr, 4];                      // append
const arr3 = [0, ...arr];                       // prepend
const arr4 = arr.filter(n => n !== 2);          // remove
const arr5 = arr.map(n => n === 2 ? 99 : n);    // update

// Nested
const state = { user: { name: "A", prefs: { theme: "dark" } } };
const next = {
  ...state,
  user: {
    ...state.user,
    prefs: { ...state.user.prefs, theme: "light" },
  },
};

// Immer — looks mutating, produces immutable result
import { produce } from "immer";
const next2 = produce(state, (draft) => {
  draft.user.prefs.theme = "light";
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is a `const` declaration vs `readonly` property?
// A: `const x = 5` makes the variable binding immutable — can't reassign x. It does NOT make the value immutable. `readonly` on object properties makes those properties immutable.
// E: For objects, `const` only freezes the reference. Pair with `as const`/`Readonly<T>`/`Object.freeze` for value immutability.
// code:
const obj = { a: 1 };
// obj = {};            // error — can't reassign
obj.a = 2;              // OK — value still mutable

const arr = [1, 2];
// arr = [];            // error
arr.push(3);            // OK

// Combine
const obj2 = { a: 1 } as const;
// obj2.a = 2;          // error — readonly via `as const`

interface User {
  readonly id: number;
  name: string;
}
let u: User = { id: 1, name: "Alice" };
u = { id: 2, name: "Bob" };   // OK — let allows reassignment
u.name = "X";                  // OK
// u.id = 99;                   // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What does `as const` do to function returns?
// A: When applied inside a returned object/array literal, locks the return type to literal types. Useful for hooks/helpers that should produce specific tuple/literal types.
// E: Common in custom React hooks: `return [state, setState] as const` so destructuring gets named tuple types.
// code:
// Without — widened
function useState() {
  let v = 0;
  return [v, (n: number) => { v = n; }];
  // returns: (number | ((n: number) => void))[]
}

// With as const — typed tuple
function useState2() {
  let v = 0;
  return [v, (n: number) => { v = n; }] as const;
  // returns: readonly [number, (n: number) => void]
}

const [count, setCount] = useState2();
// count: number, setCount: (n: number) => void

// Object — preserve literal property values
function getConfig() {
  return { mode: "dark", retry: 3 } as const;
}
type Config = ReturnType<typeof getConfig>;
// { readonly mode: "dark"; readonly retry: 3 }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you write a deeply readonly type?
// A: Recursive mapped type that applies `readonly` at every level. Special-case primitives, functions, and arrays as needed.
// E: Useful for Redux state, frozen config trees. The recursive type can be subtle — handle arrays and special objects (Date, Map, Set).
// code:
type DeepReadonly<T> =
  T extends (infer R)[] ? ReadonlyArray<DeepReadonly<R>> :
  T extends ReadonlyArray<infer R> ? ReadonlyArray<DeepReadonly<R>> :
  T extends Map<infer K, infer V> ? ReadonlyMap<DeepReadonly<K>, DeepReadonly<V>> :
  T extends Set<infer R> ? ReadonlySet<DeepReadonly<R>> :
  T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } :
  T;

type State = {
  user: { name: string; tags: string[] };
  meta: Map<string, number>;
};

type Locked = DeepReadonly<State>;
// {
//   readonly user: {
//     readonly name: string;
//     readonly tags: readonly string[];
//   };
//   readonly meta: ReadonlyMap<string, number>;
// }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are the trade-offs of immutability?
// A: Pros: predictability, easier debugging, safer concurrency, time-travel debugging, naturally fits FP. Cons: more allocations (potentially slower, more GC), wordier updates, more memory for large trees.
// E: For UI state and shared models, immutability wins. For hot CPU paths, mutation can be faster. Use Immer or persistent data structures (Immutable.js) when needed.
// code:
// Immutable update — slow for deep trees
const next = produceDeep(state, ...);

// Mutable — faster but riskier
function inPlace(arr: number[]) {
  for (let i = 0; i < arr.length; i++) arr[i] *= 2;   // O(1) extra space
}

// Immutable
function pure(arr: readonly number[]): number[] {
  return arr.map(n => n * 2);   // O(n) allocation
}

// Pick based on context:
// - State management (React/Redux): immutable
// - Hot CPU loops: mutable
// - Public API: immutable (avoid surprising callers)
