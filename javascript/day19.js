// Interview Questions - Answers
// Day 19 (Medium) - Iterators & Generators

// Q: 1. What is the iterator protocol?
// A: An iterator is an object with a `next()` method returning `{ value, done }`. Each call advances the iteration; when exhausted, `done: true`.
// E: This is the underlying contract used by `for...of`, spread, destructuring, etc. Any object can be made iterable by implementing it.
// code:
function makeIterator(arr) {
  let i = 0;
  return {
    next() {
      return i < arr.length
        ? { value: arr[i++], done: false }
        : { value: undefined, done: true };
    },
  };
}

const it = makeIterator(["a","b"]);
it.next();   // { value: "a", done: false }
it.next();   // { value: "b", done: false }
it.next();   // { value: undefined, done: true }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the iterable protocol?
// A: An iterable is an object with a `[Symbol.iterator]()` method that returns an iterator. Iterables can be used with `for...of`, spread, destructuring, `Array.from`, etc.
// E: Built-in iterables: Array, String, Map, Set, NodeList, generators. Make custom classes iterable for cleaner consumption.
// code:
class Range {
  constructor(start, end) { this.start = start; this.end = end; }
  [Symbol.iterator]() {
    let n = this.start;
    const end = this.end;
    return {
      next: () => n < end
        ? { value: n++, done: false }
        : { value: undefined, done: true },
    };
  }
}

const r = new Range(1, 4);
for (const n of r) console.log(n);     // 1, 2, 3
[...r];                                  // [1, 2, 3]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is a generator function?
// A: A generator is a function declared with `function*`. Calling it doesn't execute the body — it returns a generator object (an iterator/iterable) that can be advanced with `.next()`.
// E: Generators are the easiest way to create custom iterables. They suspend execution at each `yield` and resume on the next `.next()` call.
// code:
function* counter() {
  let i = 0;
  while (true) yield i++;
}

const c = counter();
c.next().value;   // 0
c.next().value;   // 1
c.next().value;   // 2

// Iterable + iterator
function* range(start, end) {
  for (let i = start; i < end; i++) yield i;
}
[...range(1, 5)];   // [1, 2, 3, 4]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How does `yield` work?
// A: `yield expression` pauses the generator and returns `{ value: expression, done: false }`. Execution resumes on the next `.next()` call. `.next(arg)` makes `arg` the value of the `yield` expression.
// E: This bidirectional communication enables coroutines and complex control flow. Most uses just yield values one-way.
// code:
function* dialog() {
  const name = yield "What's your name?";
  yield `Hello, ${name}`;
}

const g = dialog();
g.next().value;        // "What's your name?"
g.next("Alice").value; // "Hello, Alice"

// Yield delegates with yield*
function* inner() { yield 1; yield 2; }
function* outer() { yield 0; yield* inner(); yield 3; }
[...outer()];          // [0, 1, 2, 3]

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is the difference between `return` and `yield` in a generator?
// A: `yield` pauses and emits a value. `return` ends the generator with `{ value, done: true }`. Subsequent `.next()` calls also return `{ value: undefined, done: true }`.
// E: `for...of` ignores the return value (only uses values where `done: false`). For explicit access, use `.next()` directly.
// code:
function* gen() {
  yield 1;
  yield 2;
  return "the end";
  yield 3;        // unreachable
}

const g = gen();
g.next();         // { value: 1, done: false }
g.next();         // { value: 2, done: false }
g.next();         // { value: "the end", done: true }
g.next();         // { value: undefined, done: true }

[...gen()];       // [1, 2] — return value not included

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What is `yield*`?
// A: `yield* iterable` delegates iteration to another iterable (often another generator). It yields each value from the inner iterable until exhausted.
// E: Useful for composition — split a complex generator into smaller ones. Also propagates the inner generator's return value.
// code:
function* numbers() { yield 1; yield 2; }
function* letters() { yield "a"; yield "b"; }
function* both() {
  yield* numbers();
  yield* letters();
}

[...both()];   // [1, 2, "a", "b"]

// Tree traversal
function* walk(node) {
  yield node.value;
  for (const child of node.children) yield* walk(child);
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you create an infinite sequence with generators?
// A: Use a generator with an unbounded loop and `yield`. The values are computed lazily — only what's pulled is generated. Combine with `take`/limit to avoid infinite loops.
// E: Memory-efficient for streams, IDs, sequences. Don't spread into an array — that runs forever.
// code:
function* naturals() {
  let n = 1;
  while (true) yield n++;
}

function* take(iter, n) {
  for (const v of iter) {
    if (n-- <= 0) return;
    yield v;
  }
}

[...take(naturals(), 5)];     // [1, 2, 3, 4, 5]

// Fibonacci generator
function* fib() {
  let [a, b] = [0, 1];
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What is the `next()` method?
// A: `next(value)` advances the generator to the next `yield`. The optional `value` is delivered as the result of the previously suspended `yield` expression.
// E: This bidirectional flow lets generators implement coroutines, state machines, and async runners. The first `next()` call's argument is ignored (no prior yield).
// code:
function* compute() {
  const x = yield "give x";
  const y = yield "give y";
  yield x + y;
}

const g = compute();
g.next();        // { value: "give x", done: false }
g.next(10);      // { value: "give y", done: false }  — 10 → x
g.next(20);      // { value: 30, done: false }        — 20 → y
g.next();        // { value: undefined, done: true }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you implement `Symbol.iterator` on a custom object?
// A: Define a `[Symbol.iterator]()` method that returns an iterator object (with `.next()`). Often the easiest is to make it a generator function.
// E: This makes your object work with `for...of`, spread, destructuring — the entire iteration ecosystem.
// code:
class LinkedList {
  constructor() { this.head = null; }
  add(val) { this.head = { val, next: this.head }; }

  *[Symbol.iterator]() {        // generator method
    let node = this.head;
    while (node) {
      yield node.val;
      node = node.next;
    }
  }
}

const list = new LinkedList();
list.add(1); list.add(2); list.add(3);
[...list];                      // [3, 2, 1]
for (const v of list) console.log(v);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are async generators (`async function*`)?
// A: Async generators yield Promises and support `await` inside. Consumed with `for await...of`. Useful for streaming data — pagination, websockets, file streams.
// E: Each yielded value can come from an async source. The consumer awaits each one before processing.
// code:
async function* fetchPages(url) {
  let next = url;
  while (next) {
    const res = await fetch(next);
    const data = await res.json();
    yield data.items;
    next = data.nextUrl;
  }
}

for await (const items of fetchPages("/api/page1")) {
  console.log(items);
}

// Stream lines from a file
async function* lines(stream) {
  let buf = "";
  for await (const chunk of stream) {
    buf += chunk;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      yield buf.slice(0, i);
      buf = buf.slice(i + 1);
    }
  }
  if (buf) yield buf;
}
