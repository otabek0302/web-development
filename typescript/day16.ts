// Interview Questions - Answers
// Day 16 (Medium) - Intersection Types & Composition

// Q: 1. What is an intersection type?
// A: `A & B` produces a type with ALL properties of both A and B. Used to compose types — adding capabilities, mixing in props.
// E: Conflicting property types create `never` for that property. Order doesn't matter — `A & B` = `B & A`.
// code:
type Named = { name: string };
type Aged = { age: number };

type Person = Named & Aged;
// = { name: string; age: number }

const p: Person = { name: "Alice", age: 30 };

// Multiple
type Identifiable = { id: number };
type Timestamped = { createdAt: Date };
type Auditable = { updatedBy: string };

type Entity = Identifiable & Timestamped & Auditable;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How does intersection differ from union?
// A: Intersection (`&`): values must satisfy BOTH types — combines properties. Union (`|`): values may satisfy EITHER type — only common properties accessible without narrowing.
// E: Intersections widen properties (must have all); unions narrow access (only common). Both compose, but in opposite directions.
// code:
type A = { x: number; y: string };
type B = { y: string; z: boolean };

// Intersection — all properties from both
type AB = A & B;
// = { x: number; y: string; z: boolean }

// Union — only common properties accessible
type AorB = A | B;
const v: AorB = getValue();
v.y;          // ok — common property
// v.x;       // error — only on A
// v.z;       // error — only on B

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What happens when intersected types have conflicting properties?
// A: For incompatible primitive types, the result is `never` — that property can never be assigned. For compatible (overlapping) types, the result is the intersection of their constraints.
// E: This is why intersections of unrelated structural types can be impossible. Types should compose meaningfully.
// code:
type A = { x: string };
type B = { x: number };

type AB = A & B;
// = { x: string & number } = { x: never }

// You can never construct an AB
// const v: AB = { x: ... };  // x is never — no value works

// Compatible
type C = { x: "yes" | "no" };
type D = { x: "yes" | "maybe" };
type CD = C & D;
// x: "yes" (the only overlap)

// Methods overload-merge (subtle)
type F1 = (x: string) => void;
type F2 = (x: number) => void;
type Both = F1 & F2;   // can be called with string OR number

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do mixins use intersections?
// A: Mixins compose behaviors by intersecting types. A function takes a class and returns a subclass with extra capabilities. The combined type is an intersection.
// E: Pattern: factory functions that take a base class and return an extended class. Cleaner than multiple inheritance.
// code:
type Constructor<T = {}> = new (...args: any[]) => T;

function Loggable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    log(msg: string) { console.log(msg); }
  };
}

function Trackable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    track(event: string) { /* ... */ }
  };
}

class User {
  constructor(public name: string) {}
}

class TrackedLoggableUser extends Trackable(Loggable(User)) {}

const u = new TrackedLoggableUser("Alice");
u.name; u.log("hi"); u.track("login");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you "extend" a type with extra properties?
// A: Two ways: intersection `T & { extra: ... }` or `interface Extended extends Base { extra: ... }`. Functionally similar; intersections are more flexible.
// E: Interfaces support declaration merging; intersections work with any types (unions, primitives). Pick based on context.
// code:
type User = { id: number; name: string };

// Intersection
type UserWithRole = User & { role: string };

// Interface extends
interface UserWithRole2 extends User { role: string; }
// (User must be an interface or compatible type)

// Or with type alias
type WithRole<T> = T & { role: string };
type Admin = WithRole<User>;     // { id: number; name: string; role: string }

// In generics
function withId<T>(obj: T): T & { id: string } {
  return { ...obj, id: crypto.randomUUID() };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is intersection's role in conditional types?
// A: Used to add properties to types that satisfy a condition. Combined with mapped types, lets you augment specific union members.
// E: Common in branded types, type-level math, and DSL building.
// code:
// Add "id" to all object members of a union
type WithId<T> = T extends object ? T & { id: number } : T;

type X = WithId<{ name: string } | string>;
// = ({ name: string } & { id: number }) | string

// Branded types
type Brand<T, B> = T & { __brand: B };
type Email = Brand<string, "Email">;
type UserId = Brand<number, "UserId">;

const e = "a@b.com" as Email;
const id = 42 as UserId;

function send(email: Email) {}
// send("hello");      // error — not branded
send(e);                 // ok

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is type composition vs inheritance?
// A: Composition: build complex types from small pieces via intersections. Inheritance: extend interfaces/classes hierarchically. Composition is more flexible for types.
// E: TypeScript's structural typing favors composition. Interfaces/classes use `extends`; type aliases use `&`.
// code:
// Composition (recommended)
type Loggable = { log(msg: string): void };
type Trackable = { track(event: string): void };
type Named = { name: string };

type Service = Loggable & Trackable & Named;

const s: Service = {
  name: "auth",
  log(m) {},
  track(e) {},
};

// Inheritance
interface ILoggable { log(msg: string): void; }
interface IService extends ILoggable, Trackable, Named {}

// Both are valid; composition is often more flexible in code that consumes types

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you intersect generic types?
// A: Use `T & U` where T and U are type parameters. Useful in HOFs that combine a base shape with extras (decorators, builders).
// E: Constraints (`T extends Base`) ensure both types make sense together.
// code:
function combine<A, B>(a: A, b: B): A & B {
  return { ...a, ...b };
}

const c = combine({ x: 1 }, { y: "hi" });
// c: { x: number; y: string }

// With constraints
function withDefaults<T extends object, D extends object>(
  obj: T,
  defaults: D
): T & D {
  return { ...defaults, ...obj };
}

// Decorators
function withTimestamp<T>(obj: T): T & { timestamp: number } {
  return { ...obj, timestamp: Date.now() };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do intersections distribute over unions?
// A: `(A | B) & C` distributes to `(A & C) | (B & C)`. Each union member is intersected with C separately.
// E: Important for understanding generated types when mixing intersections and discriminated unions.
// code:
type Shape = { kind: "circle" } | { kind: "square" };
type Stamped = Shape & { id: number };
// = ({ kind: "circle" } & { id: number }) | ({ kind: "square" } & { id: number })
// = { kind: "circle"; id: number } | { kind: "square"; id: number }

// Verify
function f(s: Stamped) {
  s.id;            // always present
  if (s.kind === "circle") s.kind;
}

// Useful pattern — augment all union variants
type WithMeta<T> = T extends any ? T & { meta: string } : never;
type StampedShape = WithMeta<Shape>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you use intersections vs interface extension?
// A: Both work for object types. Intersections are more flexible (handle any types, not just object/interface). Interfaces support declaration merging and are the standard for class implementation.
// E: Style preference. Many teams use interfaces for objects, type aliases (with intersections) for everything else.
// code:
// Object types — both work
type A1 = { a: number } & { b: string };

interface A2 { a: number; b: string; }
interface A2 extends OtherInterface {}    // extension

// Functions — type alias often required
type Handler = ((e: Event) => void) & { displayName?: string };
// can't easily do this with interface

// Unions — type alias only
type Status = "ok" | "fail";
// interface can't represent unions

// Recommended: interfaces for "shapes/contracts", types for "computations and unions"
