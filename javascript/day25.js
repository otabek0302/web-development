// Interview Questions - Answers
// Day 25 (Hard) - Design Patterns

// Q: 1. What is the Singleton pattern in JS?
// A: Singleton ensures exactly one instance of a class/module exists. In JS, the simplest singleton is a module — `import` returns the same instance every time.
// E: Avoid singletons for testable code — they're hidden global state. Often a module export is enough; full singleton machinery (private constructor) isn't idiomatic in JS.
// code:
// Module-level singleton
// db.js
class DB { connect() {} query() {} }
export default new DB();

// Anywhere else
import db from "./db.js";   // same instance every time

// Class-based singleton
class Cache {
  static #instance;
  static getInstance() {
    if (!Cache.#instance) Cache.#instance = new Cache();
    return Cache.#instance;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the Observer pattern?
// A: A subject maintains a list of observers and notifies them on state changes. Decouples event emitters from listeners.
// E: Built into the DOM (`addEventListener`), Node (`EventEmitter`), and reactive libraries (RxJS Subjects). Foundation of MVC and pub/sub.
// code:
class Observable {
  #subs = new Set();
  subscribe(fn) {
    this.#subs.add(fn);
    return () => this.#subs.delete(fn);   // unsubscribe
  }
  notify(data) { this.#subs.forEach(fn => fn(data)); }
}

const stock = new Observable();
const unsub = stock.subscribe(price => console.log("price:", price));
stock.notify(100);    // logs "price: 100"
unsub();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is the Factory pattern?
// A: A factory is a function (or method) that creates objects without exposing instantiation details. Useful when creation logic depends on input types or configuration.
// E: In JS, plain functions returning objects are factories. Use to abstract construction, return polymorphic types, or implement caching.
// code:
function userFactory(role) {
  const base = { createdAt: Date.now() };
  if (role === "admin") return { ...base, role, perms: ["all"] };
  if (role === "guest") return { ...base, role, perms: [] };
  return { ...base, role, perms: ["read"] };
}

const u = userFactory("admin");

// Class-based variant
class Shape {
  static create(type, ...args) {
    if (type === "circle") return new Circle(...args);
    if (type === "square") return new Square(...args);
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the Strategy pattern?
// A: Encapsulate interchangeable algorithms behind a common interface; the consumer picks one at runtime. In JS, a strategy is often just a function passed in.
// E: Avoids `switch` over algorithm types and allows swapping behavior without modifying consumers.
// code:
const strategies = {
  cheapest: (carriers) => carriers.sort((a, b) => a.price - b.price)[0],
  fastest:  (carriers) => carriers.sort((a, b) => a.eta - b.eta)[0],
  greenest: (carriers) => carriers.find(c => c.green) ?? carriers[0],
};

function pickCarrier(carriers, strategy) {
  return strategies[strategy](carriers);
}

pickCarrier(list, "fastest");

// More OO-style
class ShippingService {
  constructor(strategy) { this.strategy = strategy; }
  ship(items) { return this.strategy.calculate(items); }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the Decorator pattern (structural)?
// A: Wraps an object/function to add behavior without modifying it. In JS, function decorators (HOFs) are most common; class decorators (proposal) are seen in TypeScript.
// E: Composes behaviors orthogonally — logging, caching, retries, auth. Don't confuse with the syntactic decorator (`@decorator`) used in Angular/Nest.
// code:
function withLogging(fn) {
  return function (...args) {
    console.log("calling", fn.name, args);
    const r = fn.apply(this, args);
    console.log("returned", r);
    return r;
  };
}

function withRetry(fn, n = 3) {
  return async function (...args) {
    for (let i = 0; i < n; i++) {
      try { return await fn(...args); }
      catch (e) { if (i === n - 1) throw e; }
    }
  };
}

const safeFetch = withRetry(withLogging(fetch), 3);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the Command pattern?
// A: Encapsulates a request as an object — name, params, and an `execute` method. Lets you queue, undo, log, or replay commands.
// E: Classic uses: undo/redo, transactional batches, command palettes, macro recording. Pairs naturally with the Observer pattern.
// code:
class CommandBus {
  constructor() { this.history = []; }
  exec(cmd) {
    const result = cmd.execute();
    this.history.push(cmd);
    return result;
  }
  undo() {
    const cmd = this.history.pop();
    cmd?.undo();
  }
}

const addCmd = {
  execute() { state.count++; },
  undo() { state.count--; },
};

const bus = new CommandBus();
bus.exec(addCmd);
bus.undo();

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the Module pattern?
// A: Encapsulates private state in a closure (or class) and returns only a public API. Pre-ES6 way to achieve privacy; today, ES modules are the natural module pattern.
// E: Class private fields (`#`), WeakMaps, and ES module exports replace this in modern code. Still seen in libraries supporting older runtimes.
// code:
const Counter = (function () {
  let count = 0;     // private
  function log(action) { console.log(action, count); }   // private
  return {
    inc()  { count++; log("inc"); },
    dec()  { count--; log("dec"); },
    value() { return count; },
  };
})();

Counter.inc();
Counter.value();   // 1

// Modern equivalent — ES module
// counter.js
let count = 0;
export const inc = () => ++count;
export const value = () => count;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the Mediator pattern?
// A: A mediator centralizes communication between components. Components don't know about each other — they emit events through the mediator, which routes them.
// E: Reduces N×N coupling to N×1. Used in chat applications, complex forms, and event-driven UIs (think Redux's dispatcher).
// code:
class Mediator {
  constructor() { this.listeners = {}; }
  on(event, fn) { (this.listeners[event] ??= []).push(fn); }
  emit(event, data) { (this.listeners[event] ?? []).forEach(fn => fn(data)); }
}

const bus = new Mediator();

// ComponentA
bus.on("user:logged-in", (user) => updateHeader(user));

// ComponentB
bus.on("user:logged-in", (user) => loadDashboard(user));

// Login flow
bus.emit("user:logged-in", { id: 1 });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the Proxy pattern (structural)?
// A: A proxy stands in for another object — intercepting calls to add behavior (caching, lazy init, access control, logging) without changing the underlying interface.
// E: Different from JS's `Proxy` object, which is a low-level mechanism that can implement this pattern (and more).
// code:
class ImageProxy {
  constructor(url) { this.url = url; this.real = null; }
  display() {
    this.real ??= new RealImage(this.url);    // lazy load
    this.real.display();
  }
}

// Caching proxy
function cached(fn) {
  const cache = new Map();
  return (key) => {
    if (cache.has(key)) return cache.get(key);
    const v = fn(key);
    cache.set(key, v);
    return v;
  };
}

const fetchUser = cached(id => api.getUser(id));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you NOT use design patterns?
// A: When the pattern adds more complexity than the problem. JS has powerful built-ins (modules, closures, first-class functions) that often replace heavy OO patterns. Don't pattern-match for its own sake.
// E: Patterns are a vocabulary, not a checklist. Apply when the structure naturally fits; otherwise, simpler imperative or functional code is usually clearer.
// code:
// Over-engineered Singleton
class ConfigManager {
  static #instance;
  static getInstance() {
    if (!ConfigManager.#instance) ConfigManager.#instance = new ConfigManager();
    return ConfigManager.#instance;
  }
  // ... 100 lines ...
}

// Probably enough — module
// config.js
export const config = { apiUrl: "...", timeout: 5000 };

// Over-engineered Strategy for two cases
const factory = new StrategyFactory().register("a", new A()).register("b", new B());
factory.create(type).execute(input);

// Probably enough — function
const ops = { a: doA, b: doB };
ops[type](input);
