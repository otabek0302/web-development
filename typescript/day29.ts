// Interview Questions - Answers
// Day 29 (Hard) - TypeScript with Frameworks

// Q: 1. How do you type React component props?
// A: Use `interface` or `type` for the props shape. Pass as a generic to `FC<Props>` (older) or just annotate the function: `function Button(props: Props)`.
// E: Modern React: drop `FC` (issues with `children`, generic components). Type the function directly. Use `PropsWithChildren<P>` if you need children.
// code:
import { ReactNode } from "react";

interface ButtonProps {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
  children?: ReactNode;
}

// Modern style — function annotation
function Button({ label, onClick, variant = "primary", children }: ButtonProps) {
  return <button onClick={onClick}>{label}{children}</button>;
}

// Older — FC
const Button2: React.FC<ButtonProps> = ({ label, onClick }) => (
  <button onClick={onClick}>{label}</button>
);

// Generic component
interface ListProps<T> {
  items: T[];
  render: (item: T) => ReactNode;
}

function List<T>({ items, render }: ListProps<T>) {
  return <ul>{items.map(i => <li>{render(i)}</li>)}</ul>;
}

<List items={[1, 2]} render={(n) => n.toFixed()} />;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you type React hooks?
// A: Most are generic — `useState<T>(initial)`, `useRef<T>(null)`. TS infers from the initial value, but explicit types help when state may be undefined or polymorphic.
// E: For complex state, define a discriminated union — narrowing in JSX becomes safe.
// code:
import { useState, useRef, useReducer } from "react";

// Inferred
const [count, setCount] = useState(0);            // number

// Explicit when initial is null
const [user, setUser] = useState<User | null>(null);

// Ref
const inputRef = useRef<HTMLInputElement>(null);

// Reducer with discriminated action
type Action = { type: "inc" } | { type: "set"; value: number };
function reducer(state: number, action: Action): number {
  switch (action.type) {
    case "inc": return state + 1;
    case "set": return action.value;
  }
}
const [state, dispatch] = useReducer(reducer, 0);

// Custom hook
function useCounter(initial: number) {
  const [count, setCount] = useState(initial);
  return { count, increment: () => setCount(c => c + 1) } as const;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you type Express middleware and handlers?
// A: Use `Request`, `Response`, `NextFunction` from `express`. Generic types let you specify params, body, query, response shape: `Request<Params, ResBody, ReqBody, Query>`.
// E: Augment Express's Request via declaration merging for `req.user` and similar additions.
// code:
import { Request, Response, NextFunction, RequestHandler } from "express";

// Basic
const handler: RequestHandler = (req, res, next) => {
  res.json({ ok: true });
};

// Typed body
interface CreateUserBody { email: string; name: string; }
interface UserParams { id: string; }

const createUser: RequestHandler<{}, User, CreateUserBody> = async (req, res) => {
  const u = await db.users.create(req.body);
  res.status(201).json(u);
};

const getUser: RequestHandler<UserParams> = async (req, res) => {
  const u = await db.users.find(Number(req.params.id));
  res.json(u);
};

// Augment Request
declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: string };
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. How do you type a Next.js API route?
// A: `NextApiRequest` and `NextApiResponse<T>` from `next`. The response generic specifies the JSON body shape.
// E: For App Router (Next.js 13+), use `Request` and `Response` (web standards) and infer types from your handlers.
// code:
// Pages Router (Next.js < 13)
import type { NextApiRequest, NextApiResponse } from "next";

type Data = { user: User } | { error: string };

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>
) {
  if (req.method !== "GET") return res.status(405).json({ error: "method" });
  const u = await db.users.find(Number(req.query.id));
  if (!u) return res.status(404).json({ error: "not found" });
  res.status(200).json({ user: u });
}

// App Router (Next.js 13+)
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  return Response.json({ id });
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you type a Vue component (Composition API)?
// A: Use `defineComponent` (or `<script setup lang="ts">`). Props via `defineProps<T>()`; emits via `defineEmits<E>()`.
// E: Vue 3 + TS work well in `<script setup>` style. Generics and reactive types flow through Vue's APIs.
// code:
<script setup lang="ts">
import { ref, computed } from "vue";

interface Props {
  initial: number;
  step?: number;
}

const props = withDefaults(defineProps<Props>(), { step: 1 });

const emit = defineEmits<{
  (e: "change", value: number): void;
  (e: "reset"): void;
}>();

