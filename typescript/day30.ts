// Interview Questions - Answers
// Day 30 (Hard) - Advanced Design Patterns in TypeScript

// Q: 1. How do you implement the Builder pattern with TypeScript?
// A: Each builder method returns a new builder type with updated state. Generic parameters track which fields have been set, preventing `build()` until all required fields are present.
// E: Type-level state machine. Compile-time enforcement of construction order.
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

  build(this: QueryBuilder<"from" | Set>): string {
    return `SELECT * FROM ${this.parts.table}` +
           (this.parts.where ? ` WHERE ${this.parts.where}` : "");
  }
}

new QueryBuilder().from("users").where("age > 18").build();      // ok
// new QueryBuilder().build();    // error — needs `from`
// new QueryBuilder().where("x = 1").build();   // error — still needs `from`

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you implement type-safe event emitters?
// A: A generic class parameterized by an event-map (event name → payload type). Each `on`/`emit` method uses the map to enforce payload types per event.
// E: Used in Node libraries, Vue's emits, and game engines. Catches typos and wrong payload shapes at compile time.
// code:
type EventMap = {
  click: { x: number; y: number };
  hover: { id: string };
  close: void;
};

class TypedEmitter<E extends Record<string, any>> {
  private handlers: { [K in keyof E]?: ((data: E[K]) => void)[] } = {};

  on<K extends keyof E>(event: K, fn: (data: E[K]) => void): void {
    (this.handlers[event] ??= []).push(fn);
  }

  emit<K extends keyof E>(event: K, ...args: E[K] extends void ? [] : [E[K]]): void {
    this.handlers[event]?.forEach(fn => fn(args[0] as any));
  }
}

const ee = new TypedEmitter<EventMap>();
ee.on("click", (e) => e.x);          // typed
// ee.on("click", (e) => e.id);      // error
ee.emit("close");                      // no payload required
ee.emit("hover", { id: "x" });
// ee.emit("hover", { x: 1 });        // error

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you implement the Result/Either pattern?
// A: Discriminated union representing success or failure: `{ ok: true; value: T } | { ok: false; error: E }`. Forces explicit error handling — no exceptions.
// E: Common in Rust, functional libraries (fp-ts, neverthrow). Verbose but explicit.
// code:
type Result<T, E = Error> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function ok<T>(value: T): Result<T> { return { ok: true, value }; }
function err<E>(error: E): Result<never, E> { return { ok: false, error }; }

function safeDivide(a: number, b: number): Result<number, string> {
  if (b === 0) return err("division by zero");
  return ok(a / b);
}

const r = safeDivide(10, 2);
if (r.ok) console.log(r.value);   // narrowed to success
else console.error(r.error);

// Chain
function flatMap<T, U, E>(r: Result<T, E>, fn: (v: T) => Result<U, E>): Result<U, E> {
  return r.ok ? fn(r.value) : r;
}

const result = flatMap(safeDivide(10, 2), (v) => safeDivide(v, 0));
// { ok: false; error: "division by zero" }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you implement the Observer pattern with types?
// A: Subject holds typed subscribers; notify with typed payloads. Subscribers receive only what they expect.
// E: Foundation of reactive UI patterns. RxJS Observables are a sophisticated version with operators.
// code:
class Subject<T> {
  private subs = new Set<(value: T) => void>();

  subscribe(fn: (value: T) => void): () => void {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  }

  next(value: T): void {
    this.subs.forEach(fn => fn(value));
  }
}

const userClicks = new Subject<{ x: number; y: number }>();
const unsub = userClicks.subscribe(({ x, y }) => console.log(x, y));
userClicks.next({ x: 10, y: 20 });
unsub();

// Or RxJS-style
import { Subject as RxSubject } from "rxjs";
const clicks$ = new RxSubject<{ x: number; y: number }>();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you implement type-safe dependency injection?
// A: Define a token-to-type map. The container's `get` returns the right type for each token. `tsyringe` and `awilix` provide this with decorators or manual registration.
// E: Tightly typed DI prevents resolution errors. Manual injection (constructor params) is often sufficient and easier to reason about.
// code:
// Manual DI — preferred for most cases
class UserService {
  constructor(private readonly db: DB, private readonly logger: Logger) {}
}

new UserService(new RealDB(), new ConsoleLogger());

// Type-safe container
class Container<R extends Record<string, any>> {
  constructor(private regs: R) {}
  get<K extends keyof R>(key: K): R[K] { return this.regs[key]; }
}

const c = new Container({ db: new RealDB(), logger: new ConsoleLogger() });
const db = c.get("db");        // typed as RealDB
const log = c.get("logger");    // typed as ConsoleLogger

// awilix / tsyringe — full DI
@injectable()
class Service {
  constructor(@inject("DB") private db: DB) {}
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you implement a state machine with TypeScript?
// A: Discriminated union for states. Transitions are functions that take a specific state and return the next. The compiler enforces valid state-to-state moves.
// E: Libraries like `xstate` give a full FSM implementation with typed events, guards, and side effects.
// code:
type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: User }
  | { status: "error"; error: Error };

