// Interview Questions - Answers
// Day 16 (Medium) - Database Integration

// Q: 1. What are the popular ways to connect Node to a database?
// A: Native drivers (`pg` for PostgreSQL, `mysql2`, `mongodb`), query builders (`knex`, `kysely`), ORMs (`prisma`, `sequelize`, `typeorm`, `drizzle`), or no-code APIs (Supabase, PlanetScale).
// E: Drivers are fast/lean. ORMs add safety, types, migrations, but more abstraction. Choose based on team familiarity and complexity.
// code:
// pg driver
const { Pool } = require("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const { rows } = await pool.query("SELECT * FROM users WHERE id = $1", [42]);

// MongoDB driver
const { MongoClient } = require("mongodb");
const client = new MongoClient(uri);
await client.connect();
const users = client.db("app").collection("users");
const u = await users.findOne({ _id: 42 });

// Prisma (ORM)
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const u = await prisma.user.findUnique({ where: { id: 42 } });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What is connection pooling and why does it matter?
// A: Reusing a fixed set of database connections instead of opening a new one per request. Reduces latency and resource use; without pooling, the DB quickly hits its connection limit.
// E: All Node DB drivers support pooling. Configure max pool size based on DB capacity and traffic. Use a single shared pool per process.
// code:
const { Pool } = require("pg");

// Singleton — one pool for the whole app
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

module.exports = pool;

// usage
const { rows } = await pool.query("SELECT 1");

// Don't connect per request!
// Bad: const client = new Client(); await client.connect(); ...

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you prevent SQL injection?
// A: Use parameterized queries (placeholders) — never string-concatenate user input. ORMs handle this automatically; raw drivers require explicit placeholders.
// E: Validating input is helpful but NOT a substitute for parameterization. The DB driver escapes values correctly.
// code:
// VULNERABLE — never do this
const q = `SELECT * FROM users WHERE name = '${name}'`;
await pool.query(q);

// SAFE — parameterized
await pool.query("SELECT * FROM users WHERE name = $1", [name]);
await mysql.query("SELECT * FROM users WHERE name = ?", [name]);

// SAFE — ORM
await prisma.user.findFirst({ where: { name } });

// Identifier injection (table/column names) — still need allowlist
const ALLOWED_SORTS = ["name", "createdAt", "id"];
if (!ALLOWED_SORTS.includes(sortField)) throw new Error("invalid sort");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are database transactions in Node.js?
// A: A unit of work where multiple queries either ALL commit together or ALL roll back. Used when consistency requires multiple changes (e.g., transferring money between accounts).
// E: Each driver/ORM has its own API. Wrap in try/catch and rollback on error. Use them whenever multiple writes must be atomic.
// code:
// pg
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("UPDATE accounts SET balance = balance - $1 WHERE id = $2", [100, fromId]);
  await client.query("UPDATE accounts SET balance = balance + $1 WHERE id = $2", [100, toId]);
  await client.query("COMMIT");
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
}

