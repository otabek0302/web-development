// Interview Questions - Answers
// Day 21 (Hard) - Template Literal Types

// Q: 1. What are template literal types?
// A: TypeScript 4.1+ feature that lets you build string types from string literals: `` `hello ${string}` ``. Combine with unions and conditional types for powerful string manipulation at the type level.
// E: Used for type-safe routing paths, event names, CSS units, SQL builders. Enables compile-time validation of string formats.
// code:
type Greeting = `hello ${string}`;
const g: Greeting = "hello world";        // ok
// const bad: Greeting = "hi world";       // error

type Locale = "en" | "fr" | "de";
type LocaleKey = `i18n.${Locale}`;        // "i18n.en" | "i18n.fr" | "i18n.de"

// Multiple interpolations
type Path = `/users/${string}/posts/${number}`;
const p: Path = "/users/alice/posts/42";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you derive types from string templates?
// A: Use `infer` inside the template type to extract parts. For instance, extracting parameters from a path string.
// E: Pattern match strings at the type level — same as a regex, but compile-time only.
// code:
// Extract param names from a path
type Params<S extends string> =
  S extends `${string}:${infer P}/${infer Rest}` ? P | Params<`/${Rest}`> :
  S extends `${string}:${infer P}` ? P :
  never;

type P1 = Params<"/users/:id">;                  // "id"
type P2 = Params<"/users/:userId/posts/:postId">; // "userId" | "postId"

// Type-safe pattern matching for params
function route<S extends string>(
  path: S,
  handler: (params: Record<Params<S>, string>) => void
) {}

route("/users/:id", (p) => p.id);
// route("/users/:id", (p) => p.foo);   // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you combine string template types with mapped types?
// A: Use template literals in the value position of a mapped type. Combined with key remapping (`as`), you can transform property names.
// E: Common for generating getter/setter signatures, redux action types, GraphQL field selectors.
// code:
type User = { id: number; name: string; email: string };

// Generate getters
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};

type UserGetters = Getters<User>;
// = { getId: () => number; getName: () => string; getEmail: () => string }

// Setters
type Setters<T> = {
  [K in keyof T as `set${Capitalize<string & K>}`]: (v: T[K]) => void;
};

// Combined
type Accessors<T> = Getters<T> & Setters<T>;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are the built-in string manipulation utilities?
// A: `Uppercase<S>`, `Lowercase<S>`, `Capitalize<S>`, `Uncapitalize<S>`. Operate on string literal types at the type level.
// E: Built-in since TS 4.1. Useful in template literal contexts for casing transformations.
// code:
type U = Uppercase<"hello">;            // "HELLO"
type L = Lowercase<"HELLO">;             // "hello"
type C = Capitalize<"hello">;            // "Hello"
type Un = Uncapitalize<"Hello">;         // "hello"

// Combine with template literals
type EventName<T extends string> = `on${Capitalize<T>}`;
type Click = EventName<"click">;         // "onClick"
type Hover = EventName<"hover">;         // "onHover"

// CamelCase → snake_case (advanced)
type CamelToSnake<S extends string> =
  S extends `${infer C}${infer Rest}`
    ? C extends Uppercase<C>
      ? `_${Lowercase<C>}${CamelToSnake<Rest>}`
      : `${C}${CamelToSnake<Rest>}`
    : "";

type Snake = CamelToSnake<"firstName">;   // "first_name"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you parse a path with template literal types?
// A: Use recursive conditional types with `infer` to extract path segments and parameters. Each step matches a portion and recurses.
// E: Used in routing libraries (Next.js, tRPC). Provides compile-time validation of params on routes.
// code:
type ExtractRouteParams<T extends string> =
  T extends `${string}:${infer Param}/${infer Rest}`
    ? { [K in Param]: string } & ExtractRouteParams<`/${Rest}`>
    : T extends `${string}:${infer Param}`
      ? { [K in Param]: string }
      : {};

type R1 = ExtractRouteParams<"/users/:id">;
// = { id: string }

type R2 = ExtractRouteParams<"/users/:userId/posts/:postId">;
// = { userId: string; postId: string }

// Type-safe link
function buildPath<T extends string>(
  template: T,
  params: ExtractRouteParams<T>
): string { /* ... */ return ""; }

