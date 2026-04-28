// Interview Questions - Answers
// Day 22 (Hard) - Proxy & Reflect

// Q: 1. What is the `Proxy` object?
// A: `Proxy` wraps a target object and intercepts fundamental operations (get, set, has, delete, apply, construct, etc.) via "traps" defined in a handler object.
// E: Enables metaprogramming, validation, observation, virtualization, and access control. Powers reactive systems like Vue 3.
// code:
const target = { name: "Alice", age: 30 };

const handler = {
  get(obj, prop) {
    console.log(`Read ${prop}`);
    return prop in obj ? obj[prop] : `${prop}?`;
  },
  set(obj, prop, value) {
    console.log(`Write ${prop} = ${value}`);
    obj[prop] = value;
    return true;
  },
};

const p = new Proxy(target, handler);
p.name;          // logs "Read name", returns "Alice"
p.unknown;       // logs "Read unknown", returns "unknown?"
p.age = 31;      // logs "Write age = 31"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What traps does a Proxy support?
// A: 13 traps: get, set, has, deleteProperty, ownKeys, getOwnPropertyDescriptor, defineProperty, getPrototypeOf, setPrototypeOf, isExtensible, preventExtensions, apply (for functions), construct (for constructors).
// E: Each trap corresponds to a fundamental object operation. Implementing only some lets default behavior pass through (forwarded to target).
// code:
const p = new Proxy(target, {
  has(obj, key) { return key in obj || key === "wildcard"; },
  deleteProperty(obj, key) {
    console.log("deleting", key);
    delete obj[key];
    return true;
  },
  ownKeys(obj) { return Object.keys(obj).filter(k => !k.startsWith("_")); },
  apply(fn, thisArg, args) {
    console.log("called with", args);
    return fn.apply(thisArg, args);
  },
});

"x" in p;
delete p.foo;
Object.keys(p);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you validate data with a Proxy?
// A: Implement the `set` trap to enforce constraints. Return `false` (or throw) to reject invalid writes. Return `true` to allow.
// E: Useful for typed objects, range checks, immutability enforcement, etc.
// code:
function validatedUser(user) {
  return new Proxy(user, {
    set(obj, prop, value) {
      if (prop === "age" && (typeof value !== "number" || value < 0)) {
        throw new TypeError("age must be a non-negative number");
      }
      if (prop === "email" && !/@/.test(value)) {
        throw new TypeError("invalid email");
      }
      obj[prop] = value;
      return true;
    },
  });
}

const u = validatedUser({ name: "A" });
u.age = 30;          // OK
// u.age = -1;        // throws
// u.email = "bad";   // throws

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the `Reflect` API?
// A: `Reflect` is a built-in object that provides static methods mirroring Proxy traps — `Reflect.get`, `Reflect.set`, `Reflect.has`, `Reflect.deleteProperty`, etc. Used inside Proxy handlers to call default behavior cleanly.
// E: `Reflect` is functional (returns success booleans, doesn't throw on common failures). Cleaner than the older `Object.defineProperty` style.
// code:
const p = new Proxy(target, {
  get(obj, prop, receiver) {
    console.log("get", prop);
    return Reflect.get(obj, prop, receiver);   // default behavior
  },
  set(obj, prop, value, receiver) {
    console.log("set", prop, value);
    return Reflect.set(obj, prop, value, receiver);
  },
});

// Reflect.has, Reflect.deleteProperty, Reflect.ownKeys, etc.
Reflect.has(target, "name");        // true
Reflect.ownKeys(target);             // includes symbols too
Reflect.construct(Date, [2024, 0]);  // new Date(2024, 0)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does Proxy enable reactive programming?
// A: Wrap state with a Proxy that calls subscribers on `set`. Mutations to the proxy trigger re-renders/updates without explicit `setState` calls. Vue 3's reactivity is built on this.
// E: Solves limitations of Vue 2's `Object.defineProperty` approach (couldn't track new properties or array index changes).
// code:
function reactive(obj, onChange) {
  return new Proxy(obj, {
    get(o, k, recv) {
      const v = Reflect.get(o, k, recv);
      return typeof v === "object" && v !== null ? reactive(v, onChange) : v;
    },
    set(o, k, v, recv) {
      const ok = Reflect.set(o, k, v, recv);
      onChange(k, v);
      return ok;
    },
  });
}

