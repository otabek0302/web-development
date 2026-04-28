// Interview Questions - Answers
// Day 20 (Medium) - WebSockets & Real-time

// Q: 1. What is WebSocket and how does it differ from HTTP?
// A: WebSocket is a persistent, full-duplex protocol over a single TCP connection. After an HTTP "upgrade" handshake, both client and server can send messages anytime. HTTP is request-response; WebSocket is bidirectional.
// E: Use for real-time features: chat, live updates, collaborative editing, gaming. For server-only push, Server-Sent Events (SSE) are simpler.
// code:
// Server (ws library)
const { WebSocketServer } = require("ws");
const wss = new WebSocketServer({ port: 8080 });

wss.on("connection", (ws) => {
  ws.on("message", (msg) => {
    console.log("got:", msg.toString());
    ws.send("echo: " + msg);
  });
  ws.send("welcome");
});

// Client (browser)
const ws = new WebSocket("ws://localhost:8080");
ws.onmessage = (e) => console.log(e.data);
ws.onopen = () => ws.send("hi");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. How do you set up a WebSocket server with Node?
// A: Use the `ws` library (lightweight, RFC-compliant). Or Socket.IO (higher-level, with rooms, fallbacks, auto-reconnect). Or `uWebSockets.js` (very high performance).
// E: `ws` if you want raw WebSocket. Socket.IO if you want batteries (rooms, namespaces, reconnect) and don't mind the larger client bundle.
// code:
// ws — minimal
const { WebSocketServer } = require("ws");
const wss = new WebSocketServer({ port: 8080 });

// Socket.IO — feature-rich
const { Server } = require("socket.io");
const io = new Server(httpServer, { cors: { origin: "*" } });

io.on("connection", (socket) => {
  console.log("connected:", socket.id);
  socket.emit("welcome", { id: socket.id });
  socket.on("chat", (msg) => io.emit("chat", msg));   // broadcast
});

// Mount on existing HTTP server
const httpServer = http.createServer(app);
const wss2 = new WebSocketServer({ server: httpServer });

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do you broadcast to multiple WebSocket clients?
// A: Maintain a list of connected clients (server's `wss.clients` Set). Iterate and send. For more structure, use rooms (Socket.IO) or implement your own pub/sub.
// E: Filter recipients (e.g., exclude sender, by room). For many connections, use efficient channel libraries or Redis pub/sub for multi-instance broadcast.
// code:
const { WebSocketServer } = require("ws");
const wss = new WebSocketServer({ port: 8080 });

function broadcast(data, exclude) {
  for (const client of wss.clients) {
    if (client.readyState === client.OPEN && client !== exclude) {
      client.send(data);
    }
  }
}

wss.on("connection", (ws) => {
  ws.on("message", (msg) => broadcast(msg.toString(), ws));
});

// Socket.IO — built-in
io.on("connection", (socket) => {
  socket.on("chat", (msg) => socket.broadcast.emit("chat", msg));   // exclude sender
  socket.on("global", (msg) => io.emit("global", msg));               // include all
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What are rooms and namespaces in Socket.IO?
// A: Rooms group sockets that should receive certain messages (e.g., chat-room-42). Namespaces partition the WS surface into logical channels (`/chat`, `/admin`). One connection can join many rooms.
// E: Rooms are runtime-dynamic. Namespaces are fixed at server setup. Use both: namespace per feature, room per chat/group.
// code:
const io = new Server(httpServer);

// Namespaces
const chat = io.of("/chat");
const admin = io.of("/admin");

chat.on("connection", (socket) => {
  socket.on("join", (room) => {
    socket.join(`chat:${room}`);
    chat.to(`chat:${room}`).emit("user-joined", socket.id);
  });

  socket.on("message", ({ room, text }) => {
    chat.to(`chat:${room}`).emit("message", { from: socket.id, text });
  });
});

// Client
const socket = io("/chat");
socket.emit("join", "general");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How do you authenticate WebSocket connections?
// A: Pass a token during the handshake — query string, header, or first message after connection. Verify on the server's `connection` event.
// E: Reject unauthenticated connections immediately. Don't trust client identity claims; verify via JWT or session lookup.
// code:
// Client
const ws = new WebSocket(`ws://localhost:8080?token=${jwt}`);

// Server
const url = require("url");
const { WebSocketServer } = require("ws");

const wss = new WebSocketServer({ noServer: true });

httpServer.on("upgrade", (req, socket, head) => {
  const params = url.parse(req.url, true).query;
  try {
    const user = jwt.verify(params.token, SECRET);
    wss.handleUpgrade(req, socket, head, (ws) => {
      ws.user = user;
      wss.emit("connection", ws, req);
    });
  } catch {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    socket.destroy();
  }
});

// Socket.IO middleware
io.use((socket, next) => {
  try { socket.user = jwt.verify(socket.handshake.auth.token, SECRET); next(); }
  catch (err) { next(new Error("auth")); }
});

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What are Server-Sent Events (SSE) and when to use them?
// A: SSE is a standardized HTTP response with `text/event-stream`, where the server pushes events to a client over a long-lived connection. One-way (server → client). Built into browsers (`EventSource`).
// E: Simpler than WebSockets when you only need server push. Auto-reconnect, no protocol upgrade, works with HTTP/2.
// code:
// Server (Express)
app.get("/events", (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
  });
  res.flushHeaders();

  const id = setInterval(() => {
    res.write(`data: ${JSON.stringify({ time: Date.now() })}\n\n`);
  }, 1000);

  req.on("close", () => clearInterval(id));
});

