// Interview Questions - Answers
// Day 19 (Medium) - Testing in Node.js

// Q: 1. What testing frameworks are popular for Node.js?
// A: Modern: `vitest` (fast, vite-based), `jest` (most popular). Built-in: `node:test` (Node 18+, no deps). Older: `mocha`, `tap`, `ava`. All support unit, integration, and async testing.
// E: For new Node-only projects, consider built-in `node:test` — zero deps, fast, native ESM. For frontend-too projects, vitest or jest.
// code:
// vitest
import { test, expect } from "vitest";
test("add", () => {
  expect(1 + 1).toBe(2);
});

// jest
test("add", () => {
  expect(1 + 1).toBe(2);
});

// node:test (built-in)
const { test } = require("node:test");
const assert = require("node:assert");
test("add", () => {
  assert.strictEqual(1 + 1, 2);
});

// $ node --test
// $ vitest
// $ jest

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is the difference between unit, integration, and end-to-end tests?
// A: Unit: tests one function/module in isolation, mocks dependencies. Integration: tests several modules together (often with real DB). E2E: tests the full system through its public interface (HTTP API, browser).
// E: Pyramid: many fast unit tests, fewer integration, very few E2E. Different feedback speed and confidence.
// code:
// Unit — pure function
test("formatPrice", () => {
  expect(formatPrice(100)).toBe("$1.00");
});

// Integration — real DB
test("UserRepo.create persists", async () => {
  const repo = new UserRepo(testPool);
  const u = await repo.create({ email: "a@b.com" });
  expect(u.id).toBeDefined();
});

