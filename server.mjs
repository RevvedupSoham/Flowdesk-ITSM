import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { service, identity, Invalid, Conflict } from "./app/api.ts";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const {
  SUPABASE_URL: url,
  SUPABASE_PUBLISHABLE_KEY: key,
  SUPABASE_SECRET_KEY: secret,
} = process.env;
if (
  key?.includes("REPLACE") ||
  secret?.includes("REPLACE") ||
  !url?.startsWith("https://") ||
  !key?.startsWith("sb_publishable_") ||
  !secret?.startsWith("sb_secret_")
)
  throw Error(
    "Configure the project URL, publishable and secret keys in .env. See docs/setup.md.",
  );
const allowed = (process.env.FLOWDESK_EMAILS || "")
  .toLowerCase()
  .split(",")
  .map((x) => x.trim())
  .filter(Boolean);
const production = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 3000);
const client = createClient(url, secret, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
const listeners = new Set();
const notify = () => {
  for (const res of listeners) res.write("data: refresh\n\n");
};
client
  .channel("desk-notifications")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "flowdesk_tickets" },
    notify,
  )
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "flowdesk_settings" },
    notify,
  )
  .subscribe((status) => {
    if (status === "CHANNEL_ERROR")
      console.warn("Realtime unavailable. Polling remains active.");
  });
const assets = new Map([
  ["/", ["text/html", "public/index.html"]],
  ["/app.css", ["text/css", "app/globals.css"]],
  ["/app.js", ["text/javascript", "public/app.js"]],
]);
createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self' " +
      new URL(url).origin +
      "; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  function send(code, data) {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  }
  try {
    if (
      !production &&
      !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)
    )
      return send(403, {});
    if (path === "/health") return send(200, { ok: true });
    if (path === "/config") return send(200, { url, key });
    if (assets.has(path)) {
      const [type, file] = assets.get(path);
      const body = readFileSync(file);
      res.writeHead(200, { "Content-Type": type + "; charset=utf-8" });
      return res.end(body);
    }
    if (!["/api", "/events"].includes(path)) return send(404, {});
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const user = await identity(client, token, allowed);
    if (!user)
      return send(401, {
        error: "Verify your email and check workspace access.",
      });
    if (path === "/events") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "X-Accel-Buffering": "no",
      });
      res.write(": connected\n\n");
      listeners.add(res);
      const timeout = setTimeout(() => res.end(), 55000);
      res.on("close", () => {
        clearTimeout(timeout);
        listeners.delete(res);
      });
      return;
    }
    let input;
    if (req.method === "POST") {
      if (req.headers["content-type"] !== "application/json")
        return send(415, {});
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 1000000) return send(413, {});
      }
      try {
        input = JSON.parse(raw);
      } catch {
        throw new Invalid("Invalid JSON");
      }
      if (!input || typeof input !== "object")
        throw new Invalid("Invalid input");
    } else if (req.method !== "GET") return send(405, {});
    send(200, await service(client, user, allowed, input));
  } catch (e) {
    const known = e instanceof Invalid || e instanceof Conflict;
    send(known ? (e instanceof Conflict ? 409 : 400) : 503, {
      error: known
        ? e.message
        : "Supabase unavailable. Check the project configuration and migration.",
    });
  }
}).listen(port, production ? "0.0.0.0" : "127.0.0.1", () =>
  console.log(
    production ? "Listening on " + port : "Open http://localhost:" + port,
  ),
);
