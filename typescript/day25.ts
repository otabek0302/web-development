// Interview Questions - Answers
// Day 25 (Hard) - Branded & Opaque Types

// Q: 1. What is a branded type?
// A: A type with a "brand" — a phantom property — that distinguishes it from structurally identical types. Lets you use plain values (numbers, strings) but treat them as distinct types.
// E: TypeScript is structural; branded types simulate nominal typing for safety. Common for IDs, units, validated values.
// code:
type Brand<T, B extends string> = T & { readonly __brand: B };

type UserId = Brand<number, "UserId">;
type OrderId = Brand<number, "OrderId">;

const u = 1 as UserId;
const o = 2 as OrderId;

function getUser(id: UserId) {}
getUser(u);              // ok
// getUser(o);            // error — different brand
// getUser(1);            // error — number not branded

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you create branded types safely?
// A: Use a constructor function that validates input and casts to the branded type. The cast is the boundary — only valid values get branded.
// E: Hide the brand creation inside a module so callers can't bypass validation. Combine with schema validators (zod) at IO boundaries.
// code:
type Email = string & { readonly __brand: "Email" };

function makeEmail(s: string): Email {
  if (!/.+@.+\..+/.test(s)) throw new Error("invalid email");
  return s as Email;
}

const e = makeEmail("alice@example.com");
function send(to: Email, body: string) {}
send(e, "hi");
// send("hi", "msg");    // error — not branded

// With zod
import { z } from "zod";
const EmailSchema = z.string().email().brand<"Email">();
type Email2 = z.infer<typeof EmailSchema>;
const e2 = EmailSchema.parse("a@b.com");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is an opaque type?
// A: A type whose underlying representation is hidden from consumers. Branded types are one form. Opaque types prevent accidental construction or casting outside the module.
// E: Stronger than branding — even with `as`, you can't easily create the type without going through the constructor. Useful for security-sensitive types.
// code:
// In a module — opaque
declare const opaque: unique symbol;
type Opaque<T, K> = T & { readonly [opaque]: K };

type Token = Opaque<string, "Token">;

// Constructor — only place to create
export function token(s: string): Token {
  // validate
  return s as Token;
}

// Outside the module:
// const t: Token = "abc";      // error — symbol can't be matched
// const t = "abc" as Token;     // even cast is awkward

// Within the module — clear cast available
// type Email = ... — strong nominal isolation

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are the trade-offs of branded types?
// A: Pros: catch type confusion at compile time, no runtime cost (brand is erased). Cons: requires casts (potential bypass), no guarantees in third-party code, slightly verbose.
// E: Reasonable when you want compile-time safety for primitives. Don't replace runtime validation — brand only AFTER validating.
// code:
// Pros — catch bugs
type CelsiusTemp = Brand<number, "C">;
type FahrenheitTemp = Brand<number, "F">;

function fromC(c: CelsiusTemp): FahrenheitTemp {
  return ((c * 9 / 5) + 32) as FahrenheitTemp;
}

const c = 100 as CelsiusTemp;
fromC(c);              // ok
// fromC(212);          // error — not branded

// Cons — cast can bypass
const sneaky = "hello" as unknown as CelsiusTemp;     // bad cast
fromC(sneaky);         // compiles, runtime garbage

// Solution — make casts harder via opaque types or factory functions

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do branded types interact with arithmetic?
// A: Operations on branded numbers usually return plain numbers — the brand is erased by `+`, `-`, etc. You must re-brand the result.
// E: Some libraries provide branded arithmetic helpers. Or design your domain so operations stay within branded space (rate × time → distance, etc.).
// code:
type Meters = Brand<number, "m">;
type Feet = Brand<number, "ft">;

const m = 100 as Meters;
const m2 = m + 1;          // m2: number — brand lost!

// Re-brand
const m3 = (m + 1) as Meters;

// Helper
function addMeters(a: Meters, b: Meters): Meters {
  return (a + b) as Meters;
}

