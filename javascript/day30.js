// Interview Questions - Answers
// Day 30 (Hard) - Architecture & Best Practices

// Q: 1. What is the DRY principle and when should you violate it?
// A: DRY (Don't Repeat Yourself): every piece of knowledge should have a single representation. Violate it when "duplicate" code is coincidental — abstracting too early couples unrelated things.
// E: Rule of three: tolerate two duplicates; consider abstraction at the third. Premature DRY is harder to fix than duplication.
// code:
// Coincidental duplication — DON'T DRY
function calculatePrice(item) { return item.price * 1.1; }  // tax
function calculateScore(player) { return player.score * 1.1; } // bonus

// They use the same number for different reasons.
// Combining them would tie tax and bonus changes together.

// Real duplication — DO DRY
function formatDate(d) { return new Intl.DateTimeFormat("en").format(d); }
// (instead of inlining new Intl.DateTimeFormat 10 times)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is SOLID in a JavaScript context?
// A: 5 OO design principles. (S)ingle responsibility, (O)pen-closed, (L)iskov substitution, (I)nterface segregation, (D)ependency inversion. They apply to JS too — usually via composition and modules rather than strict OOP.
// E: Don't dogmatically apply SOLID. Apply when classes/modules grow unwieldy. Composition often beats hierarchy in JS.
// code:
// S — one reason to change
// Bad: User class with auth, db, formatting all mixed
class UserService {                  // separate
  constructor(db, auth) { this.db = db; this.auth = auth; }
  fetchUser(id) { return this.db.find(id); }
}

// O — open for extension, closed for modification
const handlers = { login, signup, reset };
handlers.newAction = customHandler;  // extend without modifying

// D — depend on abstractions
class App {
  constructor(logger) { this.logger = logger; }   // pass dep in
}
new App(consoleLogger);
new App(remoteLogger);   // swap

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is composition over inheritance?
// A: Build behavior by combining small, focused functions/objects rather than deep class hierarchies. JS's flexibility makes composition particularly natural.
// E: Inheritance hierarchies grow brittle — every change ripples up/down. Composition (mixins, HOFs, dependency injection) is more flexible.
// code:
// Inheritance — rigid
class Animal {}
class Dog extends Animal {}
class Robot {}            // can't easily share Dog's "bark"

// Composition — flexible
const canBark = { bark() { console.log("woof"); } };
const canWalk = { walk() { console.log("walking"); } };

const dog = Object.assign({}, canBark, canWalk);
const robotDog = Object.assign({}, canBark, canWalk, { recharge() {} });

// Mixin factory
const Loggable = (Base) => class extends Base { log() { /* ... */ } };
const Trackable = (Base) => class extends Base { track() { /* ... */ } };

