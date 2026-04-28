// Interview Questions - Answers
// Day 5 (Easy) - Arrays & Tuples

// Q: 1. How do you type an array?
// A: Two equivalent forms: `T[]` (preferred for simple types) and `Array<T>` (better when T is complex). Heterogeneous arrays use union types: `(string | number)[]`.
// E: Use `T[]` for clarity; switch to `Array<T>` when nesting parens get ugly. Always prefer `readonly` for arrays you don't mutate.
// code:
const a: number[] = [1, 2, 3];
const b: Array<number> = [1, 2, 3];

const c: (string | number)[] = ["a", 1, "b", 2];

// Nested
const matrix: number[][] = [[1, 2], [3, 4]];
const matrix2: Array<Array<number>> = [[1, 2]];

// Read-only
const ro: readonly number[] = [1, 2, 3];
const ro2: ReadonlyArray<number> = [1, 2, 3];
// ro.push(4);   // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is a tuple type?
// A: A fixed-length array with specific types at each position: `[string, number]`. Length and types are enforced. Useful for return values like React's `useState`, coordinate pairs, etc.
// E: Tuples are more precise than arrays. Use when positions have meaning. Without `as const`, mutable tuples are still tuples (but each slot can be reassigned).
// code:
const point: [number, number] = [3, 4];

// React-style
function useState<T>(initial: T): [T, (v: T) => void] {
  let v = initial;
  return [v, (next) => { v = next; }];
}
const [count, setCount] = useState(0);

// Named tuples (TS 4.0+) — for clarity
type Coord = [x: number, y: number];
const p: Coord = [10, 20];

// Optional and rest in tuples
type Args = [string, number?, ...boolean[]];

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What does `as const` do to arrays/tuples?
// A: `as const` freezes the value: arrays become `readonly` and elements get literal types. Used to derive types from values without widening.
// E: Powerful for config objects, mappings, and union derivation. Without it, TypeScript widens to broad types.
// code:
const arr1 = [1, 2, 3];                   // number[]
const arr2 = [1, 2, 3] as const;          // readonly [1, 2, 3]

const config = { mode: "dark" };           // { mode: string }
const config2 = { mode: "dark" } as const; // { readonly mode: "dark" }

// Derive a union from an array
const ROLES = ["admin", "editor", "viewer"] as const;
type Role = typeof ROLES[number];          // "admin" | "editor" | "viewer"

// Frozen mapping
const DAYS = { mon: 1, tue: 2 } as const;
type Day = keyof typeof DAYS;              // "mon" | "tue"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do `map`, `filter`, `reduce` preserve types?
// A: Generic signatures preserve element types. `map` returns a new typed array based on the callback's return type. `filter` keeps the original element type unless using a type predicate (which narrows).
// E: Use type predicates with `filter` to narrow heterogeneous arrays.
// code:
const nums = [1, 2, 3];

const doubled = nums.map(n => n * 2);          // number[]
const labels = nums.map(n => `#${n}`);         // string[]
const evens = nums.filter(n => n % 2 === 0);   // number[]
const sum = nums.reduce((a, b) => a + b, 0);   // number

// filter with type predicate — narrows
const mixed: (string | number)[] = ["a", 1, "b", 2];

const onlyStrings = mixed.filter((x): x is string => typeof x === "string");
// onlyStrings: string[]

const onlyNonNull = [1, null, 2, undefined].filter((x): x is number => x != null);
// number[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you type the result of `Array.from`?
// A: TS infers based on the iterable's type and the optional mapper. `Array.from(set)` from `Set<number>` is `number[]`. With a mapper: `Array.from({length: n}, (_, i) => ...)`.
// E: Common idiom: `Array.from({length: n}, (_, i) => f(i))` for generating arrays of length n.
// code:
const set = new Set<number>([1, 2, 3]);
const arr = Array.from(set);                // number[]

const arr2 = Array.from("hello");            // string[]
const arr3 = Array.from(new Map<string, number>([["a", 1]]));  // [string, number][]

// Generate range
const range = Array.from({ length: 5 }, (_, i) => i);   // [0,1,2,3,4]
const squared = Array.from({ length: 5 }, (_, i) => i * i);

