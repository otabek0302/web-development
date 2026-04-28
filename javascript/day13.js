// Interview Questions - Answers
// Day 13 (Medium) - Prototypes & Inheritance

// Q: 1. What is the prototype chain?
// A: Every object has an internal `[[Prototype]]` link to another object. When you access a property, JS searches the object first, then walks up its prototype chain until found or `null` is reached.
// E: This is JS's inheritance mechanism. Methods like `toString`, `hasOwnProperty` come from `Object.prototype` at the top of the chain.
// code:
const arr = [1, 2, 3];

arr.map;                                     // function
Object.getPrototypeOf(arr) === Array.prototype;        // true
Object.getPrototypeOf(Array.prototype) === Object.prototype; // true
Object.getPrototypeOf(Object.prototype);     // null (top)

// Manual walk
let proto = arr;
while (proto = Object.getPrototypeOf(proto)) {
  console.log(proto.constructor.name);
}
// Array, Object

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the difference between `__proto__` and `prototype`?
// A: `prototype` is a property of FUNCTIONS — it's the object new instances get linked to. `__proto__` is a property of all OBJECTS — the link to their actual prototype.
// E: `instance.__proto__ === Constructor.prototype`. Use `Object.getPrototypeOf()` instead of `__proto__` (deprecated but still works).
// code:
function Dog(name) { this.name = name; }
Dog.prototype.bark = function () { return "woof"; };

const rex = new Dog("Rex");

rex.__proto__ === Dog.prototype;             // true
Object.getPrototypeOf(rex) === Dog.prototype; // true (preferred)

Dog.prototype.__proto__ === Object.prototype; // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How does `Object.create()` work?
// A: `Object.create(proto)` creates a new object with the specified prototype. Useful for clean prototype-based inheritance without constructor functions.
// E: `Object.create(null)` creates a "pure dictionary" object with no prototype — no inherited methods. Useful as a safe map.
// code:
const animal = {
  speak() { return `${this.name} speaks`; },
};

const dog = Object.create(animal);
dog.name = "Rex";
dog.speak();                          // "Rex speaks"

Object.getPrototypeOf(dog) === animal; // true

// Pure dictionary
const map = Object.create(null);
map.toString;                          // undefined (no inherited methods)
"x" in map;                            // false (no proto)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What does `hasOwnProperty()` check?
// A: Returns `true` only for OWN properties (defined directly on the object), not inherited ones. `Object.hasOwn(obj, key)` is the modern, safer equivalent.
// E: Important when iterating with `for...in`, which includes inherited enumerable properties. Without filtering, you may iterate prototype methods.
// code:
const animal = { kind: "mammal" };
const dog = Object.create(animal);
dog.name = "Rex";

dog.hasOwnProperty("name");    // true
dog.hasOwnProperty("kind");    // false (inherited)

Object.hasOwn(dog, "name");    // true (modern, recommended)

// for...in includes inherited
for (const k in dog) console.log(k);   // "name", "kind"

// Filter
for (const k in dog) {
  if (Object.hasOwn(dog, k)) console.log(k);   // "name" only
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is prototypal inheritance?
// A: Inheritance via the prototype chain — objects inherit directly from other objects, not from classes. JS classes are syntactic sugar over this mechanism.
// E: More flexible than classical inheritance: any object can be a prototype of another, and prototype links can change at runtime (rarely advisable).
// code:
const animal = { type: "Animal", speak() { return "..."; } };

const dog = Object.create(animal);
dog.bark = function () { return "woof"; };

const rex = Object.create(dog);
rex.name = "Rex";

rex.bark();    // "woof" — from dog
rex.speak();   // "..." — from animal
rex.type;      // "Animal" — from animal

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How does the `new` keyword work internally?
// A: `new Fn(args)` does 4 steps: (1) creates a new empty object, (2) sets its prototype to `Fn.prototype`, (3) calls `Fn` with `this` = new object, (4) returns the object (unless `Fn` returns its own object).
// E: If the constructor explicitly returns a non-object, the new instance is returned. If it returns an object, that object replaces the instance.
// code:
function Person(name) {
  this.name = name;
}

// Equivalent of `new Person("Alice")`
function newOp(Constructor, ...args) {
  const obj = Object.create(Constructor.prototype);
  const result = Constructor.apply(obj, args);
  return result instanceof Object ? result : obj;
}

const p = newOp(Person, "Alice");
p.name;         // "Alice"
p instanceof Person;  // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you add a method to all instances via prototype?
// A: Add the method to the constructor's `prototype` object. Existing AND future instances will inherit it through the prototype chain.
// E: This is more memory-efficient than defining methods inside the constructor — one shared function instead of one per instance.
// code:
function Animal(name) { this.name = name; }

Animal.prototype.speak = function () {
  return `${this.name} makes a sound`;
};

const a = new Animal("Rex");
a.speak();      // "Rex makes a sound"

// Add later — affects existing instances
Animal.prototype.run = function () { return "running"; };
a.run();        // "running"

// All instances share the same function (no duplicates in memory)
const b = new Animal("Bob");
a.speak === b.speak;   // true

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is prototype pollution and why is it dangerous?
// A: Modifying `Object.prototype` (or any built-in prototype) affects ALL objects in the program. Attackers can exploit this via crafted JSON to inject properties globally — a serious security issue.
// E: Defense: validate keys to reject `__proto__`, `constructor`, `prototype`. Use `Object.create(null)` for user-data maps. Modern libs (lodash, etc.) have patches.
// code:
// Attack
const malicious = JSON.parse('{"__proto__": {"isAdmin": true}}');
const obj = {};
Object.assign(obj, malicious);   // pollutes!
({}).isAdmin;                     // true — every object has it now!

// Defense
function safeAssign(target, source) {
  for (const key of Object.keys(source)) {
    if (["__proto__", "constructor", "prototype"].includes(key)) continue;
    target[key] = source[key];
  }
  return target;
}

// Or use a null-proto map
const safe = Object.create(null);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is the difference between classical and prototypal inheritance?
// A: Classical (Java/C++): classes are blueprints; instances are created from classes. Prototypal (JS): objects inherit from other objects directly; classes are sugar.
// E: Prototypal is more flexible (object-to-object) but less familiar to OOP-trained devs. ES6 classes hide the prototype machinery for ergonomics.
// code:
// Prototypal — direct
const proto = { greet() { return "hi"; } };
const obj = Object.create(proto);
obj.greet();    // "hi"

// Classical-style with constructor
function Greeter() {}
Greeter.prototype.greet = function () { return "hi"; };
const g = new Greeter();

// ES6 class — sugar over prototype
class GreeterClass {
  greet() { return "hi"; }
}
typeof GreeterClass;     // "function"
GreeterClass.prototype.greet;  // function

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What is `Object.getPrototypeOf()` and `Object.setPrototypeOf()`?
// A: `getPrototypeOf(obj)` returns `obj`'s prototype — replacement for `__proto__`. `setPrototypeOf(obj, proto)` changes it (slow, avoid).
// E: Setting prototype at runtime is a known performance killer in V8 — engines deoptimize. Prefer `Object.create()` at construction time.
// code:
const animal = { kind: "mammal" };
const dog = { name: "Rex" };

Object.getPrototypeOf(dog);             // Object.prototype

Object.setPrototypeOf(dog, animal);     // slow!
dog.kind;                                // "mammal" (inherited now)
Object.getPrototypeOf(dog) === animal;  // true

// Better — at creation
const dog2 = Object.create(animal);
dog2.name = "Rex";
