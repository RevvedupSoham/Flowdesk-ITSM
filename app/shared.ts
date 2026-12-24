export const types = ["Incident", "Service request", "Problem", "Change"],
  prefixes = ["INC", "REQ", "PRB", "CHG"],
  statuses = [
    "New",
    "In progress",
    "Pending",
    "Resolved",
    "Closed",
    "On hold",
    "Cancelled",
  ],
  priorities = ["Critical", "High", "Medium", "Low"],
  categories = [
    "Network",
    "Access",
    "Hardware",
    "Software",
    "Email",
    "Infrastructure",
    "Other",
  ];
export const code = (t: any) =>
  prefixes[types.indexOf(t.type)] + String(t.id).padStart(6, "0");
export const defaults = {
  closeDays: 7,
  hours: [4, 8, 24, 48],
  agents: [] as string[],
};
export const hour = 3600000;
export const codes = [
  "Permanent fix",
  "Workaround provided",
  "Configuration corrected",
  "Access restored",
  "Resolved by caller",
  "No fault found",
  "Duplicate",
  "Other",
];
export const reasons = [
  "Awaiting caller",
  "Awaiting vendor",
  "Awaiting change",
  "Awaiting problem investigation",
];
export const terminal = (s: string) => s === "Closed" || s === "Cancelled";
export const onHold = (s: string) => s === "On hold" || s === "Pending";
type Row = Record<string, any>;
export function autoClose(t: Row, now: number) {
  if (t.status !== "Resolved" || !t.closeAt || t.closeAt > now) return t;
  return {
    ...t,
    status: "Closed",
    statusSince: t.closeAt,
    closed: t.closeAt,
    closedBy: "System",
    confirmation: "Auto-closed",
    history: [
      {
        at: t.closeAt,
        from: "Resolved",
        to: "Closed",
        by: "System",
        text: "Closed automatically after the confirmation period elapsed.",
      },
      ...t.history,
    ],
  };
}
export function transition(
  prev: Row | null,
  incoming: Row,
  actor: Row,
  now: number,
) {
  const { name, email, config } = actor;
  const note = incoming.note.trim();
  const data: Row = {};
  for (const k of [
    "title",
    "type",
    "priority",
    "category",
    "status",
    "agent",
    "description",
    "requester",
  ])
    data[k] = incoming[k];
  const next = data.status,
    prior = prev?.status;
  if (terminal(prior)) throw Error("This ticket is final.");
  if (!prev && !["New", "In progress"].includes(next))
    throw Error("Create the ticket before taking this action.");
  if (prev && next === "New" && prior !== "New")
    throw Error("Use In progress to resume work.");
  if (next === "Pending" && prior !== "Pending")
    throw Error("Select On hold and provide a reason.");
  if (prior === "Resolved" && !["Closed", "In progress"].includes(next))
    throw Error("Reopen or close this ticket.");
  if (
    prev &&
    prior === "Resolved" &&
    Object.keys(data).some((k) => k !== "status" && prev?.[k] !== data[k])
  )
    throw Error("Reopen before editing ticket details.");
  const changes = prev
    ? Object.keys(data)
        .filter((k) => prev[k] !== data[k])
        .map((k) =>
          k === "description"
            ? "Updated description"
            : k +
              ": " +
              (prev[k] || "Unassigned") +
              " → " +
              (data[k] || "Unassigned"),
        )
        .join(", ")
    : "Ticket created";
  const created = prev?.created || now;
  const t: Row = {
    ...prev,
    ...data,
    author: prev?.author || email,
    created,
    due:
      prev?.priority === data.priority
        ? prev?.due
        : created + config.hours[priorities.indexOf(data.priority)] * hour,
    resolved: prev?.resolved || 0,
  };
  let extra = "";
  if (next === "Closed") {
    if (prior !== "Resolved") throw Error("Resolve before closing.");
    if (incoming.confirmation !== "Confirmed")
      throw Error("Confirm that the caller accepted the resolution.");
    Object.assign(t, {
      closed: now,
      closedBy: name,
      confirmation: "Confirmed",
    });
    extra = "Caller acceptance recorded";
  } else if (next === "Resolved") {
    if (!codes.includes(incoming.resolutionCode))
      throw Error("Select a resolution code.");
    if (!note) throw Error("Enter resolution notes.");
    const days = config.closeDays ?? 7;
    Object.assign(t, {
      resolved: now,
      resolvedBy: name,
      resolutionCode: incoming.resolutionCode,
      resolutionNotes: note,
      confirmation: "Awaiting confirmation",
      closeAt: days ? now + days * 24 * hour : 0,
    });
    extra = "Resolution code: " + t.resolutionCode;
  } else if (prior === "Resolved") {
    if (!note) throw Error("Explain why this ticket is being reopened.");
    Object.assign(t, {
      resolved: 0,
      resolvedBy: "",
      resolutionNotes: "",
      resolutionCode: "",
      closeAt: 0,
      confirmation: "",
      reopens: (prev?.reopens || 0) + 1,
    });
    extra = "Reopened · previous resolution retained in activity";
  } else if (next === "Cancelled") {
    if (!note) throw Error("Enter a cancellation reason.");
    Object.assign(t, { cancelled: now, cancelledBy: name });
  } else if (next === "On hold") {
    if (!reasons.includes(incoming.holdReason))
      throw Error("Select a hold reason.");
    if (prev?.holdReason !== incoming.holdReason || prior !== next) {
      if (!note) throw Error("Add a note explaining the hold.");
      extra = "On hold: " + incoming.holdReason;
    }
    t.holdReason = incoming.holdReason;
  }
  if (!onHold(next)) t.holdReason = "";
  if (!changes && !note && !extra) throw Error("Nothing changed");
  t.statusSince = prior === next && prev ? statusStart(prev) : now;
  t.history = [
    {
      at: now,
      by: name,
      email,
      ...(prior !== next ? { from: prior || "", to: next } : {}),
      text: [changes, extra, note].filter(Boolean).join("\n"),
    },
    ...(prev?.history || []),
  ];
  return t;
}

export function statusStart(t: Row) {
  return (
    t.statusSince ||
    t.closed ||
    t.cancelled ||
    t.resolved ||
    t.history?.find(
      (e: Row) =>
        e.to === t.status ||
        (e.text?.split("\n")[0].includes("status: ") &&
          e.text.split("\n")[0].includes(" → " + t.status)),
    )?.at ||
    t.created
  );
}