// E2E — full HTTP
import request from "supertest";
test("POST /users creates user", async () => {
  const res = await request(app).post("/users").send({ email: "a@b.com" });
  expect(res.status).toBe(201);
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you write asynchronous tests?
// A: Mark the test fn `async` and `await` Promises. Frameworks recognize the returned Promise. Avoid mixing callbacks and Promises in tests.
// E: Don't forget to `await` — a forgotten await means the test passes regardless of the Promise's actual resolution.
// code:
// vitest / jest
test("loads user", async () => {
  const u = await fetchUser(1);
  expect(u.name).toBe("Alice");
});

// Multiple awaits
test("creates and reads", async () => {
  const created = await db.create({ name: "A" });
  const read = await db.find(created.id);
  expect(read).toEqual(created);
});

// Test rejection
test("throws on missing", async () => {
  await expect(fetchUser(999)).rejects.toThrow("not found");
});

// node:test
test("async", async () => {
  const u = await fetchUser(1);
  assert.strictEqual(u.name, "Alice");
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you mock dependencies in tests?
// A: Replace modules/functions with controllable doubles. Vitest/jest provide `vi.mock`/`jest.mock`. Manual: pass dependencies via DI; tests inject mocks. Or use libraries like `sinon`.
// E: Mocking is for unit tests. Integration tests should use real services (or test containers). Don't mock what you don't own — use a thin wrapper.
// code:
// vitest auto-mock
import { vi } from "vitest";
vi.mock("./api", () => ({
  fetchUser: vi.fn().mockResolvedValue({ id: 1, name: "Mock" }),
}));

// Manual DI (cleaner)
class UserService {
  constructor(api) { this.api = api; }
  async greet(id) { return `hi, ${(await this.api.fetchUser(id)).name}`; }
}

test("greet", async () => {
  const fakeApi = { fetchUser: async () => ({ name: "Mock" }) };
  const svc = new UserService(fakeApi);
  expect(await svc.greet(1)).toBe("hi, Mock");
});

// sinon
const sinon = require("sinon");
const stub = sinon.stub(api, "fetchUser").resolves({ name: "Mock" });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is `supertest` and how do you use it for HTTP testing?
// A: A library for testing HTTP servers without binding to a port — wraps your Express/HTTP app and lets you send requests via a fluent API. Perfect for integration tests.
// E: No live port = parallelizable. Don't `app.listen` — pass the app directly. Pair with a test DB (or transactions that roll back).
// code:
import request from "supertest";
import app from "./app";

test("GET /users/1", async () => {
  const res = await request(app)
    .get("/users/1")
    .set("Authorization", `Bearer ${token}`);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ id: 1 });
});

test("POST /users", async () => {
  const res = await request(app)
    .post("/users")
    .send({ email: "a@b.com", name: "A" });
  expect(res.status).toBe(201);
  expect(res.body.id).toBeDefined();
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you set up test data and teardown?
// A: Use `beforeAll`, `beforeEach`, `afterEach`, `afterAll` hooks. Use transactions or truncation between tests for DB isolation. Avoid cross-test state.
// E: Tests should be order-independent. If they need ordering, that's a code smell — refactor.
// code:
import { beforeEach, afterAll, test } from "vitest";

beforeEach(async () => {
  await db.truncate("users");
});

afterAll(async () => {
  await db.disconnect();
});

test("creates user", async () => {
  const u = await db.users.create({ email: "a@b.com" });
  expect(u.id).toBeDefined();
});

// Transactional rollback (faster than truncate)
beforeEach(async () => {
  await db.query("BEGIN");
});
afterEach(async () => {
  await db.query("ROLLBACK");
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is code coverage and how do you measure it?
// A: % of code (lines/branches/functions) executed by tests. Tools: `c8` (modern, V8 native), `istanbul` (older), built into vitest/jest.
// E: 100% coverage doesn't mean correct tests — focus on meaningful assertions, not coverage chasing. Aim for >80% on business logic; less on glue code.
// code:
// vitest
$ vitest run --coverage
// generates HTML/JSON report

// jest
$ jest --coverage

// node:test + c8
$ npx c8 node --test

// CI threshold
// vitest.config.ts
{
  test: {
    coverage: {
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
      },
    },
  },
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. What are snapshot tests and when should you use them?
// A: Tests that capture a "snapshot" of output (object, string, JSX render) and compare future runs against it. Auto-generated on first run; updated with `--update-snapshots`.
// E: Great for catching unintended changes in serialized output. Bad when used as a substitute for explicit assertions — readers won't understand WHY a test fails.
// code:
// vitest / jest
test("API response shape", () => {
  expect(formatUser(rawUser)).toMatchSnapshot();
});

// Inline snapshot — readable in source
test("greet", () => {
  expect(greet("Alice")).toMatchInlineSnapshot(`"Hello, Alice!"`);
});

// Update on change
$ vitest --update
$ jest -u

// Best practice: explicit when possible
expect(formatUser(rawUser)).toEqual({ id: 1, name: "A" });   // clearer than snapshot

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you test functions that use timers?
// A: Use fake timers from your framework. Replace real timers with controllable ones; advance time manually with `vi.advanceTimersByTime()` / `jest.advanceTimersByTime()`.
// E: Always restore real timers in `afterEach` to avoid leaking state across tests.
// code:
// vitest
import { vi, test, expect, beforeEach, afterEach } from "vitest";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("debounce fires after delay", () => {
  const cb = vi.fn();
  const debounced = debounce(cb, 100);
  debounced();
  expect(cb).not.toHaveBeenCalled();
  vi.advanceTimersByTime(100);
  expect(cb).toHaveBeenCalledOnce();
});

// jest equivalent
beforeEach(() => jest.useFakeTimers());

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you test code that depends on `process.env`?
// A: Save and restore `process.env` in setup/teardown. Or pass config in via DI rather than reading env directly in code under test.
// E: DI is cleaner — the function takes a config object, tests pass any value. Only the entry point reads env.
// code:
// Direct (manageable but fragile)
beforeEach(() => {
  process.env.API_URL = "http://test";
});
afterEach(() => {
  delete process.env.API_URL;
});

// Better — DI
function makeClient({ apiUrl }) {
  return { fetch: (path) => fetch(`${apiUrl}${path}`) };
}

// In tests
const client = makeClient({ apiUrl: "http://test" });

// In production code
const client = makeClient({ apiUrl: process.env.API_URL });
