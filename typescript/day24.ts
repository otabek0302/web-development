// Interview Questions - Answers
// Day 24 (Hard) - Variance & Type Compatibility

// Q: 1. What is type compatibility in TypeScript?
// A: TypeScript uses STRUCTURAL typing — types are compatible if they have compatible shapes, regardless of declared names. A `Point` is assignable to anything with `{ x: number; y: number }`, even unrelated.
// E: Different from nominal typing (Java, C++). Powerful for flexibility but means accidentally compatible types can be assigned. Use branded types for nominal typing.
// code:
interface Point { x: number; y: number; }

const p: Point = { x: 1, y: 2 };

// Anything with x and y is assignable
const data = { x: 5, y: 10, z: 15 };
const p2: Point = data;        // ok — extra properties ignored after pass

// Branded types for nominal-like behavior
type UserId = number & { __brand: "UserId" };
type ProductId = number & { __brand: "ProductId" };

const u = 1 as UserId;
// const p3: ProductId = u;     // error — different brands

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is excess property checking?
// A: When passing an object literal to a typed location, TS errors on properties not in the target type. Variables don't get this check — only literal expressions.
// E: Catches typos and unintended fields. Bypass with intermediate variable, type assertion, or index signature on target.
// code:
interface User { id: number; name: string; }

// Object literal — checked
function create(u: User) {}
// create({ id: 1, name: "A", role: "admin" });   // error — role unknown

// Through variable — relaxed
const data = { id: 1, name: "A", role: "admin" };
create(data);                  // ok — extra "role" silently allowed

// Type assertion bypasses check
create({ id: 1, name: "A", role: "admin" } as User);   // ok

