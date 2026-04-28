// Interview Questions - Answers
// Day 27 (Hard) - GraphQL in Node.js

// Q: 1. What is GraphQL and how does it differ from REST?
// A: GraphQL is a query language and runtime for APIs. Clients specify exactly what fields they want; server returns just that. Single endpoint (`/graphql`) with strongly-typed schema. REST has many endpoints with fixed shapes.
// E: Trade-offs: less over-fetching, single round-trip for related data; harder caching, complex auth/authorization, N+1 risk without DataLoader.
// code:
// REST — fixed shapes
GET /users/1
{ id: 1, name: "Alice", email: "...", createdAt: ..., bio: ... }

// GraphQL — pick fields
POST /graphql
{ user(id: 1) { name email posts { title } } }
// Response: { user: { name: "Alice", email: "...", posts: [...] } }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you set up a GraphQL server in Node?
// A: Popular options: Apollo Server, GraphQL Yoga, Mercurius (Fastify), graphql-helix. Define schema (SDL), implement resolvers, expose `/graphql`.
// E: For new apps, GraphQL Yoga or Apollo Server 4 are good defaults. Co-locate schema and resolvers per feature module.
// code:
// Apollo Server 4 + Express
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@apollo/server/express4");

const typeDefs = `
  type User { id: ID! name: String! posts: [Post!]! }
  type Post { id: ID! title: String! }
  type Query { user(id: ID!): User }
`;

const resolvers = {
  Query: {
    user: (_, { id }) => db.users.find(id),
  },
  User: {
    posts: (user) => db.posts.findByUser(user.id),
  },
};

