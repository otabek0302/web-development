// Interview Questions - Answers
// Day 8 (Easy) - Optional & Default Parameters

// Q: 1. How do you mark a function parameter as optional?
// A: Append `?` to the name: `function f(x?: number)`. The parameter type becomes `T | undefined`. Optional params must come AFTER required ones.
// E: Inside the function, the param's value may be undefined — use defaults, narrowing, or `??` to handle.
// code:
function greet(name: string, greeting?: string): string {
  return `${greeting ?? "Hello"}, ${name}`;
}

greet("Alice");                 // OK — greeting is undefined
greet("Alice", "Hi");           // OK
// greet();                      // error — name required

// Optional must come last
// function bad(a?: number, b: number) {}   // error
function ok(b: number, a?: number) {}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you provide default values for parameters?
// A: Use `=` after the type: `function f(x: number = 0)`. Defaults make the parameter optional in calls. Default expression runs each call.
// E: Defaults trigger only for `undefined`, not `null`. Default-valued params can be at ANY position (though usually last for clarity).
// code:
function greet(name: string, greeting: string = "Hello"): string {
  return `${greeting}, ${name}`;
}

greet("Alice");                  // "Hello, Alice"
greet("Alice", undefined);       // "Hello, Alice" — default triggered
greet("Alice", "Hi");            // "Hi, Alice"

// Default expression evaluated each call
function logEvent(msg: string, time: number = Date.now()): void {
  console.log(time, msg);
}

// In middle position (callers must pass undefined to skip)
function odd(a: string, b: string = "default", c: number) {}
odd("x", undefined, 1);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What's the difference between `?` and `= default`?
// A: `?` makes a param optional with no default — value is `undefined` when omitted. `= default` makes it optional AND substitutes the default for `undefined`. The implementation receives the default automatically.
// E: Use `?` when the missing case has its own logic. Use `=` when there's a sensible fallback value.
// code:
// Optional — handle undefined yourself
function f1(x?: number) {
  if (x === undefined) doDefault();
  else useValue(x);
}

// Default — TS handles undefined for you
function f2(x: number = 10) {
  useValue(x);    // x is always defined inside
}

// Combined? `?` is redundant with default — pick one
// function bad(x?: number = 10) {}   // error: cannot have both

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you destructure with defaults in TypeScript?
// A: Same as JS: `function f({ a = 1, b = 2 } = {})`. Annotate the parameter type explicitly when needed: `function f({ a, b }: { a?: number; b?: number } = {})`.
// E: Default object (`= {}`) lets caller omit the entire arg. Common pattern for options bags.
// code:
function fetchUser({
  id,
  include = ["posts"],
  retry = 3,
}: {
  id: number;
  include?: string[];
  retry?: number;
}): Promise<User> {
  // ...
  return null as any;
}

fetchUser({ id: 1 });
fetchUser({ id: 1, retry: 5 });

// Make the entire options object optional with default
function options({ a = 1, b = 2 } = {} as { a?: number; b?: number }) {}
options();
options({ a: 10 });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you handle optional properties in nested types?
// A: Use `?` at each level for partial nesting. Or use `Partial<T>` for fully-optional nested types. For deeper, recursive partials, use a custom `DeepPartial<T>`.
// E: Mind the difference between "deep partial" (every leaf optional) and "partial" (only top level).
// code:
type Settings = {
  theme: { mode: "light" | "dark"; accent: string };
  notifications: { email: boolean; sms: boolean };
};

// Top-level partial
type SettingsPatch = Partial<Settings>;
// theme and notifications optional, but if present, complete

// Deep partial
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

type DeepSettingsPatch = DeepPartial<Settings>;
// theme.mode etc. all optional independently

const patch: DeepSettingsPatch = {
  theme: { mode: "dark" },     // ok — accent missing
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle optional return values?
// A: Return type `T | undefined` (or `T | null` if you prefer). Callers must narrow before use. Or throw an error if the result is mandatory.
// E: Pick a convention: `undefined` for "not found / missing", `null` for "intentionally absent". Don't mix.
// code:
function findUser(id: number): User | undefined {
  return users.find(u => u.id === id);
}

const u = findUser(1);
if (u !== undefined) u.name;    // narrowed

// Or non-null assertion (when you're sure)
const u2 = findUser(1)!;          // type: User

// Throw instead — for required lookups
function getUser(id: number): User {
  const u = users.find(u => u.id === id);
  if (!u) throw new Error("not found");
  return u;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the non-null assertion operator (`!`)?
// A: `value!` tells TS that `value` is not null/undefined. No runtime check — just changes the static type.
// E: Use sparingly. If you're wrong, you get runtime errors with no warning. Prefer narrowing or explicit guards.
// code:
const el = document.getElementById("app");          // HTMLElement | null

// Risky non-null assertion
el!.innerHTML = "hi";

// Safer — narrow
if (!el) throw new Error("missing #app");
el.innerHTML = "hi";

// Useful in tests where you know setup ran
const u = users.find(u => u.id === 1)!;             // we know it exists in the test

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you use the nullish coalescing (`??`) operator with TypeScript?
// A: `a ?? b` returns `a` if not null/undefined; otherwise `b`. The result type is the non-nullish type of `a` plus `b`'s type.
// E: Different from `||` which falls through for any falsy value (`0`, `""`). Use `??` when only nullish should fall back.
// code:
function greet(name: string | null) {
  return `Hello, ${name ?? "stranger"}`;
}

const port: number = process.env.PORT ?? 3000;
// process.env.PORT is string | undefined → result: string | number

// vs ||
const port2 = parseInt(process.env.PORT) || 3000;   // wrong — also fires for 0
const port3 = parseInt(process.env.PORT) ?? 3000;   // 0 is preserved

// Optional chaining + nullish
const value = config?.api?.url ?? "default";

// Logical assignment
let x: number | undefined;
x ??= 10;   // assign 10 only if nullish

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you make required parameters become optional via destructuring?
// A: Wrap them in a single options object with a default of `{}`. Inside, mark fields optional with `?` or defaults.
// E: Common in libraries — single options object scales better than positional args.
// code:
// Original positional
function fetchUser(id: number, retry: number, include: string[]) {}

// Options bag — all named, partial defaults
function fetchUser2(opts: {
  id: number;
  retry?: number;
  include?: string[];
}) {
  const { id, retry = 3, include = [] } = opts;
}

fetchUser2({ id: 1 });
fetchUser2({ id: 1, retry: 5 });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you type a function with both required and optional parts?
// A: Required params first, then optional with `?` or defaults. For complex APIs, pass an options object. For variadic, use rest params.
// E: Don't have many positional params — readers can't tell what each is. Use options objects when there are >2 args.
// code:
function send(
  to: string,                          // required
  message: string,                     // required
  subject: string = "(no subject)",   // default
  attachments?: string[],              // optional
  retries: number = 3,                 // default after optional — caller must pass undefined to skip
): void {}

send("a@b.com", "hi");
send("a@b.com", "hi", "Greetings");
send("a@b.com", "hi", "Greetings", ["file.pdf"]);
send("a@b.com", "hi", undefined, undefined, 5);   // awkward!

// Better — options
function send2(opts: {
  to: string;
  message: string;
  subject?: string;
  attachments?: string[];
  retries?: number;
}) {}

send2({ to: "a@b.com", message: "hi", retries: 5 });