// Or use a class wrapper for full safety (more verbose)
class Distance<U extends string> {
  constructor(public value: number, public unit: U) {}
  add(other: Distance<U>) { return new Distance(this.value + other.value, this.unit); }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do branded types compare to enums?
// A: Enums create a closed set of named constants. Branded types create a single nominal type with arbitrary values. Different problems: enums are for fixed sets; brands for primitive type discrimination.
// E: Use enums (or string unions) for finite domains. Use brands when the underlying type is open (any number, any string).
// code:
// Enum — closed set
enum Role { Admin = "admin", User = "user" }

// Branded — open set with discrimination
type UserId = Brand<number, "UserId">;
const u = 1 as UserId;            // any number can become UserId
const u2 = 99999 as UserId;

// Combined — branded enum-like union
type Tier = "free" | "pro" | "enterprise";
type Branded<T extends Tier> = T & { __brand: "Tier" };

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you write a generic branded type helper?
// A: Use a phantom property with a unique key (string literal or unique symbol). Wrap in a generic helper for reuse.
// E: `T & { __brand: B }` is the simplest; using a unique symbol is more isolated. Pick what fits your codebase.
// code:
// Simple
type Brand<T, B extends string> = T & { readonly __brand: B };

type Email = Brand<string, "Email">;
type Hash = Brand<string, "Hash">;
type Slug = Brand<string, "Slug">;

// With unique symbol — more isolated
declare const brand: unique symbol;
type StrongBrand<T, B> = T & { readonly [brand]: B };

type Token = StrongBrand<string, "Token">;
// Can't accidentally collide because symbol is unique

// In a library
// Export only the constructor; never the brand symbol

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you use branded types with libraries like zod?
// A: Zod has built-in `.brand()` to add a brand to a schema's inferred type. Validates AND brands in one step.
// E: Bridges runtime validation and compile-time nominal typing. Idiomatic in modern TS apps.
// code:
import { z } from "zod";

const EmailSchema = z.string().email().brand<"Email">();
type Email = z.infer<typeof EmailSchema>;

function send(to: Email) {}

const e = EmailSchema.parse(req.body.email);    // validated + branded
send(e);

// Multi-field
const UserSchema = z.object({
  id: z.number().brand<"UserId">(),
  email: z.string().email().brand<"Email">(),
});
type User = z.infer<typeof UserSchema>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do branded types help with API safety?
// A: Use brands to mark "validated" or "sanitized" values. Functions that accept the branded type can trust the value met the validation contract. Forces validation before use.
// E: A common pattern: `RawString` → `Email` after validation. Type system tracks where values were validated.
// code:
type Raw<T extends string> = string;            // unvalidated
type Validated<T extends string> = string & { readonly __validated: T };

function validateEmail(s: string): Validated<"Email"> {
  if (!/.+@.+\..+/.test(s)) throw new Error("invalid email");
  return s as Validated<"Email">;
}

function sendEmail(to: Validated<"Email">, subject: string) {
  // confident `to` is a valid email format
}

// Pipeline
const raw = req.body.email as Raw<"Email">;
const validated = validateEmail(raw);
sendEmail(validated, "hi");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are the limitations of branded types?
// A: They're compile-time only — no runtime guarantees. Casts (`as`) bypass them. Can't differentiate types created in different libraries (each defines its own brand). Slightly verbose for casual use.
// E: Pair with runtime validation for real safety. Use sparingly — too many brands hurt readability.
// code:
// Bypass via cast — pure trust
const fake = "garbage" as Email;
send(fake);                // compiles, runtime crash possible

// Two libraries' brands don't interop
// libA exports type Email = string & { __brand: "Email" };
// libB exports type Email = string & { __brand: "Email" };
// Even with same brand string, they're different types if symbols differ

// Verbose for trivial uses
type ID = Brand<number, "ID">;
function get(id: ID) {}
get(1 as ID);             // ok but noisy

// Best practice
// - Brand at boundaries (validators, parsers)
// - Trust within app
// - Don't brand transient values