const server = new ApolloServer({ typeDefs, resolvers });
await server.start();
app.use("/graphql", expressMiddleware(server));

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. What is a GraphQL resolver?
// A: A function that fetches the data for a field. Each field has a resolver. Receives `(parent, args, context, info)`. The runtime composes them based on the query.
// E: Keep resolvers thin — call services/repos, not raw DB or business logic. The schema is the API contract; resolvers wire it.
// code:
const resolvers = {
  Query: {
    // top-level
    user: (_, { id }, ctx) => ctx.userService.find(id),
  },
  Mutation: {
    createPost: async (_, { input }, ctx) => {
      requireAuth(ctx);
      return ctx.postService.create({ ...input, authorId: ctx.user.id });
    },
  },
  User: {
    // resolve fields
    posts: (user, args, ctx) => ctx.postService.findByUser(user.id),
    fullName: (user) => `${user.first} ${user.last}`,
  },
  // Custom scalar
  Date: {
    serialize: (v) => v.toISOString(),
    parseValue: (v) => new Date(v),
  },
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What is the N+1 query problem in GraphQL and how does DataLoader fix it?
// A: A query like `users { posts { title } }` triggers 1 query for users and N queries for each user's posts. DataLoader batches and caches loads within a single request — collapses N queries into 1.
// E: Create a fresh DataLoader per request (in `context`). They batch by key in a single tick.
// code:
const DataLoader = require("dataloader");

// Per-request loader factory
function createLoaders() {
  return {
    postsByUser: new DataLoader(async (userIds) => {
      const posts = await db.posts.find({ userId: { $in: userIds } });
      return userIds.map(id => posts.filter(p => p.userId === id));
    }),
  };
}

// In context per request
const server = new ApolloServer({ typeDefs, resolvers });
app.use("/graphql", expressMiddleware(server, {
  context: async ({ req }) => ({ user: req.user, loaders: createLoaders() }),
}));

// In resolvers
User: {
  posts: (user, _, ctx) => ctx.loaders.postsByUser.load(user.id),
},

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you handle authentication and authorization in GraphQL?
// A: Authenticate at the HTTP layer (extract user, attach to context). Authorize in resolvers — check user permissions before returning data. For complex schemas, use directives or shield-like libraries.
// E: Don't trust the GraphQL operation — clients can request anything. Authorization is per-field/resolver, not just per-endpoint.
// code:
// Context — auth happens here
const server = new ApolloServer({
  typeDefs, resolvers,
});

app.use("/graphql", expressMiddleware(server, {
  context: async ({ req }) => {
    const user = await authenticate(req);
    return { user };
  },
}));

// Resolvers check permissions
const resolvers = {
  Query: {
    me: (_, __, ctx) => {
      if (!ctx.user) throw new GraphQLError("auth required", { extensions: { code: "UNAUTHENTICATED" }});
      return ctx.user;
    },
    secretReport: (_, __, ctx) => {
      if (ctx.user?.role !== "admin") throw new GraphQLError("forbidden");
      return getReport();
    },
  },
};

// graphql-shield (rule-based)
const { rule, shield, allow } = require("graphql-shield");
const isAuth = rule()((_, __, ctx) => ctx.user != null);
const permissions = shield({ Query: { me: isAuth, secretReport: isAdmin } });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you handle errors in GraphQL?
// A: Throw `GraphQLError` with `extensions.code` for typed errors. The response includes an `errors` array with details. Customize the error formatter to scrub stack traces in production.
// E: Use error codes clients can switch on. Avoid leaking internals. For multi-error queries, GraphQL returns partial data + errors.
// code:
const { GraphQLError } = require("graphql");

throw new GraphQLError("not found", {
  extensions: { code: "NOT_FOUND", http: { status: 404 } },
});

// Custom formatter
const server = new ApolloServer({
  typeDefs, resolvers,
  formatError: (err) => {
    if (process.env.NODE_ENV === "production") {
      delete err.extensions?.stacktrace;
    }
    return err;
  },
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What are GraphQL subscriptions?
// A: Real-time updates over WebSocket — clients subscribe to events; server pushes when data changes. Implemented with `graphql-ws` (modern) or `subscriptions-transport-ws` (legacy).
// E: Use for chat, live dashboards, collaborative editing. Subscriptions require persistent state — use Redis pub/sub for multi-instance.
// code:
const { useServer } = require("graphql-ws/lib/use/ws");
const { WebSocketServer } = require("ws");

const wsServer = new WebSocketServer({ server: httpServer, path: "/graphql" });
useServer({ schema }, wsServer);

// Schema
type Subscription {
  postAdded: Post!
}

// Resolver
const { PubSub } = require("graphql-subscriptions");
const pubsub = new PubSub();

const resolvers = {
  Subscription: {
    postAdded: { subscribe: () => pubsub.asyncIterator(["POST_ADDED"]) },
  },
  Mutation: {
    createPost: async (_, { input }) => {
      const post = await db.posts.create(input);
      pubsub.publish("POST_ADDED", { postAdded: post });
      return post;
    },
  },
};

// Distributed — RedisPubSub
const { RedisPubSub } = require("graphql-redis-subscriptions");
const pubsub2 = new RedisPubSub({ connection: { host: "redis" } });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you protect a GraphQL API from malicious queries?
// A: Limit query depth, complexity, and field count. Use persisted queries (clients send only an ID; server has the query stored). Rate-limit per user. Validate input with custom directives.
// E: GraphQL's flexibility is a DoS surface. Without limits, a deeply nested query can crash your DB.
// code:
// Depth limit
const depthLimit = require("graphql-depth-limit");
const server = new ApolloServer({
  typeDefs, resolvers,
  validationRules: [depthLimit(7)],
});

// Complexity limit
const { createComplexityLimitRule } = require("graphql-validation-complexity");
const server2 = new ApolloServer({
  validationRules: [createComplexityLimitRule(1000)],
});

// Persisted queries
const server3 = new ApolloServer({
  persistedQueries: { cache: redisStore },
});
// Client sends { extensions: { persistedQuery: { sha256Hash } } }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you handle file uploads in GraphQL?
// A: Use `graphql-upload` (multipart form spec). Clients send multipart requests; server resolves `Upload` scalar to a stream. Apollo Server requires explicit setup (security implications).
// E: Or skip GraphQL for uploads — use a separate REST endpoint and pass the resulting file URL in a GraphQL mutation. Simpler and easier to scale.
// code:
const { graphqlUploadExpress } = require("graphql-upload");

app.use("/graphql", graphqlUploadExpress({ maxFileSize: 10_000_000, maxFiles: 5 }));

// schema
scalar Upload
type Mutation { uploadAvatar(file: Upload!): String! }

// resolver
const resolvers = {
  Upload: GraphQLUpload,
  Mutation: {
    uploadAvatar: async (_, { file }) => {
      const { createReadStream, filename, mimetype } = await file;
      const stream = createReadStream();
      const url = await s3Upload(stream, filename);
      return url;
    },
  },
};

// Alternative — REST upload + GraphQL link
app.post("/upload", upload.single("file"), (req, res) => {
  res.json({ url: req.file.location });
});
// Then in GraphQL mutation, pass the URL string

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. When should you use GraphQL vs REST?
// A: GraphQL: many clients with varied data needs (mobile + web), nested relations, rapid frontend iteration. REST: simpler caching (CDN, HTTP), public APIs, file streaming, infrastructure familiarity.
// E: Both can coexist. Many teams use GraphQL for internal app traffic and REST for public/integration APIs.
// code:
// GraphQL wins
// - Mobile app fetching user + their orders + items in one round trip
// - Frontend evolves quickly, BE doesn't want to add endpoints

// REST wins
// - Public API consumed by many partners (familiar, cacheable)
// - File uploads/downloads, streaming
// - Simple CRUD with HTTP caching at CDN

// Hybrid
// /graphql       — main app
// /api/v1/...    — public REST API
// /webhooks      — incoming integration callbacks
