// Interview Questions - Answers
// Day 6 (Easy) - Enums

// Q: 1. What is an enum?
// A: A named set of constants. TypeScript provides numeric and string enums. They create both a type AND a runtime object — unlike most TS features, enums emit JS code.
// E: String enums are recommended — readable, debuggable, stable IDs. Numeric enums auto-increment but are fragile (reordering changes values).
// code:
enum Direction {
  Up,
  Down,
  Left,
  Right,
}

Direction.Up;        // 0
Direction.Down;      // 1
Direction[0];        // "Up" (reverse mapping for numeric)

// String enum
enum Status {
  Active = "ACTIVE",
  Inactive = "INACTIVE",
  Banned = "BANNED",
}

Status.Active;       // "ACTIVE"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What's the difference between numeric and string enums?
// A: Numeric: auto-incrementing integers (0, 1, 2 by default). Have a reverse mapping (`E[0] === "First"`). String: explicit string values; no reverse mapping; better for serialization.
// E: Use string enums for any value crossing process boundaries (API, DB, file). Numeric enums hide intent and break when reordered.
// code:
// Numeric — auto-increment
enum Level { Low, Medium, High }   // 0, 1, 2

// Numeric — explicit
enum Code { OK = 200, NotFound = 404, Error = 500 }

// Reverse mapping (numeric only)
Level[0];                  // "Low"
Code[404];                 // "NotFound"

// String — no reverse mapping
enum Role { Admin = "admin", User = "user" }
Role.Admin;                // "admin"
// Role["admin"];          // not auto-mapped

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are the downsides of enums?
// A: They emit runtime code (extra bundle size). Numeric enums break under reordering. They behave unlike other TS features. Enum types aren't the same as union types — interop quirks.
// E: Many teams prefer string literal unions or `as const` objects over enums. Plain JS, easier to refactor, no runtime overhead.
// code:
// Enum — emits code
enum Role { Admin = "admin", User = "user" }
// Output JS:
// var Role; (function (Role) { Role["Admin"] = "admin"; ... })(Role || (Role = {}));

// Alternative — string union
type Role2 = "admin" | "user";
const r: Role2 = "admin";    // no runtime cost

// Alternative — as const object
const ROLES = { Admin: "admin", User: "user" } as const;
type Role3 = typeof ROLES[keyof typeof ROLES];   // "admin" | "user"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `const enum`?
// A: A fully inlined enum — uses are replaced by the literal value at compile time, with no runtime object generated. Smaller output, no enum lookup overhead.
// E: Disabled in `isolatedModules` mode (used by Babel, esbuild, ts-jest). Limits portability; many teams avoid them.
// code:
const enum Status {
  Active = "ACTIVE",
  Inactive = "INACTIVE",
}

const s = Status.Active;
// Compiled to:
// const s = "ACTIVE";   /* Active */

// No Status object exists at runtime
// Object.values(Status);   // error

// Limitations:
// - Doesn't work with isolatedModules (most modern bundlers)
// - Can't iterate keys/values

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you iterate over enum values?
// A: For string enums, iterate `Object.values(E)`. For numeric enums, you must filter — `Object.values(E)` includes both forward and reverse keys.
// E: This awkwardness is another reason string enums are preferred. With `as const` objects, iteration is straightforward.
// code:
enum Role { Admin = "admin", User = "user", Guest = "guest" }

Object.values(Role);    // ["admin", "user", "guest"]
Object.keys(Role);       // ["Admin", "User", "Guest"]

// Numeric — has duplicates
enum N { A, B, C }
Object.values(N);        // ["A", "B", "C", 0, 1, 2]
const numericValues = Object.values(N).filter(v => typeof v === "number");

// `as const` alternative
const ROLES = { Admin: "admin", User: "user" } as const;
Object.values(ROLES);    // ["admin", "user"]
Object.keys(ROLES);       // ["Admin", "User"]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How are enums compared?
// A: With `===`. String enum members are strings under the hood; numeric are numbers. Comparing across different enums (even with same values) requires type assertions.
// E: TS prevents accidental cross-enum comparisons — they're nominally typed, even if structurally equal.
// code:
enum A { X = "x" }
enum B { X = "x" }

const a = A.X;
// a === B.X;           // error — different enum types
a === A.X;              // ok — true

// Compare to literal
function check(s: A) {
  if (s === A.X) { /* */ }
}

// String comparison through `as` cast (for legacy interop)
const s = "x" as A.X;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. Can enum members be computed?
// A: Yes — values can be expressions, but only constants and prior enum members in `const enum` mode. Regular enums allow runtime computation.
// E: Avoid runtime-computed values in regular enums — they break the predictable mapping.
// code:
// Constant expressions
enum FileAccess {
  None,
  Read = 1 << 1,            // 2
  Write = 1 << 2,            // 4
  ReadWrite = Read | Write,  // 6
}

// Computed (regular enum only)
const baseValue = 100;
enum Status {
  OK = baseValue + 1,        // computed at runtime
  Failed = baseValue + 2,
}

// Mixed (string + number) — allowed but discouraged
enum Mixed {
  No = 0,
  Yes = "YES",   // last must be initialized for string
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. When should you use enums vs string literal unions?
// A: Use string literal unions when you want a lightweight, tree-shakable, JS-friendly type. Use enums when you need a runtime object with named members or namespacing.
// E: For most modern code, string unions or `as const` objects are simpler. Enums shine in long-lived APIs where you want named constants that can be referenced.
// code:
// Lightweight: string union
type Direction = "up" | "down" | "left" | "right";

function move(d: Direction) {}
move("up");

// With named constants — `as const`
const DIRECTIONS = {
  Up: "up",
  Down: "down",
  Left: "left",
  Right: "right",
} as const;
type Direction2 = typeof DIRECTIONS[keyof typeof DIRECTIONS];

move(DIRECTIONS.Up);

// Enum — heavier, but with namespacing benefit
enum DirectionEnum { Up = "up", Down = "down" }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you use enums with object keys?
// A: Use the enum type as the key constraint: `Record<MyEnum, ValueType>`. Forces complete coverage. Useful for state→message maps, config tables.
// E: TypeScript checks every enum member is present — refactor-safe. Adding a new enum member triggers errors everywhere requiring that member.
// code:
enum Status { Active, Inactive, Banned }

const labels: Record<Status, string> = {
  [Status.Active]: "active user",
  [Status.Inactive]: "inactive user",
  [Status.Banned]: "banned user",
};
// Adding Status.Pending would force adding a label

// Partial — for incomplete maps
const overrides: Partial<Record<Status, string>> = {
  [Status.Banned]: "banned-customized",
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you migrate from enums to string literal unions?
// A: Define the union, replace usages, optionally keep an `as const` object for namespaced access.
// E: Migration is mechanical — most lookups and switches work unchanged. Use codemods or manual find-and-replace for large codebases.
// code:
// Before
enum Role { Admin = "admin", User = "user", Guest = "guest" }
function check(r: Role) {
  if (r === Role.Admin) {}
}

// After
const Role = { Admin: "admin", User: "user", Guest: "guest" } as const;
type Role = typeof Role[keyof typeof Role];

function check(r: Role) {
  if (r === Role.Admin) {}    // same usage
}

// Or pure union
type Role2 = "admin" | "user" | "guest";
function check2(r: Role2) {
  if (r === "admin") {}        // direct strings
}