class Service extends Loggable(Trackable(Object)) {}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is event-driven architecture?
// A: Components emit events; other components subscribe. Producers and consumers don't know about each other directly. Loose coupling, but harder to trace and debug.
// E: Suits async/distributed systems, plugin architectures, UI frameworks. Avoid for tight workflows where ordering and errors matter.
// code:
class EventBus {
  #subs = {};
  on(event, fn) {
    (this.#subs[event] ??= new Set()).add(fn);
    return () => this.#subs[event].delete(fn);
  }
  emit(event, data) {
    this.#subs[event]?.forEach(fn => fn(data));
  }
}

const bus = new EventBus();

bus.on("user:created", (u) => sendWelcomeEmail(u));
bus.on("user:created", (u) => analytics.track("signup", u));
bus.on("user:created", (u) => syncToCRM(u));

bus.emit("user:created", newUser);   // all subscribers run

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the Flux pattern?
// A: A unidirectional data flow architecture: View → Action → Dispatcher → Store → View. State changes flow through the dispatcher, making mutations predictable and easy to log.
// E: Redux popularized a simpler version (single store, pure reducers). Modern equivalents: Zustand, Jotai, Pinia, Nanostores.
// code:
// Redux-style
const reducer = (state = { count: 0 }, action) => {
  switch (action.type) {
    case "INC": return { ...state, count: state.count + 1 };
    case "DEC": return { ...state, count: state.count - 1 };
    default: return state;
  }
};

function createStore(reducer) {
  let state = reducer(undefined, { type: "@@INIT" });
  const subs = new Set();
  return {
    getState: () => state,
    dispatch: (action) => {
      state = reducer(state, action);
      subs.forEach(fn => fn(state));
    },
    subscribe: (fn) => (subs.add(fn), () => subs.delete(fn)),
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is dependency injection in JavaScript?
// A: Pass dependencies into a function/class instead of importing/creating them inside. Makes code testable (swap real deps for mocks) and decoupled.
// E: JS doesn't need a DI framework — closures and constructor params suffice. Heavy frameworks (Angular, Nest) provide DI containers for complex graphs.
// code:
// Hard to test
class UserService {
  constructor() { this.db = new RealDB(); }      // tightly coupled
}

// DI — flexible
class UserService {
  constructor(db, logger) {
    this.db = db;
    this.logger = logger;
  }
}

// In production
new UserService(new RealDB(), realLogger);

// In tests
new UserService(mockDB, silentLogger);

// Functional DI
function makeUserService({ db, logger }) {
  return {
    async fetch(id) { logger.info("fetching"); return db.find(id); },
  };
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the difference between imperative and declarative programming?
// A: Imperative describes HOW (step-by-step instructions). Declarative describes WHAT (result, leaving the how to the system). React's JSX is declarative; manual DOM manipulation is imperative.
// E: Declarative code is usually easier to read and maintain. Imperative is sometimes necessary for performance or fine control.
// code:
const nums = [1, 2, 3, 4];

// Imperative
const doubled = [];
for (let i = 0; i < nums.length; i++) {
  doubled.push(nums[i] * 2);
}

// Declarative
const doubledD = nums.map(n => n * 2);

// UI
// Imperative
const div = document.createElement("div");
div.textContent = name;
parent.appendChild(div);

// Declarative (React)
<div>{name}</div>

// SQL is declarative — describe the desired data, engine plans how

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is a monadic error handling pattern?
// A: Wrap results in a container that explicitly represents success or failure (Result/Either). Caller MUST handle both cases — no hidden exceptions. Functional alternative to try/catch.
// E: Common in Rust, Haskell, Scala. JS libraries (neverthrow, fp-ts) bring it in. Trade-off: verbosity vs. explicit error handling.
// code:
const Ok  = (value) => ({ type: "ok", value });
const Err = (error) => ({ type: "err", error });

function safeDiv(a, b) {
  return b === 0 ? Err("div by zero") : Ok(a / b);
}

const result = safeDiv(10, 0);
if (result.type === "ok") console.log(result.value);
else console.error(result.error);

// chain
const map = (r, fn) => r.type === "ok" ? Ok(fn(r.value)) : r;
const flatMap = (r, fn) => r.type === "ok" ? fn(r.value) : r;

flatMap(safeDiv(10, 2), (x) => safeDiv(x, 0));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the CQRS pattern?
// A: Command Query Responsibility Segregation: separate models for writes (Commands) and reads (Queries). Lets each side scale and evolve independently.
// E: Often paired with event sourcing. Adds complexity — use when read/write workloads diverge significantly. For simple CRUD, plain models are better.
// code:
// Command — modifies state, returns minimal info
class CreateOrderCommand {
  constructor(items, userId) { Object.assign(this, { items, userId }); }
}

class CommandHandler {
  async handle(cmd) {
    const order = await db.orders.insert({ items: cmd.items, userId: cmd.userId });
    bus.emit("order:created", order);
  }
}

// Query — reads only, optimized for view
class GetOrderHistoryQuery {
  async handle(userId) {
    return await readDb.query(`SELECT * FROM order_view WHERE user_id = ?`, [userId]);
  }
}

// Two stores: write DB (normalized) + read DB (denormalized projections)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are the trade-offs between functional and object-oriented approaches in JS?
// A: FP: pure functions, immutability, composition — easier to test, parallelize, reason about; can be verbose for stateful workflows. OOP: encapsulation, polymorphism, organized state — natural for domain models with identity; risks tight coupling and inheritance traps.
// E: JS is multi-paradigm. Use FP for data transformations, OOP for stateful entities, and pick what fits the problem. The dichotomy is mostly false in practice.
// code:
// FP — data pipeline
const totals = orders
  .filter(o => o.status === "paid")
  .map(o => o.total)
  .reduce((a, b) => a + b, 0);

// OOP — stateful entity
class Order {
  constructor(items) { this.items = items; this.status = "draft"; }
  pay(method) {
    this.status = "paid";
    this.paidAt = new Date();
    bus.emit("order:paid", this);
  }
}

// Mixed — common in real apps
class OrderService {
  // OOP: service has state (deps)
  constructor(db) { this.db = db; }
  // FP: methods are mostly pure transformations
  async fetchTotals(userId) {
    const orders = await this.db.find({ userId });
    return orders.filter(/*...*/).reduce(/*...*/);
  }
}
