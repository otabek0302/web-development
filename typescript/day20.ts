// Interview Questions - Answers
// Day 20 (Medium) - Advanced Generics

// Q: 1. What are higher-kinded patterns in TypeScript generics?
// A: TypeScript doesn't have full higher-kinded types (HKT), but you can simulate them with type aliases that take generic type constructors. Used in functional libraries.
// E: Real HKT (like Haskell's Functor/Monad) need workarounds in TS. Most apps don't need them; libraries like fp-ts use them heavily.
// code:
// Pseudo-HKT — pass a "type constructor" via lookup
interface Container<T> { value: T; }
interface ArrayLike<T> { items: T[]; }

// fp-ts pattern (simplified)
interface URI2HKT<A> {
  Container: Container<A>;
  Array: A[];
}
type URIs = keyof URI2HKT<any>;
type Type<URI extends URIs, A> = URI2HKT<A>[URI];

type X = Type<"Container", number>;   // Container<number>
type Y = Type<"Array", string>;        // string[]

// Most apps don't need this; standard generics are enough

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is variance and how does TypeScript handle it?
// A: How types relate when their generic parameters relate. Covariance (`Animal[] ⊃ Dog[]` because Dog ⊃ Animal in producer position). Contravariance (function params). Invariance.
// E: TS is mostly bivariant by default for method parameters (loose) and covariant for properties. Strict mode tightens this. TS 4.7+ supports explicit `in`/`out` markers.
// code:
class Animal {}
class Dog extends Animal {}

// Covariance — array
const dogs: Dog[] = [];
const animals: Animal[] = dogs;     // OK — Dog[] assignable to Animal[]

// Contravariance — function param
type AnimalHandler = (a: Animal) => void;
type DogHandler = (d: Dog) => void;

let h1: AnimalHandler = (a) => {};
let h2: DogHandler = h1;     // OK in TS — bivariant

// Strict (TS 4.7+) — explicit variance
interface Producer<out T> { get(): T; }       // covariant
interface Consumer<in T> { put(t: T): void; }  // contravariant

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you constrain a type parameter to keys of another?
// A: `K extends keyof T`. Common in property accessors, picks, and renames. The most-used constraint in real-world TS.
// E: This pattern is everywhere in stdlib and your code. It's how `Pick`, `Omit`, and property getters keep type-safe.
// code:
function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const u = { id: 1, name: "Alice", age: 30 };
const id: number = get(u, "id");
const name: string = get(u, "name");
// const x = get(u, "x");   // error

// Multiple keys
function pick<T, K extends keyof T>(obj: T, ...keys: K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const k of keys) out[k] = obj[k];
  return out;
}