const count = ref(props.initial);
const doubled = computed(() => count.value * 2);

function increment() {
  count.value += props.step;
  emit("change", count.value);
}
</script>

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. How do you type Redux state and actions?
// A: Define state shape, action types (discriminated union), reducer signature. Modern Redux Toolkit handles much of this automatically via `createSlice`.
// E: Use `useDispatch<AppDispatch>()` and `useSelector` with a typed selector. `RootState` derived from the store.
// code:
// Redux Toolkit
import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";

interface CounterState { value: number; }

const counter = createSlice({
  name: "counter",
  initialState: { value: 0 } as CounterState,
  reducers: {
    increment: (state) => { state.value += 1; },
    add: (state, action: PayloadAction<number>) => { state.value += action.payload; },
  },
});

const store = configureStore({
  reducer: { counter: counter.reducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Hooks
import { useDispatch, useSelector, TypedUseSelectorHook } from "react-redux";
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you type Prisma queries?
// A: Prisma generates TypeScript types from your schema. The client is fully typed; results match the requested fields. `select`/`include` change the output type.
// E: Use `Prisma.UserGetPayload<{ include: { posts: true } }>` to derive complex result shapes.
// code:
// schema.prisma
model User {
  id    Int     @id @default(autoincrement())
  email String  @unique
  posts Post[]
}

// In code — fully typed
const user = await prisma.user.findUnique({
  where: { id: 1 },
  include: { posts: true },
});
// user: { id, email, posts: Post[] } | null

// Derive types
type UserWithPosts = Prisma.UserGetPayload<{ include: { posts: true } }>;

// Selective
const u2 = await prisma.user.findUnique({
  where: { id: 1 },
  select: { id: true, email: true },
});
// u2: { id: number; email: string } | null

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you type tRPC routes?
// A: tRPC infers types end-to-end. Define routers/procedures with `t.router({...})`, then export the router type. Clients consume it with full type safety.
// E: No code generation — types flow via TypeScript inference. Combined with zod for input validation.
// code:
// server.ts
import { initTRPC } from "@trpc/server";
import { z } from "zod";

const t = initTRPC.create();

export const appRouter = t.router({
  hello: t.procedure
    .input(z.object({ name: z.string() }))
    .query(({ input }) => `Hello, ${input.name}`),
  getUser: t.procedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => db.users.find(input.id)),
});

export type AppRouter = typeof appRouter;

// client.ts
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import type { AppRouter } from "./server";

const client = createTRPCProxyClient<AppRouter>({ links: [httpBatchLink({ url })] });

const greeting = await client.hello.query({ name: "Alice" });
// greeting: string — fully typed

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you type GraphQL queries with TypeScript?
// A: Use `graphql-codegen` to generate types from your schema and queries. Or use `gql` template tags with libraries like `urql`/`Apollo` that infer types from generated code.
// E: Type generation gives end-to-end safety. Manual typing of queries breaks easily on schema changes.
// code:
// codegen.yml
schema: "./schema.graphql"
documents: "src/**/*.graphql"
generates:
  src/generated/graphql.ts:
    plugins:
      - typescript
      - typescript-operations
      - typed-document-node

// In code
import { GetUserDocument, GetUserQuery, GetUserQueryVariables } from "./generated/graphql";

const { data } = await client.query<GetUserQuery, GetUserQueryVariables>(GetUserDocument, { id: 1 });
data?.user.name;        // typed

// React hooks (Apollo)
const { data, loading } = useGetUserQuery({ variables: { id: 1 } });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do you type a generic data-fetching hook?
// A: Use generics for the response type. Optionally use a fetcher that returns `Promise<T>` so the hook infers from the call.
// E: SWR and TanStack Query are well-typed. Pass a typed fetcher; types flow through.
// code:
import useSWR from "swr";

async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function useUser(id: number) {
  return useSWR<User>(`/api/users/${id}`, fetcher<User>);
}

const { data: user, error, isLoading } = useUser(1);
// user: User | undefined

// TanStack Query
import { useQuery } from "@tanstack/react-query";

function useUsers() {
  return useQuery<User[], Error>({
    queryKey: ["users"],
    queryFn: () => fetcher<User[]>("/api/users"),
  });
}

// Custom hook with full inference
function useApi<T>(url: string) {
  return useSWR<T, Error>(url, fetcher<T>);
}
const { data } = useApi<User[]>("/api/users");
