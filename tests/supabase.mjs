import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { identity, service, Conflict, Invalid } from "../app/api.ts";
import { spawn } from "node:child_process";
import { once } from "node:events";
const user = {
  id: "7df88040-b49e-4bc8-be1d-79a5342c6136",
  email: "first@example.test",
  email_confirmed_at: new Date().toISOString(),
};
const second = {
  ...user,
  id: "86624845-7cf9-41a9-9569-75b5d72562f3",
  email: "second@example.test",
};
const input = {
  title: "Printer",
  description: "Offline",
  type: "Incident",
  priority: "Low",
  category: "Hardware",
  requester: user.email,
  agent: second.email,
  status: "New",
};
function mock() {
  let row = null;
  const client = createClient("https://example.invalid", "test-only", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url, opts) => {
        const path = new URL(url).pathname;
        const body = opts.body ? JSON.parse(opts.body) : null;
        if (path === "/auth/v1/user") return Response.json(user);
        if (path === "/auth/v1/admin/users")
          return Response.json({
            users: [user, second, { email: "unverified@example.test" }],
          });
        if (path === "/rest/v1/flowdesk_settings")
          return Response.json({
            id: 1,
            hours: [4, 8, 24, 48],
            close_days: 7,
            ...body,
          });
        if (path === "/rest/v1/flowdesk_tickets") {
          if (opts.method === "POST") {
            row = { ...body, id: 1, version: 1 };
            return Response.json({ id: 1 });
          }
          if (opts.method === "PATCH") {
            row = { ...row, ...body };
            return Response.json({ id: 1 });
          }
          return Response.json(row ? [row] : []);
        }
        throw Error("Unexpected path " + path);
      },
    },
  });
  return client;
}
test("only confirmed email identities are accepted", async () => {
  const client = mock();
  assert.equal(await identity(client, "", []), null);
  assert.equal(await identity(client, "test", [second.email]), null);
  assert.equal((await identity(client, "test", [])).name, user.email);
  for (const invalid of [
    { ...user, is_anonymous: true },
    { ...user, email_confirmed_at: null },
  ]) {
    assert.equal(
      await identity(
        { auth: { getUser: async () => ({ data: { user: invalid } }) } },
        "test",
        [],
      ),
      null,
    );
  }
});
test("Supabase SDK routes, confirmed assignments, server identity and stale writes", async () => {
  const client = mock();
  const who = await identity(client, "test", []);
  const desk = await service(client, who, []);
  assert.deepEqual(desk.config.agents, [user.email, second.email]);
  assert.deepEqual(desk.tickets, []);
  await assert.rejects(
    service(client, who, [], { ...input, agent: "unverified@example.test" }),
    Invalid,
  );
  await service(client, who, [], {
    ...input,
    author: "fake",
    history: [{ by: "fake" }],
  });
  const ticket = (await service(client, who, [])).tickets[0];
  assert.equal(ticket.author, user.email);
  assert.equal(ticket.history[0].by, user.email);
  await service(client, who, [], { ...ticket, status: "In progress" });
  await assert.rejects(service(client, who, [], ticket), Conflict);
  assert.equal((await service(client, who, [])).tickets[0].version, 2);
  await service(client, who, [], {
    action: "config",
    hours: [1, 2, 3, 4],
    closeDays: 0,
  });
});
test(
  "public config omits server secrets and anonymous calls fail",
  { timeout: 12000 },
  async () => {
    const port = 32000 + Math.floor(Math.random() * 10000);
    const secret = "sb_secret_" + "offline-test";
    const server = spawn(process.execPath, ["server.mjs"], {
      env: {
        ...process.env,
        NODE_ENV: "test",
        PORT: String(port),
        SUPABASE_URL: "https://example.invalid",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_" + "offline-test",
        SUPABASE_SECRET_KEY: secret,
      },
      stdio: ["ignore", "pipe", "inherit"],
    });
    try {
      await Promise.race([
        once(server.stdout, "data"),
        once(server, "exit").then(() => {
          throw Error("Server exited");
        }),
      ]);
      const base = "http://127.0.0.1:" + port;
      for (const path of ["/config", "/", "/app.css", "/app.js"]) {
        const res = await fetch(base + path);
        assert.equal(res.status, 200);
        assert.equal((await res.text()).includes(secret), false);
      }
      for (const path of ["/api", "/events"])
        assert.equal((await fetch(base + path)).status, 401);
      assert.equal((await fetch(base + "/.env")).status, 404);
    } finally {
      server.kill();
    }
  },
);
