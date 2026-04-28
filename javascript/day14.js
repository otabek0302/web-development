// Interview Questions - Answers
// Day 14 (Medium) - ES6 Classes

// Q: 1. How do ES6 classes work under the hood?
// A: Classes are syntactic sugar over prototype-based inheritance. `class Foo {}` creates a function `Foo` with methods on `Foo.prototype`. `new Foo()` works as before.
// E: Classes add cleaner syntax, `super`, `extends`, static methods, and `private fields (#)`. The runtime mechanics are the same as prototypes.
// code:
class Animal {
  constructor(name) { this.name = name; }
  speak() { return `${this.name} speaks`; }
}

// Equivalent ES5
function AnimalES5(name) { this.name = name; }
AnimalES5.prototype.speak = function () {
  return `${this.name} speaks`;
};

typeof Animal;                    // "function"
Animal.prototype.speak;           // function

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is a constructor method?
// A: `constructor()` is a special method invoked by `new`. It initializes instance properties. Each class can have only one. If omitted, an empty default constructor exists.
// E: When extending, you must call `super()` BEFORE accessing `this`. Constructors can return an object to override the new instance (rarely useful).
// code:
class Point {
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }
}

const p = new Point(3, 4);

// In subclass
class ColorPoint extends Point {
  constructor(x, y, color) {
    super(x, y);          // must come before `this`
    this.color = color;
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What are static methods and properties?
// A: `static` members belong to the CLASS itself, not instances. Called as `ClassName.method()`. Useful for utility functions related to the class.
// E: Static methods can't access instance state (no `this` from instance). Common for factory methods (`Date.now()`, `Array.from()`).
// code:
class MathUtil {
  static PI = 3.14159;
  static square(n) { return n * n; }
  static circle(r) { return MathUtil.PI * MathUtil.square(r); }
}

MathUtil.square(5);     // 25
MathUtil.PI;            // 3.14159

const m = new MathUtil();
// m.square(5);          // TypeError — not on instance

// Factory pattern
class User {
  static fromJSON(json) {
    return new User(JSON.parse(json));
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How does `extends` work?
// A: `class B extends A` makes `B` inherit from `A`. `B.prototype` is linked to `A.prototype`, and `B`'s static methods inherit from `A`. Subclass instances are also instances of the parent.
// E: The prototype chain is set up automatically. You can extend built-in classes (Array, Error, Map) — but be aware of subtle gotchas in older environments.
// code:
class Animal {
  constructor(name) { this.name = name; }
  speak() { return `${this.name} ...`; }
}

class Dog extends Animal {
  bark() { return `${this.name} woofs`; }
}

const d = new Dog("Rex");
d.speak();                   // "Rex ..."
d.bark();                    // "Rex woofs"
d instanceof Dog;            // true
d instanceof Animal;         // true

// Extend built-in
class MyArray extends Array {
  sum() { return this.reduce((a, b) => a + b, 0); }
}
new MyArray(1, 2, 3).sum();  // 6

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What does `super` do?
// A: `super(...)` calls the parent constructor (only inside a child constructor, before `this`). `super.method()` calls a parent method. `super.prop` accesses parent's property.
// E: In static methods, `super` refers to the parent class itself (not its prototype).
// code:
class A {
  greet() { return "hello from A"; }
  static who() { return "A"; }
}

class B extends A {
  constructor() { super(); this.x = 1; }
  greet() {
    return super.greet() + ", and B";
  }
  static who() {
    return super.who() + " > B";
  }
}

new B().greet();    // "hello from A, and B"
B.who();            // "A > B"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are getters and setters in classes?
// A: `get name()` defines a property that runs a function on access. `set name(v)` runs a function on assignment. They look like normal properties to callers.
// E: Useful for computed properties, validation, and lazy evaluation. Don't confuse `set` with method definition — `set` requires exactly one parameter.
// code:
class Temperature {
  constructor(celsius) { this._c = celsius; }

  get fahrenheit() { return this._c * 9/5 + 32; }
  set fahrenheit(f) { this._c = (f - 32) * 5/9; }

  get celsius() { return this._c; }
  set celsius(v) {
    if (v < -273.15) throw new Error("below absolute zero");
    this._c = v;
  }
}

const t = new Temperature(20);
t.fahrenheit;       // 68
t.fahrenheit = 100;
t.celsius;          // ~37.78

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What are private class fields (`#`)?
// A: Fields prefixed with `#` are TRULY private — accessible only inside the class. Not visible via `this[name]`, reflection, or subclasses. Stage-4 ES2022 feature.
// E: Replaces the old underscore convention (`_x`) which was a naming hint, not enforced. Private methods also use `#`.
// code:
class BankAccount {
  #balance = 0;
  #log(action) { console.log(action, this.#balance); }

  deposit(n) {
    this.#balance += n;
    this.#log("deposit");
  }

  get balance() { return this.#balance; }
}

const acc = new BankAccount();
acc.deposit(100);
acc.balance;       // 100
// acc.#balance;   // SyntaxError — private
// acc["#balance"];// undefined

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the difference between instance methods and static methods?
// A: Instance methods are called on instances (`obj.fn()`) — `this` = instance. Static methods are called on the class (`Class.fn()`) — `this` = class.
// E: Use static for utilities not needing instance state (factories, helpers). Use instance for behavior tied to specific data.
// code:
class Vector {
  constructor(x, y) { this.x = x; this.y = y; }

  // Instance — operates on `this`
  magnitude() { return Math.hypot(this.x, this.y); }

  // Static — utility
  static add(a, b) { return new Vector(a.x + b.x, a.y + b.y); }
  static fromArray(arr) { return new Vector(arr[0], arr[1]); }
}

const v = new Vector(3, 4);
v.magnitude();              // 5

Vector.add(new Vector(1,1), new Vector(2,2));   // Vector(3,3)
Vector.fromArray([5, 12]);                       // Vector(5,12)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you implement mixins with classes?
// A: A mixin is a function that takes a class and returns a subclass with extra methods. Multiple mixins can be composed to add capabilities without single inheritance limitations.
// E: Solves the "diamond problem" of multiple inheritance. Common in libraries that need to share behavior across unrelated classes.
// code:
const Serializable = (Base) => class extends Base {
  toJSON() { return JSON.stringify(this); }
};

const Loggable = (Base) => class extends Base {
  log() { console.log(this.constructor.name, this); }
};

class User {
  constructor(name) { this.name = name; }
}

class LoggableUser extends Loggable(Serializable(User)) {}

const u = new LoggableUser("Alice");
u.toJSON();       // '{"name":"Alice"}'
u.log();          // logs

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. Can classes be used as expressions?
// A: Yes. Classes can be defined as expressions (named or anonymous), assigned to variables, returned from functions, and passed as arguments — first-class values.
// E: Used in factory functions, mixins, and dynamic class creation. Anonymous class expressions still get a `name` from the assignment.
// code:
// Class expression
const MyClass = class { greet() { return "hi"; } };
new MyClass().greet();          // "hi"
MyClass.name;                   // "MyClass"

// Named class expression — name only visible inside
const C = class Foo { who() { return Foo.name; } };
new C().who();                  // "Foo"

// Class factory
function makeClass(prefix) {
  return class {
    greet(name) { return `${prefix} ${name}`; }
  };
}
const Greeter = makeClass("Hi");
new Greeter().greet("Alice");   // "Hi Alice"
