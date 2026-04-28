// Interview Questions - Answers
// Day 3 (Easy) - Interfaces

// Q: 1. What is an interface?
// A: A way to describe the shape of an object — its properties, types, and method signatures. Like a contract that classes/objects can implement or match.
// E: Interfaces are erased at compile time — they don't exist at runtime. Use to enforce structure without runtime overhead.
// code:
interface User {
  id: number;
  name: string;
  email: string;
}

const u: User = { id: 1, name: "Alice", email: "a@b.com" };
// const bad: User = { id: 1, name: "Alice" };   // missing email

function greet(user: User) {
  return `Hello, ${user.name}`;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the difference between `interface` and `type`?
// A: Both describe object shapes and are interchangeable for that purpose. Differences: `interface` supports declaration merging and `extends`; `type` supports unions, intersections, primitives, and is more flexible.
// E: Pick one and stay consistent. Common convention: `interface` for objects/classes; `type` for unions, primitives, mapped/conditional types.
// code:
// interface
interface User {
  name: string;
}
interface User {     // declaration merging — same name combines
  age: number;
}
const u: User = { name: "A", age: 30 };

// type — no merging
type User2 = { name: string };
// type User2 = { age: number };   // error: duplicate

// type — flexible
type ID = string | number;
type Pair = [number, number];
type Func = (n: number) => string;

// Extension
interface Admin extends User { role: string; }
type Admin2 = User & { role: string };   // intersection

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you make properties optional or readonly?
// A: `?` after the name makes a property optional (can be undefined). `readonly` prevents reassignment after initialization.
// E: `?` and `| undefined` are subtly different — `?` allows the property to be missing entirely; `| undefined` requires the key to exist with explicit undefined.
// code:
interface User {
  readonly id: number;     // can't reassign
  name: string;
  age?: number;             // optional
  email: string | undefined; // required key, value can be undefined
}

const u: User = { id: 1, name: "A", email: undefined };
// u.id = 2;                // error — readonly
// u.email — must exist; u.age — can be missing

// Optional vs undefined
const ok1: User = { id: 1, name: "A", email: "x@y.com" };
const ok2: User = { id: 1, name: "A", email: undefined };  // explicit undefined
// const bad: User = { id: 1, name: "A" };                  // email missing

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you extend an interface?
// A: `interface B extends A` makes B inherit all of A's members. Multiple inheritance with `extends A, B`. Fields can be narrowed (override) but not contradicted.
// E: Use to compose types incrementally. Same effect as `type B = A & {...}` but with clearer semantics for objects.
// code:
interface Animal {
  name: string;
}

interface Dog extends Animal {
  breed: string;
}

const d: Dog = { name: "Rex", breed: "Lab" };

// Multiple
interface Trackable { id: string; }
interface Timestamped { createdAt: Date; }
interface Entity extends Trackable, Timestamped {
  data: unknown;
}

// Override / narrow
interface Base { x: string | number; }
interface Specific extends Base { x: string; }   // narrowed

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you type a function in an interface?
// A: Three forms: method shorthand (`greet(name: string): string`), property with function type (`greet: (name: string) => string`), or call signature (`(name: string): string` for "this object is callable").
// E: Method shorthand and property form are nearly equivalent (one subtle bivariance difference). Call signatures make objects act as callable functions.
// code:
interface Logger {
  log(msg: string): void;                       // method shorthand
  warn: (msg: string) => void;                  // property form
  prefix: string;
}

const l: Logger = {
  prefix: "[log]",
  log(msg) { console.log(this.prefix, msg); },
  warn: (msg) => console.warn("[warn]", msg),
};

// Callable
interface Adder {
  (a: number, b: number): number;    // call signature
  description: string;                 // can also have props
}

const add: Adder = ((a, b) => a + b) as Adder;
add.description = "adds two numbers";
add(1, 2);   // 3

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are index signatures?
// A: Allow types to describe objects with dynamic keys: `{ [key: string]: ValueType }`. The index can be `string`, `number`, or a literal/symbol type.
// E: Use sparingly — losing key-specific types. `Record<K, V>` is the more common modern equivalent.
// code:
interface Dict {
  [key: string]: string;
}
const d: Dict = { foo: "bar" };
d.anything = "ok";

// Mixed — fixed + dynamic
interface User {
  id: number;                   // fixed
  [extra: string]: any;         // arbitrary extras
}

// Number index — for arrays/lists
interface NumberList {
  [index: number]: number;
  length: number;
}

// Modern: Record
type Scores = Record<string, number>;
const s: Scores = { math: 90, science: 85 };

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How does declaration merging work with interfaces?
// A: Multiple `interface X {}` declarations with the same name are merged into one combined interface. Members are unioned. Useful for extending third-party types.
// E: Type aliases don't support this. Common use: augmenting `Window`, `Express.Request`, etc.
// code:
interface Box {
  width: number;
}
interface Box {
  height: number;
}
// Box is now: { width: number; height: number }

const b: Box = { width: 10, height: 20 };

// Augmenting Express Request
declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: string };
    }
  }
}

// Now in any file:
app.get("/", (req, res) => {
  req.user?.id;        // typed
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do classes implement interfaces?
// A: `class Foo implements Iface` declares that Foo provides all of Iface's members. The compiler checks the class matches; runtime is unchanged.
// E: `implements` is a check, not inheritance — classes don't get methods from the interface. Multiple interfaces allowed.
// code:
interface Greeter {
  greet(name: string): string;
}

interface Logger {
  log(msg: string): void;
}

class ConsoleLogger implements Greeter, Logger {
  greet(name: string) { return `Hi, ${name}`; }
  log(msg: string)    { console.log(msg); }
}

// Doesn't have to be a class
const obj: Greeter = {
  greet(name) { return `Hi, ${name}`; },
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. Can interfaces describe arrays and tuples?
// A: Yes. Interfaces with number index signatures work for arrays, but `T[]` or `Array<T>` is far more common. Tuples are best expressed as `[T, U]` directly.
// E: You'll rarely use interfaces for arrays — the built-in syntax wins for clarity.
// code:
// Array via interface — uncommon
interface NumArray {
  length: number;
  [index: number]: number;
}

// Preferred
type NumArray2 = number[];
type NumArray3 = Array<number>;

// Tuple — interface form is awkward
interface Pair { 0: string; 1: number; length: 2; }
type Pair2 = [string, number];     // preferred

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is the `Pick`, `Omit`, `Partial`, `Required` utility for interfaces?
// A: Built-in transformers. `Partial<T>`: all props optional. `Required<T>`: all required. `Pick<T, K>`: subset of T's keys. `Omit<T, K>`: T minus given keys. Apply to interfaces or types.
// E: Avoid duplicating type definitions. Build derived types from a single source of truth.
// code:
interface User {
  id: number;
  name: string;
  email: string;
  age?: number;
}

type CreateUser = Omit<User, "id">;             // no id (server assigns)
type UpdateUser = Partial<Omit<User, "id">>;    // all optional, no id
type UserSummary = Pick<User, "id" | "name">;   // just id and name
type StrictUser = Required<User>;                // age now required

// In function signatures
function update(id: number, patch: Partial<User>) { /* ... */ }
function summary(u: User): Pick<User, "id" | "name"> {
  return { id: u.id, name: u.name };
}