buildPath("/users/:id", { id: "1" });          // ok
// buildPath("/users/:id", {});                 // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you make a type-safe SQL or query builder?
// A: Use template literal types with conditional types to validate and parse query strings at the type level. Heavy lift, but enables IDE autocomplete and compile errors for SQL.
// E: Tools like `kysely` and `drizzle` use this for typed queries without an ORM layer.
// code:
// Simplified: typed key in object lookup
type Get<O, P extends string> =
  P extends `${infer Key}.${infer Rest}`
    ? Key extends keyof O
      ? Get<O[Key], Rest>
      : never
    : P extends keyof O
      ? O[P]
      : never;

type Data = { user: { profile: { name: string; age: number } } };

type Name = Get<Data, "user.profile.name">;   // string
type Age = Get<Data, "user.profile.age">;     // number
// type X = Get<Data, "user.foo">;             // never

function get<O, P extends string>(obj: O, path: P): Get<O, P> {
  return path.split(".").reduce((o: any, k) => o?.[k], obj);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you validate string formats at the type level?
// A: Define a constraint with template literal types. The compiler accepts only matching literals. Combined with conditional types, you can validate complex formats.
// E: Useful for branded primitives (email, UUID, hex color). Note: not a full regex — limited pattern power.
// code:
type Email<S extends string> =
  S extends `${string}@${string}.${string}` ? S : never;

function send<S extends string>(to: Email<S>) {
  // accepts only strings matching email shape
}

send("a@b.com");       // ok
// send("invalid");    // error

// Hex color
type Hex = `#${string}`;
const c: Hex = "#fff";

// More precise — fixed length
type SixHex = `#${string}${string}${string}${string}${string}${string}`;

// SemVer
type SemVer = `${number}.${number}.${number}`;
const v: SemVer = "1.0.0";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What are the limits of template literal types?
// A: Recursion depth caps (~50 levels). Performance degrades with very deep types — slows compilation. Some patterns (proper regex, precise number checking) aren't expressible.
// E: Avoid extremely deep recursive types in hot type paths. Use type aliases to cache results. Profile with `tsc --extendedDiagnostics` if compilation slows.
// code:
// Recursive — fine for small inputs
type Reverse<S extends string> =
  S extends `${infer F}${infer Rest}` ? `${Reverse<Rest>}${F}` : "";

type R = Reverse<"hello">;     // "olleh"

// Fine for short strings; very long strings hit recursion limits

// Performance — cache via aliases
type Cached = ExpensiveType<Args>;     // computed once

// What you CAN'T do (easily)
// - Validate "string contains exactly 3 digits"
// - Generic regex matching

// Use schema validators (zod, ajv) for runtime validation

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you generate keys at the type level?
// A: Combine template literals, mapped types, and unions to derive new keys based on existing ones. Used to generate Redux action types, prefixed object keys, etc.
// E: Powerful for code generation at the type level — keeps types in sync without macros.
// code:
type Resource = "user" | "post" | "comment";
type Action = "create" | "update" | "delete";

type ActionType = `${Resource}/${Action}`;
// "user/create" | "user/update" | "user/delete" | "post/create" | ...

type StoreActions = { [K in ActionType]: (payload: any) => void };

// REST endpoints
type RESTOps<T extends string> = `GET /${T}` | `POST /${T}` | `DELETE /${T}/:id`;
type UserEndpoints = RESTOps<"users">;
// "GET /users" | "POST /users" | "DELETE /users/:id"

// Prefixed keys
type Prefixed<P extends string, T> = {
  [K in keyof T as `${P}_${string & K}`]: T[K];
};
type X = Prefixed<"user", { id: number; name: string }>;
// { user_id: number; user_name: string }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you use template literal types vs runtime validation?
// A: Template literal types catch errors at COMPILE time on string literals. They don't validate user-supplied strings at runtime. Use both: template types for compile-time confidence, schema validators for runtime input.
// E: Template literals are static — they don't run. For dynamic strings (form input, URL params), validate at the boundary with zod/yup/ajv.
// code:
// Compile-time only — string literals
type Path = `/users/${string}`;
const p1: Path = "/users/alice";   // checked at compile time

// At runtime, type assertions don't validate
const userInput = req.params.path;     // string from request
// const p2 = userInput as Path;        // unchecked — could be anything

// Combine — validate at boundary
import { z } from "zod";
const PathSchema = z.string().regex(/^\/users\/.+/);
const validated = PathSchema.parse(userInput);   // throws if invalid
const p3: Path = validated as Path;               // safe after validation

// Best practice: schema validators at IO boundaries; template types within app
