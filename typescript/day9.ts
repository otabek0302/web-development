// Interview Questions - Answers
// Day 9 (Easy) - Type Assertions & Casting

// Q: 1. What is a type assertion?
// A: `value as Type` (or older `<Type>value`) tells TS to treat a value as a specific type. Pure compile-time — no runtime check or conversion.
// E: A type assertion is NOT a cast in the C++/Java sense. It changes how TS sees the value; if you're wrong, runtime errors follow.
// code:
const el = document.getElementById("input");      // HTMLElement | null
const input = el as HTMLInputElement;              // assert
input.value = "hi";

// Older angle-bracket syntax (avoid in JSX/TSX)
const input2 = <HTMLInputElement>el;

// Best practice — combine with narrowing
if (el instanceof HTMLInputElement) el.value = "hi";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. When should you use `as`?
// A: When you know more than the compiler — DOM lookups, JSON.parse results, untyped library returns. Always last resort; prefer narrowing or schema validation.
// E: Frequent use of `as` is a smell. Validate at boundaries (zod, ajv) and trust types within the app.
// code:
// JSON parse — need to validate
const config = JSON.parse(json) as Config;        // unsafe — no runtime check
const config2 = ConfigSchema.parse(JSON.parse(json));   // safer with zod

// External APIs
const data = await fetch("/api").then(r => r.json()) as ApiResponse;

// DOM queries — TS can't know what's there
const btn = document.querySelector(".submit") as HTMLButtonElement;

// Test fixtures
const u = makeUser() as User;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is `as unknown as T` (double assertion) and when is it used?
// A: When asserting between unrelated types, TS forbids direct assertion. Going through `unknown` (or `any`) bypasses this — used as a last-resort escape hatch.
// E: A glaring sign of unsound code. Use only at integration boundaries with strict-mode reasoning.
// code:
// Direct — not allowed
// const x = "hi" as number;   // error: types don't overlap

// Through unknown
const x = "hi" as unknown as number;       // no error

// Real use case — generic coercion
function castAny<T>(value: unknown): T {
  return value as T;
}

// Mock test data
const fake = {} as unknown as User;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `as const`?
// A: Tells TS to infer the most specific (literal) type and make all properties readonly. Used to derive precise types from values, prevent widening, lock config objects.
// E: Powerful with `typeof` and `keyof` — derive union types from data without duplication.
// code:
// Without
const arr = [1, 2, 3];          // number[]
const config = { theme: "dark" };   // { theme: string }

// With `as const`
const arr2 = [1, 2, 3] as const;          // readonly [1, 2, 3]
const config2 = { theme: "dark" } as const; // { readonly theme: "dark" }

// Derive types
const ROLES = ["admin", "editor", "viewer"] as const;
type Role = typeof ROLES[number];          // "admin" | "editor" | "viewer"

const STATUS = { OK: 200, NOT_FOUND: 404 } as const;
type StatusCode = typeof STATUS[keyof typeof STATUS];   // 200 | 404

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between `as` and `<>` syntax?
// A: Both perform type assertions. `<Type>value` was the original syntax. `value as Type` works in JSX/TSX (where `<Type>` clashes with JSX tags). In TSX, only `as` is allowed.
// E: Use `as` exclusively for consistency. The two are equivalent in non-JSX contexts.
// code:
// Equivalent
const a = someValue as string;
const b = <string>someValue;     // error in .tsx

// In .tsx, `<string>x` parses as JSX
// const x = <string>"hi";      // JSX parsing — invalid

// Always use `as` in modern code

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is a const assertion on object properties?
// A: `as const` makes properties of an object literal readonly and gives them their narrowest type. Useful to lock entire config trees.
// E: Recursively applies — nested objects/arrays also become readonly with literal types.
// code:
const theme = {
  primary: "#000",
  spacing: [4, 8, 16],
  modes: { light: "#fff", dark: "#111" },
} as const;