// Prisma
await prisma.$transaction(async (tx) => {
  await tx.account.update({ where: { id: fromId }, data: { balance: { decrement: 100 } } });
  await tx.account.update({ where: { id: toId },   data: { balance: { increment: 100 } } });
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. What is an ORM and what are the trade-offs?
// A: Object-Relational Mapper — abstracts SQL into objects/methods. Trade-offs: type safety, migrations, and DX vs performance overhead, abstraction leaks, and learning curve.
// E: Prisma & Drizzle are modern Node ORMs with strong TypeScript support. For high-perf scenarios, raw SQL or query builders may win.
// code:
// Prisma — declarative schema
// schema.prisma
model User {
  id    Int    @id @default(autoincrement())
  email String @unique
  posts Post[]
}

// Generated client
const user = await prisma.user.findUnique({
  where: { id: 1 },
  include: { posts: true },
});

// Drizzle — SQL-flavored
import { drizzle } from "drizzle-orm";
const db = drizzle(pool);
const users = await db.select().from(usersTable).where(eq(usersTable.id, 1));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle database migrations?
// A: Use a migration tool to track and apply schema changes — `prisma migrate`, `knex migrate`, `node-pg-migrate`, `drizzle-kit`. Migrations are versioned files committed to git.
// E: Never edit applied migrations — write a new one. Test migrations on a staging database before production. Backwards-compatible changes only when zero-downtime is needed.
// code:
// prisma migrate dev — generates and applies migration
// prisma migrate deploy — applies in production

// node-pg-migrate
$ npm install -D node-pg-migrate
$ npm run migrate create add-users-table
// migrations/202404... add-users-table.cjs
exports.up = (pgm) => {
  pgm.createTable("users", {
    id: "id",
    email: { type: "text", unique: true, notNull: true },
    created_at: { type: "timestamptz", default: pgm.func("now()") },
  });
};
exports.down = (pgm) => pgm.dropTable("users");

// $ npm run migrate up

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What is the N+1 query problem?
// A: When fetching N items and then making 1 additional query per item to fetch related data (1 + N total queries). Brutal for performance — especially in loops over collections.
// E: Solutions: JOIN, eager loading (`include`/`with`), `IN(...)` batch queries, DataLoader pattern.
// code:
// N+1 — bad
const posts = await db.posts.findMany();           // 1 query
for (const post of posts) {
  post.author = await db.users.find(post.authorId); // N queries
}

// Eager-load
const posts = await db.posts.findMany({
  include: { author: true },                        // 1 join query
});

// IN batch
const posts = await db.posts.findMany();
const authorIds = [...new Set(posts.map(p => p.authorId))];
const authors = await db.users.find({ id: { $in: authorIds } });
const byId = new Map(authors.map(a => [a.id, a]));
posts.forEach(p => p.author = byId.get(p.authorId));

// DataLoader (GraphQL pattern)
const loader = new DataLoader(ids => db.users.find({ id: { $in: ids } }));
posts.forEach(async p => p.author = await loader.load(p.authorId));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you handle database errors gracefully?
// A: Catch driver-specific error codes (e.g., `23505` unique violation in PG) and translate them to your error types. Don't leak raw DB messages to clients.
// E: Each DB has its own error codes. Map them centrally for consistent API responses (e.g., 409 on duplicate key).
// code:
const PG_UNIQUE_VIOLATION = "23505";
const PG_FOREIGN_KEY_VIOLATION = "23503";

async function createUser(input) {
  try {
    return await db.users.create({ data: input });
  } catch (err) {
    if (err.code === PG_UNIQUE_VIOLATION) {
      throw new HttpError(409, "email already exists", "DUPLICATE");
    }
    throw err;
  }
}

// Prisma errors
import { Prisma } from "@prisma/client";
try { /* ... */ }
catch (err) {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") throw new HttpError(409, "duplicate");
    if (err.code === "P2025") throw new HttpError(404, "not found");
  }
  throw err;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you set up a repository pattern?
// A: Create a layer between business logic and the DB. Each repository exposes domain operations (`findById`, `create`, `delete`) and hides DB-specific details. Improves testability.
// E: Don't over-engineer for small apps. For large codebases, repos make swapping DB or mocking in tests far easier.
// code:
// repos/userRepo.js
class UserRepo {
  constructor(pool) { this.pool = pool; }
  async findById(id) {
    const { rows } = await this.pool.query("SELECT * FROM users WHERE id = $1", [id]);
    return rows[0] ?? null;
  }
  async create({ email, name }) {
    const { rows } = await this.pool.query(
      "INSERT INTO users(email, name) VALUES($1, $2) RETURNING *", [email, name]);
    return rows[0];
  }
}

// Service uses repo
class UserService {
  constructor(repo) { this.repo = repo; }
  async getProfile(id) {
    const u = await this.repo.findById(id);
    if (!u) throw new NotFoundError("user");
    return u;
  }
}

// In tests, swap with mock
const fakeRepo = { findById: jest.fn().mockResolvedValue({ id: 1 }) };
new UserService(fakeRepo);

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you handle DB connection retries and health checks?
// A: On startup, retry connecting with exponential backoff. Expose a `/health` endpoint that runs a trivial query. Use circuit breakers for repeated failures.
// E: k8s/load balancers use health checks to route traffic. Distinguish "live" (process running) from "ready" (DB connected, can serve traffic).
// code:
async function connectWithRetry(maxAttempts = 5) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (err) {
      const wait = Math.min(1000 * 2 ** i, 30_000);
      console.warn(`db retry in ${wait}ms`, err.message);
      await new Promise(r => setTimeout(r, wait));
    }
  }
  throw new Error("db unreachable");
}

await connectWithRetry();

// Health endpoints
app.get("/live", (req, res) => res.json({ ok: true }));   // process up
app.get("/ready", async (req, res) => {                    // can serve
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});
