import test from "node:test";
import assert from "node:assert/strict";
import { transition, autoClose, hour, defaults } from "../app/shared.ts";
const actor = { name: "Desk", email: "desk@example.test", config: defaults };
const caller = { ...actor, email: "caller@example.test", name: "Customer" };
const peer = { ...actor, name: "Taylor", email: "taylor@example.test" };
const input = {
  title: "VPN",
  type: "Incident",
  description: "",
  agent: "",
  priority: "High",
  category: "Network",
  requester: caller.email,
  status: "New",
  note: "",
};
const start = transition(null, input, caller, 1000);
const change = (ticket, status, fields = {}, user = actor) =>
  transition(ticket, { ...ticket, note: "", status, ...fields }, user, 3000);
const fix = { resolutionCode: "Permanent fix", note: "Repaired routing" };
const done = change(start, "Resolved", fix);
test("preserves original SLA and records the resolver", () => {
  assert.equal(done.resolvedBy, actor.name);
  assert.equal(done.resolutionNotes, fix.note);
  assert.equal(done.due, 1000 + 8 * hour);
  assert.equal(done.closeAt, 3000 + 7 * 24 * hour);
});
test("requires code and note", () => {
  assert.throws(() => change(start, "Resolved", { note: "ok" }), /code/);
  assert.throws(
    () => change(start, "Resolved", { ...fix, note: " " }),
    /notes/,
  );
});
test("no direct closure or unconfirmed closure", () => {
  assert.throws(() => change(start, "Closed", {}, peer), /Resolve before/);
  assert.throws(() => change(done, "Closed", {}, peer), /Confirm/);
});
test("caller can confirm and final records are locked", () => {
  const closed = change(done, "Closed", { confirmation: "Confirmed" }, caller);
  assert.equal(closed.closedBy, caller.name);
  assert.throws(() => change(closed, "In progress"), /final/);
});
test("reopen keeps activity and original deadline", () => {
  assert.throws(() => change(done, "In progress"), /Explain/);
  const again = change(done, "In progress", { note: "VPN still down" }, caller);
  assert.equal(again.due, start.due);
  assert.equal(again.resolved, 0);
  assert.equal(again.reopens, 1);
  assert.match(again.history[1].text, /Repaired routing/);
  assert.equal(autoClose(again, done.closeAt), again);
});
test("any signed-in colleague can assign, hold, resolve and close another person’s ticket", () => {
  const assigned = change(start, "In progress", { agent: peer.name }, peer);
  const held = change(
    assigned,
    "On hold",
    { note: "Awaiting reply", holdReason: "Awaiting caller" },
    actor,
  );
  const fixed = change(held, "Resolved", fix, caller);
  const closed = change(fixed, "Closed", { confirmation: "Confirmed" }, peer);
  assert.equal(closed.author, caller.email);
  assert.equal(closed.closedBy, peer.name);
  assert.deepEqual(
    closed.history.map((e) => e.email),
    [peer.email, caller.email, actor.email, peer.email, caller.email],
  );
  assert.equal(
    change(done, "In progress", { note: "Still failing" }, peer).status,
    "In progress",
  );
});
test("auto-close is time bounded, idempotent and optional", () => {
  assert.equal(autoClose(done, done.closeAt - 1), done);
  const closed = autoClose(done, done.closeAt);
  assert.equal(closed.status, "Closed");
  assert.equal(autoClose(closed, done.closeAt + 1), closed);
  assert.equal(
    change(start, "Resolved", fix, {
      ...actor,
      config: { ...defaults, closeDays: 0 },
    }).closeAt,
    0,
  );
});
test("hold and resume", () => {
  assert.throws(() => change(start, "On hold"), /reason/);
  const held = change(start, "On hold", {
    note: "Check logs",
    holdReason: "Awaiting vendor",
  });
  assert.equal(change(held, "In progress").holdReason, "");
});
test("cancel requires reason and is final", () => {
  assert.throws(() => change(start, "Cancelled"), /reason/);
  const cancelled = change(start, "Cancelled", { note: "Duplicate" });
  assert.throws(() => change(cancelled, "Resolved", fix));
});
import { statusStart } from "../app/shared.ts";
test("unassigned existing service request can go on hold, resume and resolve with timestamps", () => {
  const req = transition(
    null,
    { ...input, type: "Service request" },
    caller,
    100,
  );
  const held = transition(
    req,
    {
      ...req,
      status: "On hold",
      note: "Waiting for reply",
      holdReason: "Awaiting caller",
    },
    peer,
    200,
  );
  const note = transition(held, { ...held, note: "Sent reminder" }, peer, 250);
  assert.equal(statusStart(note), 200);
  const resumed = transition(
    note,
    { ...note, status: "In progress", note: "Received reply" },
    peer,
    300,
  );
  const resolved = transition(
    resumed,
    { ...resumed, status: "Resolved", ...fix },
    peer,
    400,
  );
  assert.equal(resolved.resolved, 400);
  assert.deepEqual(
    resolved.history.filter((e) => e.to).map((e) => [e.to, e.at]),
    [
      ["Resolved", 400],
      ["In progress", 300],
      ["On hold", 200],
      ["New", 100],
    ],
  );
  assert.equal(
    transition(
      req,
      {
        ...req,
        status: "On hold",
        note: "test",
        holdReason: "Awaiting caller",
      },
      caller,
      200,
    ).status,
    "On hold",
  );
});