const state = reactive({ count: 0, user: { name: "A" } }, (k, v) => {
  console.log("changed", k, "to", v);
});
state.count++;            // logs change
state.user.name = "B";    // logs change (deep!)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is the difference between Proxy and `Object.defineProperty`?
// A: `Object.defineProperty` defines getters/setters per existing property — you must enumerate them up-front. Proxy intercepts ALL operations on ANY property, including new ones added later.
// E: Proxy is more powerful and more performant for dynamic objects. `defineProperty` is fine for fixed schemas.
// code:
// defineProperty — per-property
const obj = {};
Object.defineProperty(obj, "x", {
  get() { return 42; },
  set(v) { console.log("set", v); },
});
obj.y = 10;       // y has no special behavior

// Proxy — all properties
const p = new Proxy({}, {
  set(o, k, v) {
    console.log("set", k, v);
    o[k] = v;
    return true;
  },
});
p.anyProp = 10;    // intercepted

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you create a revocable Proxy?
// A: Use `Proxy.revocable(target, handler)`. It returns `{ proxy, revoke }`. Calling `revoke()` makes the proxy throw on any operation. Useful for capability-based security.
// E: Once revoked, even read operations throw `TypeError`. The target object itself is unaffected — only the proxy is killed.
// code:
const { proxy, revoke } = Proxy.revocable({ secret: 42 }, {});

console.log(proxy.secret);   // 42
revoke();
// console.log(proxy.secret);   // TypeError: revoked

// Use case: time-limited access
function temporaryAccess(obj, ms) {
  const { proxy, revoke } = Proxy.revocable(obj, {});
  setTimeout(revoke, ms);
  return proxy;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you intercept function calls with Proxy?
// A: Wrap a function in a Proxy with the `apply` trap: `apply(target, thisArg, argArray)`. Useful for memoization, logging, retries, rate limiting.
// E: Also `construct` trap for `new`. Can wrap classes/constructors to intercept instantiation.
// code:
function withLogging(fn) {
  return new Proxy(fn, {
    apply(target, thisArg, args) {
      console.log(target.name, "called with", args);
      const result = Reflect.apply(target, thisArg, args);
      console.log(target.name, "returned", result);
      return result;
    },
  });
}

const addLogged = withLogging((a, b) => a + b);
addLogged(2, 3);

// Construct trap
const TrackedDate = new Proxy(Date, {
  construct(target, args) {
    console.log("new Date called with", args);
    return Reflect.construct(target, args);
  },
});
new TrackedDate(2024, 0);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the membrane pattern with Proxies?
// A: A "membrane" wraps a graph of objects and tracks which proxies wrap which originals, ensuring identity and lazy wrapping when objects are returned. Used for sandboxing untrusted code.
// E: Real-world impl: Realm shims, security boundaries, capability systems. Complex to get right; usually you don't write your own.
// code:
function membrane(target) {
  const wrapped = new WeakMap();

  function wrap(obj) {
    if (typeof obj !== "object" || obj === null) return obj;
    if (wrapped.has(obj)) return wrapped.get(obj);

    const proxy = new Proxy(obj, {
      get(o, k) { return wrap(Reflect.get(o, k)); },
      set(o, k, v) { return Reflect.set(o, k, v); },
    });
    wrapped.set(obj, proxy);
    return proxy;
  }

  return wrap(target);
}

const m = membrane({ a: { b: { c: 1 } } });
m.a.b === m.a.b;     // true (consistent identity)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are the performance implications of Proxy?
// A: Every operation on a Proxy goes through the handler — typically 2-10x slower than direct property access. Engine optimizations (inline caches) work less effectively on proxies.
// E: Avoid in hot paths. Use only at boundaries (state stores, ORM, validation). Vue mitigates this with shallow proxies and caching.
// code:
const obj = { x: 1 };
const proxy = new Proxy(obj, {});

// Bench (illustrative)
console.time("direct");
for (let i = 0; i < 1e7; i++) obj.x;
console.timeEnd("direct");      // ~10ms

console.time("proxy");
for (let i = 0; i < 1e7; i++) proxy.x;
console.timeEnd("proxy");        // ~50-100ms

// Strategies
// - Cache values outside hot loops
// - Use shallow proxies (don't recurse)
// - Profile before optimizing