// Index signature relaxes
interface UserOpen {
  id: number;
  name: string;
  [extra: string]: any;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is covariance?
// A: A type is covariant in a position if subtyping is preserved — `Dog` is assignable to `Animal` implies `Dog[]` is assignable to `Animal[]`. Most container/output positions are covariant.
// E: Covariant for read positions. Reading a `Dog` from a `Dog[]` is safe to view as reading an `Animal`.
// code:
class Animal {}
class Dog extends Animal {}

const dogs: Dog[] = [new Dog()];
const animals: Animal[] = dogs;        // covariant — OK

// Read-only is also covariant
const r: ReadonlyArray<Animal> = [new Dog()];

// Function return types are covariant
type ReturnDog = () => Dog;
type ReturnAnimal = () => Animal;

const f1: ReturnDog = () => new Dog();
const f2: ReturnAnimal = f1;            // OK — Dog is an Animal

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is contravariance?
// A: A type is contravariant in a position if subtyping is REVERSED — `Animal` is assignable to `Dog` implies `(d: Dog) => void` is assignable to `(a: Animal) => void`. Function parameters are contravariant.
// E: Strict mode (`strictFunctionTypes`) enforces this. Without it, parameters are bivariant (loose).
// code:
class Animal {}
class Dog extends Animal {}

type DogHandler = (d: Dog) => void;
type AnimalHandler = (a: Animal) => void;

const handleAnimal: AnimalHandler = (a) => {};
const handleDog: DogHandler = handleAnimal;    // OK — contravariant

// Why? An animal handler can handle a dog (dogs are animals).
// But a dog handler can't handle just any animal.

// const reverse: AnimalHandler = handleDog;   // error in strict mode

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is bivariance and why is it dangerous?
// A: Bivariance means BOTH covariant and contravariant — both directions allowed, even when unsafe. TS uses bivariance for METHOD parameters by default (legacy).
// E: Causes unsoundness. `strictFunctionTypes: true` (in `strict`) makes function-type parameters contravariant; methods stay bivariant.
// code:
// Method (bivariant by default)
interface Handler {
  handle(a: Animal): void;
}

const dh: Handler = { handle: (d: Dog) => {} };   // OK in default
// At runtime, may be passed an Animal that's NOT a Dog → unsoundness

// Function property (contravariant in strict mode)
interface HandlerFn {
  handle: (a: Animal) => void;
}

// const dh2: HandlerFn = { handle: (d: Dog) => {} };   // error in strict

// Best practice: enable strictFunctionTypes
{
  "compilerOptions": { "strictFunctionTypes": true }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is invariance?
// A: A type position that's neither covariant nor contravariant — types must match exactly. Mutable fields are invariant. Read AND write positions can't safely vary.
// E: TS doesn't always enforce strict invariance — practical compromises. Watch for surprising mutations.
// code:
// Mutable field — should be invariant
class Animal {}
class Dog extends Animal {}

interface Cage<T> {
  contents: T;
}

// Hypothetically (TS allows this in some cases)
const dogCage: Cage<Dog> = { contents: new Dog() };
// const animalCage: Cage<Animal> = dogCage;   // unsafe!
// animalCage.contents = new Animal();           // breaks dog invariant

// TS prevents simple cases via excess property checks and structural matching

// In TS 4.7, you can mark variance explicitly
interface InvariantBox<in out T> { value: T; }
interface ReadOnlyBox<out T> { read(): T; }
interface WriteOnlyBox<in T> { write(t: T): void; }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you make a type "nominal" in TypeScript?
// A: Use branded types — intersect with a unique tag: `type UserId = number & { __brand: "UserId" }`. The brand makes it nominally distinct from plain `number`.
// E: Branded types prevent mixing values that share a base type (`UserId` vs `ProductId`). Common in domain modeling.
// code:
type Brand<T, B> = T & { __brand: B };

type UserId = Brand<number, "UserId">;
type ProductId = Brand<number, "ProductId">;

const u = 1 as UserId;
const p = 2 as ProductId;

function getUser(id: UserId) {}
getUser(u);              // ok
// getUser(p);            // error — wrong brand
// getUser(1);            // error — not branded

// Refined helper
function userId(n: number): UserId { return n as UserId; }
const u2 = userId(42);

// At runtime, brand is erased — pure compile-time check

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is structural assignability vs identity?
// A: Two distinct types with the same shape are STRUCTURALLY equal but not the SAME type. They're mutually assignable. TypeScript's type identity is via type names; equality is structural.
// E: Most code only cares about assignability. For nominal distinction, use branded types or unique symbols.
// code:
type A = { x: number };
type B = { x: number };

let a: A = { x: 1 };
let b: B = a;        // OK — structurally compatible

// Identity matters for some checks (mostly internal)
type Same<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;

type T1 = Same<A, B>;     // true (structurally equal)

// Branded for distinct identity
type Email = string & { __brand: "Email" };
type ZipCode = string & { __brand: "ZipCode" };

let e: Email = "x@y.com" as Email;
let z: ZipCode = "12345" as ZipCode;
// e = z;     // error — different brands

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do explicit variance annotations work (TS 4.7+)?
// A: `in T` (contravariant), `out T` (covariant), `in out T` (invariant) on type parameters. Helps the compiler enforce variance and produce clearer errors.
// E: Used in libraries with complex type relationships. Most app code doesn't need them.
// code:
// Producer — only outputs T (covariant)
interface Producer<out T> {
  get(): T;
}

// Consumer — only consumes T (contravariant)
interface Consumer<in T> {
  put(t: T): void;
}

// Both — invariant
interface Box<in out T> {
  value: T;
}

class Animal {}
class Dog extends Animal {}

const dogProducer: Producer<Dog> = { get: () => new Dog() };
const animalProducer: Producer<Animal> = dogProducer;   // OK (covariant)

const animalConsumer: Consumer<Animal> = { put: (a) => {} };
const dogConsumer: Consumer<Dog> = animalConsumer;       // OK (contravariant)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What's the difference between subtype, supertype, and assignability?
// A: A subtype has all the requirements of a supertype, plus extras. Assignability is the runtime question: can a value of type X be used where type Y is expected? Often = subtype, but TS has special cases (any, unknown, never).
// E: `any` is assignable to/from everything. `unknown` accepts anything but assigns to little. `never` assigns to anything but nothing assigns to it.
// code:
class Animal {}
class Dog extends Animal {}

// Dog is a subtype of Animal
const d: Animal = new Dog();        // assignable
// const a: Dog = new Animal();      // not assignable

// any — bypasses
const x: any = 42;
const y: string = x;                  // OK — any is the universal type

// unknown — top type
const u: unknown = 42;
// const z: string = u;               // error — must narrow

// never — bottom type
function fail(): never { throw new Error(); }
const k: number = fail();             // OK — never assigns to anything

// Hierarchy:
// never <: ... <: Dog <: Animal <: ... <: unknown
// any is special — assignable both ways
