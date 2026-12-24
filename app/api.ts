import {
  types,
  statuses,
  priorities,
  categories,
  transition,
  autoClose,
} from "./shared.ts";
type Row = Record<string, any>;
export class Invalid extends Error {}
export class Conflict extends Error {}
function checked({ data, error }: any) {
  if (error) {
    console.error("Database request failed", error.code);
    throw Error("Database unavailable");
  }
  return data;
}
export async function identity(client: any, token: string, allowed: string[]) {
  if (!token) return null;
  const { data, error } = await client.auth.getUser(token);
  const u = data?.user;
  if (error || !u?.email_confirmed_at || !u.email || u.is_anonymous)
    return null;
  const email = u.email.toLowerCase();
  if (allowed.length && !allowed.includes(email)) return null;
  return { id: u.id, email, name: email };
}
export async function service(
  client: any,
  user: Row,
  allowed: string[],
  input?: Row,
) {
  const now = Date.now();
  const tickets = () => client.from("flowdesk_tickets");
  const settings = () => client.from("flowdesk_settings");
  const cfg = checked(await settings().select("*").eq("id", 1).single());
  const agents: string[] = [];
  for (let page = 1; ; page++) {
    const { users } = checked(
      await client.auth.admin.listUsers({ page, perPage: 100 }),
    );
    for (const u of users)
      if (
        u.email_confirmed_at &&
        u.email &&
        !u.is_anonymous &&
        (!allowed.length || allowed.includes(u.email.toLowerCase()))
      )
        agents.push(u.email.toLowerCase());
    if (users.length < 100) break;
  }
  const config = { hours: cfg.hours, closeDays: cfg.close_days, agents };
  async function write(row: Row, data: Row) {
    const result = checked(
      await tickets()
        .update({ data, version: row.version + 1 })
        .eq("id", row.id)
        .eq("version", row.version)
        .select("id")
        .maybeSingle(),
    );
    if (!result) throw new Conflict("Ticket changed. Refresh and try again.");
    return result;
  }
  if (!input) {
    const rows = [];
    for (let start = 0; ; start += 100) {
      const batch = checked(
        await tickets()
          .select("id,data,version")
          .order("id", { ascending: false })
          .range(start, start + 99),
      );
      for (const row of batch) {
        const updated = autoClose(row.data, now);
        if (updated !== row.data) {
          await write(row, updated);
          row.version++;
        }
        rows.push({ ...updated, id: row.id, version: row.version });
      }
      if (batch.length < 100) break;
    }
    return { name: user.email, email: user.email, config, tickets: rows };
  }
  if (input.action === "config") {
    const { hours, closeDays } = input;
    if (
      !Number.isInteger(closeDays) ||
      closeDays < 0 ||
      closeDays > 365 ||
      !Array.isArray(hours) ||
      hours.length !== 4 ||
      !hours.every((v) => Number.isInteger(v) && v > 0 && v <= 8760)
    )
      throw new Invalid("Check the SLA targets.");
    checked(
      await settings()
        .update({ hours, close_days: closeDays })
        .eq("id", 1)
        .select("id")
        .single(),
    );
    return { ok: true };
  }
  const {
    id,
    version,
    note = "",
    title,
    type,
    priority,
    category,
    status,
    agent,
    description,
    requester,
  } = input;
  const valid = (v: any, n: number) =>
    typeof v === "string" && v.trim() && v.length <= n;
  if (
    !valid(title, 160) ||
    !valid(requester, 320) ||
    typeof description !== "string" ||
    description.length > 5000 ||
    typeof note !== "string" ||
    note.length > 3000 ||
    !types.includes(type) ||
    !priorities.includes(priority) ||
    !categories.includes(category) ||
    !statuses.includes(status) ||
    typeof agent !== "string" ||
    (id !== undefined && (!Number.isSafeInteger(id) || id <= 0))
  )
    throw new Invalid("Check all ticket fields.");
  const old = id
    ? checked(await tickets().select("*").eq("id", id).maybeSingle())
    : null;
  if (id && (!old || old.version !== version))
    throw new Conflict("Ticket changed. Refresh and try again.");
  if (old && old.data.type !== type)
    throw new Invalid("Ticket type is fixed after creation.");
  if (agent && agent !== old?.data.agent && !agents.includes(agent))
    throw new Invalid("Choose a verified account.");
  if (old) {
    const updated = autoClose(old.data, now);
    if (updated !== old.data) {
      await write(old, updated);
      throw new Conflict("Ticket already closed. Refresh to continue.");
    }
  }
  let data;
  try {
    data = transition(
      old?.data || null,
      { ...input, note },
      { ...user, config },
      now,
    );
  } catch (error: any) {
    throw new Invalid(error.message);
  }
  return old
    ? write(old, data)
    : checked(
        await tickets()
          .insert({ data, created_by: user.id })
          .select("id")
          .single(),
      );
}