// Client
const es = new EventSource("/events");
es.onmessage = (e) => {
  const data = JSON.parse(e.data);
  console.log(data);
};

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. How do you handle reconnection?
// A: Native WebSocket has no auto-reconnect; you implement it (exponential backoff). Socket.IO and `EventSource` reconnect by default. Track state to avoid duplicating queued messages.
// E: Limit max retries. Show user-facing status ("offline", "reconnecting"). Re-subscribe to channels on reconnect.
// code:
// WebSocket reconnect (manual)
function connect() {
  let attempts = 0;
  const ws = new WebSocket("ws://localhost:8080");

  ws.onopen = () => { attempts = 0; };
  ws.onclose = () => {
    attempts++;
    const wait = Math.min(1000 * 2 ** attempts, 30_000);
    setTimeout(connect, wait + Math.random() * 1000);   // jitter
  };
  ws.onerror = () => ws.close();   // trigger close
}

connect();

// Socket.IO
const socket = io("ws://...", { reconnection: true, reconnectionAttempts: Infinity });

// EventSource auto-reconnects
const es = new EventSource("/events");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How do you scale WebSockets across multiple Node instances?
// A: Use a pub/sub bus (Redis, NATS) — instance A publishes; all instances forward to their connected clients. Sticky sessions ensure one client stays on one instance.
// E: Without sticky sessions, the WS handshake may go to instance A but the upgrade to B — fails. Configure your load balancer (NGINX `ip_hash`, AWS ALB stickiness).
// code:
// Socket.IO + Redis adapter
const { Server } = require("socket.io");
const { createAdapter } = require("@socket.io/redis-adapter");
const { createClient } = require("redis");

const io = new Server(httpServer);
const pub = createClient({ url: process.env.REDIS_URL });
const sub = pub.duplicate();
await Promise.all([pub.connect(), sub.connect()]);
io.adapter(createAdapter(pub, sub));

// Now io.emit() on any instance reaches clients on all instances

// nginx sticky sessions
// upstream backend {
//   ip_hash;
//   server node1;
//   server node2;
// }

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. How do you handle backpressure / slow clients?
// A: Each WebSocket buffers outgoing messages. Slow clients fill the buffer, which can balloon memory. Drop old messages, disconnect slow clients, or throttle sends.
// E: Monitor `bufferedAmount` (browser) or queue size on server. Set limits. Use lossy queues for stream-like data (e.g., live cursors).
// code:
// ws — check bufferedAmount on server
wss.clients.forEach((client) => {
  if (client.bufferedAmount > 10_000_000) {   // 10MB queued
    client.terminate();                        // drop slow client
  }
});

// Client side
if (ws.bufferedAmount > 1_000_000) {
  // skip send, drop frame
} else {
  ws.send(data);
}

// Backpressure-aware send
function safeSend(ws, msg) {
  if (ws.readyState !== ws.OPEN) return false;
  if (ws.bufferedAmount > 1e7) return false;
  ws.send(msg);
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. What are common security concerns with WebSockets?
// A: (1) Cross-site WebSocket hijacking — verify Origin header. (2) No same-origin policy by default — must check yourself. (3) DoS via many connections — rate-limit per IP. (4) Message size — set max payload. (5) Authentication required — verify on connect.
// E: Treat WebSockets like an API: validate origin, authenticate, rate-limit, validate every incoming message.
// code:
const { WebSocketServer } = require("ws");

const ALLOWED_ORIGINS = ["https://app.com"];

const wss = new WebSocketServer({
  port: 8080,
  maxPayload: 1024 * 1024,        // 1MB max message
  verifyClient: (info, cb) => {
    const origin = info.req.headers.origin;
    if (!ALLOWED_ORIGINS.includes(origin)) return cb(false, 403, "forbidden");
    cb(true);
  },
});

// Per-IP rate limiting
const counts = new Map();
wss.on("connection", (ws, req) => {
  const ip = req.socket.remoteAddress;
  counts.set(ip, (counts.get(ip) || 0) + 1);
  if (counts.get(ip) > 10) return ws.close(1008, "too many");

  ws.on("close", () => counts.set(ip, counts.get(ip) - 1));

  ws.on("message", (raw) => {
    if (raw.length > 1000) return ws.close(1009, "too big");
    let msg;
    try { msg = JSON.parse(raw); } catch { return ws.close(1003, "invalid json"); }
    if (!validate(msg)) return ws.close(1003, "invalid msg");
    handle(msg);
  });
});