// Resulting type:
// {
//   readonly primary: "#000";
//   readonly spacing: readonly [4, 8, 16];
//   readonly modes: { readonly light: "#fff"; readonly dark: "#111" };
// }

// theme.primary = "x";        // error
// theme.spacing[0] = 0;       // error

type Mode = keyof typeof theme.modes;   // "light" | "dark"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you safely cast `unknown` to a specific type?
// A: Use type guards or schema validation before asserting. Don't bypass `unknown` with `as` — that defeats its purpose.
// E: Pair `unknown` (incoming data) with a schema validator (zod, ajv) at boundaries. Inside the app, types are trusted.
// code:
// Bad — bypasses safety
function bad(x: unknown): User {
  return x as User;     // could be anything at runtime
}

// Good — type guard
function isUser(x: unknown): x is User {
  return typeof x === "object" && x !== null
    && "id" in x && typeof (x as any).id === "number"
    && "name" in x && typeof (x as any).name === "string";
}

function good(x: unknown): User {
  if (!isUser(x)) throw new Error("not a User");
  return x;       // narrowed via predicate
}

// Better — schema validator
import { z } from "zod";
const UserSchema = z.object({ id: z.number(), name: z.string() });
function safe(x: unknown): User {
  return UserSchema.parse(x);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is a "satisfies" operator?
// A: `value satisfies Type` checks that value matches Type WITHOUT widening the inferred type. Unlike a type annotation, the more specific inferred type is preserved for downstream use.
// E: TypeScript 4.9+. Useful for config objects where you want both type checking AND precise type inference.
// code:
type Palette = Record<string, string | [number, number, number]>;

// Annotation widens
const p1: Palette = {
  red: "#f00",
  blue: [0, 0, 255],
};
// p1.blue is widened to "string | [number, number, number]"

// satisfies preserves precision
const p2 = {
  red: "#f00",
  blue: [0, 0, 255],
} satisfies Palette;
// p2.blue: [number, number, number] — preserved!

const [r, g, b] = p2.blue;   // works
// const [r1, g1, b1] = p1.blue;   // error — could be string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you cast between primitive and wrapper types?
// A: `Number(x)`, `String(x)`, `Boolean(x)` are runtime conversions, not assertions. They actually change the value.
// E: Don't confuse `as Number` (TS assertion, no conversion) with `Number(x)` (runtime conversion). Strings → number: `parseInt`/`parseFloat`/`Number`.
// code:
// Runtime conversion
const n = Number("42");        // 42 (number)
const s = String(42);           // "42" (string)
const b = Boolean(0);           // false

// Type assertion — NOT a conversion
const fake = "42" as unknown as number;   // still "42" at runtime!
console.log(typeof fake);                  // "string"
console.log(fake.toFixed(2));              // crash — string.toFixed doesn't exist

// Coercion idioms
const n2 = +str;            // unary plus → number
const b2 = !!val;           // double negation → boolean
const s2 = `${num}`;        // template → string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What's the difference between type guards and type assertions?
// A: Type guards are runtime checks that narrow types in their truthy branch. Type assertions are pure compile-time — no runtime effect. Guards are safer; assertions are escape hatches.
// E: Always prefer guards. Use assertions only when you genuinely know more than the compiler can verify.
// code:
const value: unknown = getValue();

// Assertion — unsafe
const u = value as User;
u.name;       // typed; may crash if wrong

// Guard — safe
function isUser(x: unknown): x is User {
  return typeof x === "object" && x !== null && "id" in x;
}

if (isUser(value)) {
  value.name;     // narrowed safely
}

// Built-in guards
if (typeof value === "string") value.toUpperCase();
if (value instanceof Error) value.stack;
if ("name" in (value as object)) (value as any).name;

// `assert` functions also narrow but throw on fail
function assertUser(x: unknown): asserts x is User {
  if (!isUser(x)) throw new Error("not a User");
}
assertUser(value);
value.name;     // narrowed