// NodeList → array (browser)
const items = Array.from(document.querySelectorAll("li"));   // Element[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you make an array readonly?
// A: Use `readonly T[]` or `ReadonlyArray<T>`. Removes mutating methods (push, pop, splice, sort) at compile time. Original mutations on the underlying array still affect the readonly view.
// E: Use for function params you don't mutate. Communicates intent to callers.
// code:
function sum(nums: readonly number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

const arr = [1, 2, 3];
sum(arr);   // ok — mutable assignable to readonly

// Readonly methods only
function describe(items: readonly string[]) {
  items.length;
  items.includes("x");
  // items.push("y");   // error
}

// `as const` arrays are readonly
const ro = [1, 2, 3] as const;     // readonly [1, 2, 3]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you spread arrays preserving types?
// A: TypeScript handles spread well. With known tuple types, spread preserves the tuple structure. With arrays, you get an array. Variadic tuple types (TS 4.0+) preserve precise positional types.
// E: For complex spread patterns, use `as const` and variadic tuples for precision.
// code:
const a = [1, 2];
const b = [3, 4];

const c = [...a, ...b];          // number[]
const d = [...a, "x", ...b];     // (string | number)[]

// Tuples preserved
const tup1 = [1, 2] as const;    // readonly [1, 2]
const tup2 = [3, 4] as const;    // readonly [3, 4]
const merged = [...tup1, ...tup2] as const;   // readonly [1, 2, 3, 4]

// Variadic tuple
function head<T extends unknown[]>(arr: [first: number, ...rest: T]): number {
  return arr[0];
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you type array destructuring?
// A: Destructuring picks types from positions. With tuples, each position has a specific type. With arrays, all positions are the array's element type. Defaults narrow types.
// E: Tuples give precise types; arrays give union-style. Useful in React hooks, returning multi-value, and zip-style ops.
// code:
const point: [number, number] = [3, 4];
const [x, y] = point;     // x: number, y: number

const arr = [1, "two", true];   // (string | number | boolean)[]
const [a, b, c] = arr;           // each: string | number | boolean

// Defaults
const [first = 0] = [];          // first: number

// Skip
const [, second] = [1, 2];       // second: number

// Rest
const [head, ...tail] = [1, 2, 3];   // head: number, tail: number[]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What's the difference between `T[]` and `[T, T]`?
// A: `T[]` is an array of any length with elements of type T. `[T, T]` is a tuple — exactly 2 elements of type T at specified positions. Different APIs and length checks.
// E: Tuples enforce length. Push/pop on tuples breaks the type. Use tuples for fixed-shape data.
// code:
const a: number[] = [];          // any length
a.push(1);
a.length;                         // any number

const t: [number, number] = [1, 2];   // exactly 2
// const t2: [number, number] = [1];     // error — not enough
// const t3: [number, number] = [1, 2, 3]; // error — too many

t[0];                             // number (typed)
// t[2];                          // error — out of range

// Array methods on tuples — usually a code smell
t.push(3);    // legal at runtime, but tuple length is now wrong

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you type `flatMap` and nested array operations?
// A: TS infers correctly — `flatMap` returns a flat 1-D array of the callback's return type. Nested operations preserve types as long as you stay within array methods.
// E: Use `flatMap` for one-to-many transformations to avoid `.map().flat()` boilerplate.
// code:
const arr = [1, 2, 3];
const doubled = arr.flatMap(n => [n, n * 2]);   // number[]

// Mixed flat
const sentences = ["hello world", "foo bar"];
const words = sentences.flatMap(s => s.split(" "));   // string[]

// flat — multiple levels
const nested: number[][] = [[1, 2], [3, 4]];
const flat = nested.flat();                // number[]
const flat2 = nested.flat(2);              // also number[] (depth >= shape)

// Generic flatten — variadic depth (advanced)
type Flatten<T extends unknown[], D extends number = 1> =
  D extends 0 ? T :
  T extends (infer Item)[] ? Item extends unknown[] ? Flatten<Item, /* dec */ 0> : Item[]
  : T;
