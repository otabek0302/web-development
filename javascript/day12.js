// Interview Questions - Answers
// Day 12 (Medium) - this Keyword

// Q: 1. What is the value of `this` in different contexts?
// A: Depends on how a function is CALLED: as a method (`obj.fn()` → obj), standalone (`fn()` → undefined in strict, global otherwise), with `new` (→ new instance), or `bind/call/apply` (→ explicit value). Arrow functions have no own `this`.
// E: The "how it's called" rule is the cause of most `this` confusion. Trace the call site, not the definition site.
// code:
function show() { return this; }

show();              // undefined (strict) or window/global (sloppy)

const obj = { show };
obj.show();          // obj — method call

const standalone = obj.show;
standalone();        // undefined — lost binding

new show();          // new {} — `this` = new instance

show.call({a: 1});   // {a:1}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What do `call`, `apply`, and `bind` do?
// A: All set `this` explicitly. `call(thisArg, ...args)` invokes immediately with args. `apply(thisArg, [args])` invokes with args as an array. `bind(thisArg, ...args)` returns a NEW function with `this` permanently bound.
// E: Mnemonic: `c`all = `c`omma-separated args, `a`pply = `a`rray. `bind` is for later invocation; `call`/`apply` for immediate.
// code:
function greet(greeting, punct) {
  return `${greeting}, ${this.name}${punct}`;
}

const user = { name: "Alice" };

greet.call(user, "Hi", "!");        // "Hi, Alice!"
greet.apply(user, ["Hello", "?"]);  // "Hello, Alice?"

const bound = greet.bind(user, "Hey");
bound("!!");                         // "Hey, Alice!!"

// Once bound, can't be re-bound
const rebound = bound.bind({name:"Bob"}, "Yo");
rebound("?");                        // "Hey, Alice?" — original wins

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How does `this` work inside arrow functions?
// A: Arrow functions don't have their own `this`. They INHERIT it from the surrounding (enclosing) lexical scope at definition time. `bind`/`call`/`apply` cannot change it.
// E: Use arrows for callbacks where you want `this` to refer to the enclosing class/method. Don't use as object methods if you need `this` to be the object.
// code:
const obj = {
  name: "Alice",
  regular() { return this.name; },           // depends on call
  arrow: () => this.name,                    // `this` = outer scope (likely undefined)
  delayed() {
    setTimeout(() => console.log(this.name), 100);  // arrow inherits — works!
  },
  delayedBad() {
    setTimeout(function () { console.log(this.name); }, 100);  // `this` = global!
  },
};

obj.regular();    // "Alice"
obj.arrow();      // undefined

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is `this` in a class method vs strict-mode standalone function?
// A: Class methods auto-execute in strict mode. Calling a method without its instance gives `undefined` for `this` — unlike sloppy-mode where it would be the global object.
// E: This often surfaces when passing class methods as callbacks. Solution: arrow methods, `bind`, or wrap in arrow.
// code:
class Counter {
  count = 0;
  increment() { this.count++; }
}

const c = new Counter();
c.increment();           // works

const fn = c.increment;
// fn();                 // TypeError: cannot read 'count' of undefined

// Fixes
btn.onclick = c.increment.bind(c);
btn.onclick = () => c.increment();

class CounterArrow {
  count = 0;
  increment = () => this.count++;   // arrow field — bound automatically
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What happens to `this` when you pass a method as a callback?
// A: The binding is "lost" — the method becomes a plain function reference. When invoked later, `this` defaults to `undefined` (strict) or global (sloppy).
// E: Always `bind` or wrap the method. React class components famously required `.bind(this)` in constructors (now mostly avoided with hooks).
// code:
class Logger {
  prefix = "[LOG]";
  log(msg) { console.log(this.prefix, msg); }
}

const logger = new Logger();
[1, 2, 3].forEach(logger.log);            // TypeError — lost `this`

// Fixes
[1, 2, 3].forEach(logger.log.bind(logger));
[1, 2, 3].forEach(msg => logger.log(msg));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are the binding rules for `this` (priority order)?
// A: Priority (highest to lowest): (1) `new` binding, (2) explicit binding via `call`/`apply`/`bind`, (3) implicit binding via method call, (4) default binding (`undefined` in strict, global otherwise).
// E: Arrow functions break this entirely — they have NO `this` binding rules. Their `this` is purely lexical.
// code:
function f() { return this; }

// 4. Default
f();                              // undefined (strict)

// 3. Implicit
const obj = { f };
obj.f();                          // obj

// 2. Explicit
f.call({ x: 1 });                 // { x: 1 }
const bound = f.bind({ y: 2 });
bound();                          // { y: 2 }
bound.call({ z: 3 });             // { y: 2 } — bind wins

// 1. new
new f();                          // new instance — wins over bind
new bound();                      // new instance — even with bind

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is method borrowing?
// A: Calling one object's method with another object as `this`, using `call`/`apply`. Lets you reuse method implementations across types.
// E: Common with array methods on array-like objects (`arguments`, NodeList). Modern alternative: convert to array with `Array.from()`.
// code:
function logAll() {
  // arguments is array-like, not an array
  Array.prototype.forEach.call(arguments, console.log);
}
logAll(1, 2, 3);

// NodeList → array methods
const nodes = document.querySelectorAll("li");
Array.prototype.map.call(nodes, n => n.textContent);

// Modern way
[].forEach.call(arguments, ...);
Array.from(arguments).forEach(...);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. Can you change `this` in an already-bound function?
// A: No. Once `bind` is applied, the binding is permanent. Subsequent `bind`/`call`/`apply` cannot override it. The exception: `new` invocation creates a new object regardless.
// E: This is by design — `bind` provides a stable contract. To "rebind", create a new function from the original.
// code:
function f() { return this.name; }

const bound = f.bind({ name: "first" });
bound.call({ name: "second" });      // "first" — call ignored

const rebound = bound.bind({ name: "third" });
rebound();                           // "first" — bind ignored

// new can override (creates new instance)
function Person() { this.name = "from new"; }
const Bound = Person.bind({ name: "bound" });
new Bound();                         // { name: "from new" }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between explicit and implicit binding?
// A: Implicit binding happens via method call (`obj.fn()` → `this` = obj). Explicit binding uses `call`, `apply`, or `bind` to set `this` directly.
// E: Implicit can be lost when extracting the method. Explicit is robust because it doesn't depend on call site.
// code:
function show() { return this.name; }

const obj = { name: "Alice", show };

// Implicit
obj.show();                       // "Alice"

// Lost implicit
const fn = obj.show;
fn();                             // undefined

// Explicit
show.call(obj);                   // "Alice"
const bound = show.bind(obj);
bound();                          // "Alice"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How does `this` work in event handlers?
// A: With traditional event listeners (function, not arrow), `this` is the element the handler is attached to. With arrow functions, `this` is inherited from the surrounding scope.
// E: In class components, this is why arrow methods or explicit binding are needed — to make `this` refer to the class instance, not the DOM element.
// code:
const btn = document.querySelector("button");

// Regular function — `this` = btn
btn.addEventListener("click", function () {
  console.log(this);              // <button>
});

// Arrow — `this` = enclosing scope
btn.addEventListener("click", () => {
  console.log(this);              // window or undefined
});

// Class with method
class Widget {
  constructor() {
    this.name = "widget";
    btn.addEventListener("click", this.handle);          // `this` = btn (lost!)
    btn.addEventListener("click", this.handle.bind(this)); // bound
    btn.addEventListener("click", () => this.handle());   // arrow wraps
  }
  handle() { console.log(this.name); }
}