// Rename
function rename<T, K extends keyof T, N extends string>(
  obj: T, key: K, newKey: N
): Omit<T, K> & { [P in N]: T[K] } {
  const { [key]: value, ...rest } = obj;
  return { ...rest, [newKey]: value } as any;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you make a generic that preserves a tuple's types?
// A: Constrain `T extends unknown[]` (a tuple/array) and use rest in the spread position. Variadic tuple types (TS 4.0+) make this clean.
// E: Useful for typed wrappers: pipe, compose, function composition that preserve arg arrays.
// code:
// Preserve args
function logged<F extends (...args: any[]) => any>(fn: F) {
  return function (...args: Parameters<F>): ReturnType<F> {
    console.log(args);
    return fn(...args);
  };
}

const add = (a: number, b: number) => a + b;
const loggedAdd = logged(add);
loggedAdd(1, 2);        // typed: number

// Variadic tuple
type Concat<A extends unknown[], B extends unknown[]> = [...A, ...B];
type X = Concat<[1, 2], [3, 4]>;    // [1, 2, 3, 4]

// First N
type Head<T extends unknown[]> = T extends [infer H, ...any[]] ? H : never;
type Tail<T extends unknown[]> = T extends [any, ...infer Rest] ? Rest : never;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you write a generic that enforces a discriminated shape?
// A: Use a constraint that requires a discriminator field with literal type. Combined with mapped types for type-safe lookups.
// E: A common pattern: typed event emitters where the payload depends on the event name.
// code:
// Typed event emitter
type EventMap = {
  click: { x: number; y: number };
  hover: { id: string };
  close: void;
};

class TypedEmitter<E extends Record<string, any>> {
  private handlers: { [K in keyof E]?: ((data: E[K]) => void)[] } = {};

  on<K extends keyof E>(event: K, fn: (data: E[K]) => void) {
    (this.handlers[event] ??= []).push(fn);
  }

  emit<K extends keyof E>(event: K, data: E[K]) {
    this.handlers[event]?.forEach(fn => fn(data));
  }
}

const ee = new TypedEmitter<EventMap>();
ee.on("click", (e) => e.x);          // typed
// ee.on("click", (e) => e.id);      // error — id not on click
ee.emit("hover", { id: "x" });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is a generic default type parameter?
// A: `function f<T = string>(x: T)` provides a default for T when not specified. Used for sensible defaults that callers can override.
// E: Common in React component props, hooks, and library APIs. Reduces the need to specify type args every time.
// code:
function arrayOf<T = string>(...items: T[]): T[] { return items; }
const a = arrayOf("a", "b");          // string[]
const b = arrayOf<number>(1, 2);       // number[]

// React props
interface Props<T = unknown> {
  data: T;
  render: (item: T) => JSX.Element;
}

// useState
function useState<T = undefined>(): [T | undefined, (v: T) => void];
function useState<T>(init: T): [T, (v: T) => void];
function useState<T>(init?: T): [T | undefined, (v: T) => void] {
  return [init, (v) => {}];
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you write a builder pattern with generics?
// A: Each builder method returns a new builder type that accumulates state. Generic parameters track which fields have been set.
// E: Type-level state machines. Powerful for ensuring required fields are set before `build()`.
// code:
class QueryBuilder<Set extends string = never> {
  private parts: Record<string, any> = {};

  from<T extends string>(table: T): QueryBuilder<Set | "from"> {
    this.parts.table = table;
    return this as any;
  }

  where(cond: string): QueryBuilder<Set | "where"> {
    this.parts.where = cond;
    return this as any;
  }

  // Only callable when "from" has been set
  build(this: QueryBuilder<"from" | Set>): string {
    return `SELECT * FROM ${this.parts.table}` + (this.parts.where ? ` WHERE ${this.parts.where}` : "");
  }
}

// new QueryBuilder().build();           // error — no "from"
new QueryBuilder().from("users").build();    // ok

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle generic inference that fails?
// A: Provide explicit type arguments, add constraints to guide inference, or use defaults. Sometimes a "phantom" param helps.
// E: Inference can fail when T appears only in return position — pass an argument that uses T to anchor inference.
// code:
// Inference fails — T only in return
function create<T>(): T {
  return {} as T;
}

const x = create();          // T = unknown
const y = create<User>();     // explicit

// Anchor with arg
function create2<T>(_proto?: T): T {
  return {} as T;
}
const u = create2({ name: "" });   // T inferred from arg

// Union narrowing — sometimes need explicit
function pick<T>(arr: T[]): T { return arr[0]; }
const single = pick([1, 2, 3]);            // number
const mixed = pick<string | number>([1, "a"]);  // explicit

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is type-level programming?
// A: Building computations on types — using conditional types, mapped types, infer, and recursion. Outputs new types based on inputs. Powerful but can be opaque.
// E: Used for type-safe DSLs, ORMs, validators. Trade-off: power vs readability and compiler performance.
// code:
// Type-level pipe
type Pipe<F extends ((arg: any) => any)[]> =
  F extends [(arg: infer A) => infer B, ...infer Rest]
    ? Rest extends ((arg: any) => any)[]
      ? Pipe<Rest> extends (arg: B) => infer R
        ? (arg: A) => R
        : never
      : (arg: A) => B
    : never;

// Recursive — sum tuple length
type Length<T extends unknown[]> = T["length"];
type L = Length<[1, 2, 3]>;       // 3

// Type-level number ops (limited)
type Inc<N extends number> = [...Array<N>, unknown]["length"];
type N1 = Inc<5>;     // 6 (with helper)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you debug complex generic types?
// A: Hover in IDE to see resolved types. Assign to type aliases for inspection. Use `// @ts-expect-error` to flag suspect spots. Use `tsc --traceResolution` for module issues.
// E: TypeScript playground is invaluable for isolated reproductions. For very complex types, simplify to find the failure point.
// code:
// Inspect via alias
type ComplexType = SomeUtility<Args>;
//   ^? hover here in IDE shows expanded type

// Force expansion
type Expand<T> = { [K in keyof T]: T[K] };
type Expanded = Expand<ComplexType>;     // hover shows full

// Sanity-check assignments
const test1: Expected = produced;        // type errors surface

// Use ts-toolbelt or type-fest for ready-made helpers
// import type { Get, Path } from "type-fest";

// Reduce complexity if compiler is slow
// - Avoid recursive types beyond ~5 levels
// - Cache intermediate types as aliases
// - Use type tests to verify behavior