type Event =
  | { type: "FETCH" }
  | { type: "RESOLVE"; data: User }
  | { type: "REJECT"; error: Error }
  | { type: "RESET" };

function transition(state: State, event: Event): State {
  switch (state.status) {
    case "idle":
      if (event.type === "FETCH") return { status: "loading" };
      break;
    case "loading":
      if (event.type === "RESOLVE") return { status: "success", data: event.data };
      if (event.type === "REJECT") return { status: "error", error: event.error };
      break;
    case "success":
    case "error":
      if (event.type === "RESET") return { status: "idle" };
      break;
  }
  return state;
}

// xstate — production-grade
import { createMachine } from "xstate";

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you implement the Strategy pattern with TypeScript?
// A: Define an interface for the strategy contract. Each strategy implements it. The consumer accepts the interface. Pure functions can be strategies too.
// E: TypeScript's structural typing makes strategies trivial — any object/function matching the shape works.
// code:
// Function strategies
type SortStrategy<T> = (a: T, b: T) => number;

const byPrice: SortStrategy<Product> = (a, b) => a.price - b.price;
const byName: SortStrategy<Product> = (a, b) => a.name.localeCompare(b.name);

function sort<T>(items: T[], strategy: SortStrategy<T>): T[] {
  return [...items].sort(strategy);
}

sort(products, byPrice);

// Object strategies
interface PaymentStrategy {
  charge(amount: number): Promise<{ ok: boolean }>;
}

class StripePayment implements PaymentStrategy {
  async charge(amount: number) { return { ok: true }; }
}
class PaypalPayment implements PaymentStrategy {
  async charge(amount: number) { return { ok: true }; }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you implement chain-of-responsibility (middleware)?
// A: A function that takes a `next` function. Each middleware processes the request, optionally calls next, and processes the response. Express/Koa use this pattern.
// E: Type the middleware as a generic function over context types. Inferred well by IDE.
// code:
type Middleware<C> = (ctx: C, next: () => Promise<void>) => Promise<void>;

class App<C> {
  private mws: Middleware<C>[] = [];
  use(mw: Middleware<C>) { this.mws.push(mw); return this; }

  async run(ctx: C): Promise<void> {
    let i = 0;
    const next = async (): Promise<void> => {
      const mw = this.mws[i++];
      if (!mw) return;
      await mw(ctx, next);
    };
    await next();
  }
}

interface Ctx { req: Request; res: { body?: string }; }

const app = new App<Ctx>();
app.use(async (ctx, next) => { console.log("in"); await next(); console.log("out"); });
app.use(async (ctx, next) => { ctx.res.body = "hello"; });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you implement the Repository pattern type-safely?
// A: Generic interface defining CRUD operations. Each repository implements it for a specific entity. Combined with branded IDs for additional safety.
// E: Common in clean-architecture codebases. Lets you swap implementations (real DB vs mock for tests) cleanly.
// code:
interface Repository<T, ID = number> {
  findById(id: ID): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(data: Omit<T, "id">): Promise<T>;
  update(id: ID, patch: Partial<T>): Promise<T>;
  delete(id: ID): Promise<void>;
}

interface User { id: number; email: string; name: string; }

class UserRepository implements Repository<User> {
  async findById(id: number) { return /* ... */ null as User | null; }
  async findAll() { return [] as User[]; }
  async create(data: Omit<User, "id">) { return { ...data, id: 1 }; }
  async update(id: number, patch: Partial<User>) { return null as any as User; }
  async delete(id: number) {}
}

// In services — accept the interface, not concrete class
class UserService {
  constructor(private readonly repo: Repository<User>) {}
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you write type-safe code with maximum reuse and minimum surface area?
// A: Build small, well-typed primitives. Compose them with generic helpers. Keep public APIs simple; internals can be sophisticated. Document with examples.
// E: Good library design = expressive types that don't bleed into consumer code. Hide complexity behind clean entry points.
// code:
// Public API — simple, opinionated
export function createApi<R>(routes: R) {
  return new ApiClient(routes);
}

// Internals — sophisticated generics
class ApiClient<R extends Record<string, RouteSpec>> {
  // Internal type machinery; consumers don't need to understand it
}

// Use
const api = createApi({
  getUser: { method: "GET", path: "/users/:id" as const },
  createUser: { method: "POST", path: "/users" as const, body: UserSchema },
});

// Consumer sees only:
// api.getUser({ id: 1 })   → typed
// api.createUser({ email, name })  → typed and validated

// Lessons
// - Push complexity into types, keep call sites simple
// - Use `as const` and type-level transforms in the API definition
// - Validate inputs with schemas (zod) at the API boundary
// - Test types with `expect-type` or `tsd`
