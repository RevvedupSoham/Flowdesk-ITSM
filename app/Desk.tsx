"use client";
import { ThemeSwitch, QueueSkeleton, Counter } from "./Appearance";
import { useState, useEffect, useRef } from "react";
import {
  LoaderCircle,
  KeyRound,
  LogOut,
  Star,
  History,
  ChevronDown,
  Layers,
  Ticket,
  ChartNoAxesCombined,
  AlertTriangle,
  Inbox,
  GitPullRequest,
  Settings,
  Search,
  Bell,
  Plus,
  Download,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  ChevronsUpDown,
  Clock3,
  CircleCheck,
  Menu,
  X,
  RefreshCw,
  UserRound,
  BookOpen,
  Timer,
  LayoutGrid,
  ShieldAlert,
  PanelLeft,
  ArrowUpRight,
} from "lucide-react";
import {
  statusStart,
  codes,
  reasons,
  terminal,
  onHold,
  types,
  statuses,
  priorities,
  categories,
  code,
  hour,
  defaults,
} from "./shared";
type T = Record<string, any>;
const columns = [
  ["id", "Ticket ID"],
  ["title", "Subject"],
  ["priority", "Priority"],
  ["status", "Status"],
  ["agent", "Assignee"],
  ["due", "SLA remaining"],
] as const;
const nav = [
  "All tickets",
  "My tickets",
  "Incidents",
  "Service requests",
  "Problems",
  "Changes",
  "SLA monitor",
  "Reports",
  "Knowledge base",
  "Settings",
];
const icons = [
  Ticket,
  UserRound,
  AlertTriangle,
  Inbox,
  ShieldAlert,
  GitPullRequest,
  Timer,
  ChartNoAxesCombined,
  BookOpen,
  Settings,
];
const articles = [
  [
    "VPN connection troubleshooting",
    "Network",
    "Confirm internet access, verify the VPN profile and reconnect. Record the error code and timestamp. Escalate persistent failures to network support.",
  ],
  [
    "Reset a locked account",
    "Access",
    "Verify identity using your organization’s approved process. Use the self-service reset portal. Never collect passwords or one-time codes in tickets.",
  ],
  [
    "Request software access",
    "Software",
    "Include the application, required role, business reason and manager approval reference. Assign to the application owner for review.",
  ],
  [
    "Report a hardware issue",
    "Hardware",
    "Record the asset tag, symptoms and any recent changes. Include a safe contact method and device location.",
  ],
];
function avatar(n: string, i = 0) {
  return (
    <span className={"avatar v" + (i % 5)}>
      {n
        .split("@")[0]
        .split(/[._ -]/)
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
const date = (n: number) =>
  new Date(n).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
function sla(t: T, now: number) {
  if (t.cancelled) return "Stopped";
  let m = Math.ceil((t.due - (t.resolved || now)) / 60000);
  return m <= 0
    ? "Breached"
    : t.resolved
      ? "Met"
      : Math.floor(m / 60) + "h " + (m % 60) + "m";
}
const exactTime = (n: number) =>
  new Date(n).toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
function elapsed(ms: number) {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  return minutes < 1
    ? "under 1m"
    : minutes < 60
      ? minutes + "m"
      : Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
}
const empty = { status: "", priority: "", type: "", agent: "", metric: "" };
function AccountMenu({
  email,
  profile,
  password,
  logout,
}: {
  email: string;
  profile: () => void;
  password: () => void;
  logout: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    function outside(e: Event) {
      if (!wrapper.current?.contains(e.target as Node)) setExpanded(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [expanded]);
  function close() {
    setExpanded(false);
    trigger.current?.focus({ preventScroll: true });
  }
  return (
    <div
      ref={wrapper}
      className="account"
      onKeyDown={(e) => {
        if (expanded && e.key === "Escape") {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        className="accountTrigger"
        ref={trigger}
        aria-label="Account menu"
        aria-expanded={expanded}
        aria-controls={expanded ? "account-actions" : undefined}
        title="Account menu"
        onClick={() => setExpanded(!expanded)}
      >
        {avatar(email)}
        <ChevronDown size={15} />
      </button>
      {expanded && (
        <div
          id="account-actions"
          className="accountActions"
          role="group"
          aria-label="Account actions"
        >
          <div className="signedIn">
            {avatar(email)}
            <div>
              <small>Signed in as</small>
              <strong>
                {email.slice(0, email.lastIndexOf("@") + 1)}
                <wbr />
                {email.slice(email.lastIndexOf("@") + 1)}
              </strong>
            </div>
          </div>
          <button
            onClick={() => {
              close();
              profile();
            }}
          >
            <UserRound />
            My profile
          </button>
          <button
            onClick={() => {
              close();
              password();
            }}
          >
            <KeyRound />
            Change password
          </button>
          <div className="appearanceRow">
            Dark mode
            <ThemeSwitch />
          </div>
          <div className="signOutRow">
            <button
              onClick={() => {
                close();
                logout();
              }}
            >
              <LogOut />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default function Desk({
  accountEmail,
  client,
  logoutUser,
  changePassword,
}: {
  accountEmail: string;
  client: import("@supabase/supabase-js").SupabaseClient;
  logoutUser: () => void;
  changePassword: () => void;
}) {
  useEffect(() => {
    function restore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  const logout = (
    <button className="logout" type="button" onClick={logoutUser}>
      <LogOut size={17} />
      Log out
    </button>
  );
  const seq = useRef(0);
  async function authorized(path: string, options: RequestInit = {}) {
    const {
      data: { session },
    } = await client.auth.getSession();
    if (!session) throw Error("Sign in to continue.");
    return fetch(path, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: "Bearer " + session.access_token,
      },
    });
  }
  const [data, D] = useState<T>({ tickets: [], config: defaults, name: "" }),
    [view, V] = useState(0),
    [tab, B] = useState(0),
    [q, Q] = useState(""),
    [f, F] = useState(empty),
    [panel, P] = useState(""),
    [t, Tk] = useState<T>({}),
    [err, E] = useState(""),
    [busy, W] = useState(false),
    [page, G] = useState(0),
    [sort, S] = useState(""),
    [reverse, R] = useState(false),
    [now, N] = useState(0),
    [menu, M] = useState(false),
    [cfg, C] = useState<T>({}),
    [toast, H] = useState("");
  useEffect(() => {
    if (!menu) return;
    const query = matchMedia("(max-width:1000px)");
    const close = () => {
      if (!query.matches) M(false);
    };
    query.addEventListener("change", close);
    document.querySelector<HTMLButtonElement>("aside .chosen")?.focus();
    return () => query.removeEventListener("change", close);
  }, [menu]);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!panel && !menu) {
      opener.current?.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [panel, menu]);
  function rememberFocus(event: React.FocusEvent<HTMLElement>) {
    if (!panel && !menu) opener.current = event.target;
  }
  const [refreshing, setRefreshing] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  async function refresh() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }
  async function load(silent = false) {
    const id = ++seq.current;
    try {
      const r = await authorized("/api", { cache: "no-store" });
      const result = await r.json();
      if (id !== seq.current) return;
      if (!r.ok) throw Error(result.error);
      D(result);
      N(Date.now());
      if (!silent) E("");
    } catch (e: any) {
      if (id === seq.current) E(e.message || "Unable to load tickets.");
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function subscribe() {
      try {
        const response = await authorized("/events", {
          signal: controller.signal,
        });
        if (!response.ok || !response.body) return;
        const reader = response.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        let pending = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          pending += value;
          if (pending.includes("data: refresh")) {
            clearTimeout(timer);
            timer = setTimeout(() => load(true), 250);
            pending = "";
          }
        }
      } catch {
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(subscribe, 3000);
      }
    }
    subscribe();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    load();
    let a = setInterval(() => N(Date.now()), 15000);
    return () => clearInterval(a);
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        P("");
        M(false);
        E("");
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById("search")?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const {
    tickets: all,
    config,
    name,
    email,
  } = data as {
    tickets: T[];
    config: typeof defaults;
    name: string;
    email: string;
  };
  useEffect(() => {
    if (
      !panel &&
      all.some(
        (a) => a.status === "Resolved" && a.closeAt && a.closeAt <= Date.now(),
      )
    )
      load();
  }, [Math.floor(now / 15000), panel]);
  useEffect(() => {
    if (panel || view === 9) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load(true);
    }, 60000);
    return () => clearInterval(timer);
  }, [panel, view]);
  const [recordTab, setRecordTab] = useState("Overview"),
    [contextTab, setContextTab] = useState("Activity");
  const [favorites, setFavorites] = useState<number[]>([]),
    [recent, setRecent] = useState<number[]>([]);
  useEffect(() => {
    if (email) {
      for (const [key, set] of [
        ["favorites", setFavorites],
        ["recent", setRecent],
      ] as const) {
        try {
          set(JSON.parse(localStorage.getItem(key + email) || "[]"));
        } catch {
          set([]);
        }
      }
    }
  }, [email]);
  function remember(key: string, ids: number[]) {
    if (key === "favorites") setFavorites(ids);
    else setRecent(ids);
    try {
      localStorage.setItem(key + email, JSON.stringify(ids));
    } catch {}
  }
  function star(id: number) {
    remember(
      "favorites",
      favorites.includes(id)
        ? favorites.filter((n) => n !== id)
        : [id, ...favorites],
    );
  }
  function go(i: number) {
    V(i);
    Q("");
    B(0);
    F(empty);
    G(0);
    P("");
    M(false);
    E("");
    S("");
    C({ ...config });
  }
  function open(a: T) {
    if (a.id)
      remember(
        "recent",
        [a.id, ...recent.filter((id) => id !== a.id)].slice(0, 20),
      );
    setRecordTab("Overview");
    setContextTab("Activity");
    Tk({ ...a, note: "", original: a.status });
    P("ticket");
    E("");
  }
  const original = t.original,
    locked = terminal(original),
    action = t.status !== original;
  const actionTitle =
    t.status === "Resolved"
      ? "Resolve " + t.type.toLowerCase()
      : t.status === "Closed"
        ? "Confirm closure"
        : t.status === "Cancelled"
          ? "Confirm cancellation"
          : t.status === "On hold"
            ? "Place on hold"
            : original === "Resolved"
              ? "Reopen ticket"
              : "Start work";
  const needsNote =
    ["Resolved", "Cancelled", "On hold"].includes(t.status) ||
    (original === "Resolved" && t.status === "In progress");
  function stage(status: string) {
    E("");
    Tk({
      ...t,
      status,
      confirmation:
        t.confirmation === "Confirmed"
          ? "Awaiting confirmation"
          : t.confirmation,
    });
    document.querySelector(".drawer")?.scrollTo(0, 0);
  }
  function create(category = "Software") {
    open({
      type: types[view - 2] || types[0],
      title: "",
      description: "",
      category,
      priority: "Medium",
      agent: "",
      status: "New",
      requester: email,
    });
  }
  async function save(body: T) {
    W(true);
    E("");
    try {
      let r = await authorized("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      let a: any = await r.json();
      if (!r.ok) throw Error(a.error || "Save failed");
      await load();
      P("");
      if (!body.action && !body.id) go(0);
      H(
        body.action
          ? "Settings updated"
          : !body.id
            ? "Created " + code({ ...body, id: a.id })
            : body.status === "Resolved"
              ? "Ticket resolved"
              : body.status === "Closed"
                ? "Ticket closed"
                : body.status === "On hold"
                  ? "Ticket placed on hold"
                  : "Ticket updated",
      );
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => H(""), 3500);
    } catch (e: any) {
      E(e.message || "Save failed");
    } finally {
      W(false);
    }
  }
  const late = (a: T) => !a.cancelled && !a.resolved && a.due <= now,
    soon = (a: T) =>
      !a.cancelled && !a.resolved && a.due > now && a.due - now <= 2 * hour;
  const metrics = ["Open tickets", "In progress", "SLA breached", "Resolved"],
    tests = [
      (a: T) => !a.resolved && !a.cancelled,
      (a: T) => a.status === "In progress",
      late,
      (a: T) => a.status === "Resolved",
    ];
  const base = all.filter((a) =>
    view === 1
      ? a.author === email || a.agent === name
      : view >= 2 && view <= 5
        ? a.type === types[view - 2]
        : view === 6
          ? late(a) || soon(a)
          : true,
  );
  const tabs =
    view === 1 ? ["All"] : ["All", "Assigned to me", "Unassigned", "Resolved"];
  const filtered = base.filter(
    (a) =>
      (
        code(a) +
        " " +
        a.title +
        " " +
        (a.resolutionNotes || "") +
        " " +
        (a.resolutionCode || "") +
        " " +
        a.agent +
        " " +
        a.requester +
        " " +
        a.category +
        " " +
        a.description
      )
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      Object.entries(f).every(
        ([k, v]) =>
          !v || (k === "metric" ? tests[metrics.indexOf(v)](a) : a[k] === v),
      ),
  );
  const byTab = (a: T, i: number) =>
    i === 0 ||
    (i === 1
      ? a.agent === name
      : i === 2
        ? !a.agent && !terminal(a.status) && a.status !== "Resolved"
        : a.status === "Resolved");
  const rows = filtered.filter((a) => byTab(a, tab));
  const value = (a: T) =>
    sort === "priority" ? priorities.indexOf(a.priority) : a[sort];
  if (sort)
    rows.sort(
      (a, b) =>
        (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0) *
        (reverse ? -1 : 1),
    );
  const start =
    Math.min(page, Math.max(0, Math.ceil(rows.length / 10) - 1)) * 10;
  function download() {
    let csv = [
      [
        "Ticket",
        "Subject",
        "Type",
        "Priority",
        "Status",
        "Assigned to",
        "Requester",
        "Created",
        "SLA deadline",
        "Resolution code",
        "Resolved by",
        "Resolved on",
        "Resolution notes",
        "Confirmation",
        "Reopens",
        "Status since",
      ],
      ...rows.map((a) => [
        code(a),
        a.title,
        a.type,
        a.priority,
        a.status,
        a.agent,
        a.requester,
        new Date(a.created).toISOString(),
        new Date(a.due).toISOString(),
        a.resolutionCode || "",
        a.resolvedBy || "",
        a.resolved ? new Date(a.resolved).toISOString() : "",
        a.resolutionNotes || "",
        a.confirmation || "",
        String(a.reopens || 0),
        new Date(statusStart(a)).toISOString(),
      ]),
    ]
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              (/^[\s=+@-]/.test(v) ? "'" : "") +
              v.replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    let link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "tickets.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 500);
  }
  function field(k: string, label: string, options?: string[], filter = false) {
    let v = filter ? (f as T)[k] : t[k];
    function change(x: string) {
      if (filter) {
        F({ ...f, [k]: x });
        G(0);
      } else Tk({ ...t, [k]: x });
    }
    return (
      <label>
        {label}
        {options ? (
          <select
            disabled={!filter && !!t.id && k === "type"}
            value={v}
            onChange={(e) => change(e.target.value)}
          >
            {filter && <option value="">Any</option>}
            {options.map((o) => (
              <option key={o} value={o}>
                {o || "Unassigned"}
              </option>
            ))}
          </select>
        ) : (
          <input
            required
            maxLength={k === "title" ? 160 : 320}
            value={v}
            onChange={(e) => change(e.target.value)}
          />
        )}
      </label>
    );
  }
  const agents = Array.from(
    new Set([
      name,
      ...config.agents,
      ...all.map((a) => a.agent).filter(Boolean),
    ]),
  );
  const loading = !email && !err;
  const count = Object.values(f).filter(Boolean).length;
  function card(a: T) {
    return (
      <button key={a.id} className="alert" onClick={() => open(a)}>
        <small>
          {code(a)} · {a.status} · {sla(a, now)}
        </small>
        {a.title}
      </button>
    );
  }
  return (
    <div className={menu ? "expanded" : ""}>
      {menu && <div className="shade mobile" onClick={() => M(false)} />}
      <aside onFocusCapture={rememberFocus} inert={!!panel}>
        <div className="brand">
          <b>
            <Layers size={23} />
          </b>
          Flowdesk
        </div>
        <nav aria-label="Workspace">
          <div className="navItems">
            {nav.slice(0, -1).map((s, i) => {
              let Icon = icons[i];
              return (
                <div key={s}>
                  {[0, 2, 6].includes(i) && (
                    <h5>
                      {i === 0
                        ? "Workspace"
                        : i === 2
                          ? "Service desk"
                          : "Resources"}
                    </h5>
                  )}
                  <button
                    aria-current={view === i ? "page" : undefined}
                    className={view === i ? "chosen" : ""}
                    onClick={() => go(i)}
                  >
                    <Icon />
                    {s}
                    {i === 0 && email && <small>{all.length}</small>}
                  </button>
                </div>
              );
            })}
          </div>
          <div className="settingsDock">
            <button
              aria-current={view === 9 ? "page" : undefined}
              className={view === 9 ? "chosen" : ""}
              onClick={() => go(9)}
            >
              <Settings />
              {nav[9]}
            </button>
          </div>
        </nav>
      </aside>
      <main onFocusCapture={rememberFocus} inert={!!panel || menu}>
        <header>
          <button
            className="mobile"
            aria-label="Open navigation"
            onClick={() => M(true)}
          >
            <Menu />
          </button>
          <div className="crumb">
            Service Operations <ChevronRight size={15} />
            <strong>{nav[view]}</strong>
          </div>
          <div className="shortcuts">
            <button onClick={() => P("Favorites")}>
              <Star />
              Favorites
            </button>
            <button onClick={() => P("History")}>
              <History />
              History
            </button>
          </div>
          <div className="search">
            <Search />
            <input
              id="search"
              aria-label="Search tickets"
              placeholder="Search tickets..."
              value={q}
              onChange={(e) => {
                if (view >= 7) go(0);
                Q(e.target.value);
                G(0);
              }}
            />
            <kbd>Ctrl K</kbd>
          </div>
          <ThemeSwitch />
          <button
            title="Refresh tickets"
            aria-busy={refreshing}
            disabled={refreshing}
            onClick={refresh}
          >
            <RefreshCw className={refreshing ? "spin" : ""} />
          </button>
          <button
            title="SLA alerts"
            className="bell"
            onClick={() => P("alerts")}
          >
            <Bell />
            {all.some((a) => late(a) || soon(a)) && <i />}
          </button>
          <AccountMenu
            email={email || accountEmail}
            profile={() => P("profile")}
            password={changePassword}
            logout={logoutUser}
          />
        </header>
        <section key={view}>
          <div className="heading">
            <h1>{nav[view]}</h1>
            <button
              className="primary"
              disabled={!email}
              onClick={() => create()}
            >
              <Plus />
              New ticket
            </button>
          </div>
          {!panel && err && <p className="error">{err}</p>}
          {loading && view <= 7 && <QueueSkeleton />}
          {!loading && view <= 7 && (
            <div className="metrics">
              {metrics.map((m, i) => {
                const total = base.filter(tests[i]).length;
                let Icon = [Ticket, Clock3, AlertTriangle, CircleCheck][i];
                return (
                  <button
                    key={m}
                    aria-pressed={f.metric === m}
                    aria-label={email ? m + ": " + total : m}
                    title={total + " of " + base.length + " tickets · " + m}
                    className={
                      "metric c" + i + (f.metric === m ? " selected" : "")
                    }
                    onClick={() => {
                      if (view === 7) go(0);
                      F({ ...empty, metric: f.metric === m ? "" : m });
                      G(0);
                      B(0);
                    }}
                  >
                    <span className="tile">
                      <Icon size={22} />
                    </span>
                    <div>
                      {m}
                      {email ? <Counter total={total} /> : <b>–</b>}
                      <span className="gauge" aria-hidden="true">
                        <span
                          style={{
                            transform:
                              "scaleX(" +
                              (base.length ? total / base.length : 0) +
                              ")",
                          }}
                        />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {!loading && view < 7 && (
            <article>
              <div className="toolbar">
                <div className="tabs">
                  {tabs.map((s, i) => (
                    <button
                      key={i}
                      aria-pressed={tab === i}
                      className={tab === i ? "active" : ""}
                      onClick={() => {
                        B(i);
                        G(0);
                      }}
                    >
                      {i === 1 ? (
                        <>
                          <span className="longTab">Assigned to me</span>
                          <span className="shortTab">Mine</span>
                        </>
                      ) : (
                        s
                      )}
                      <small>
                        {filtered.filter((a) => byTab(a, i)).length}
                      </small>
                    </button>
                  ))}
                </div>
                <div className="tools">
                  <select
                    className="compactSort"
                    aria-label="Sort tickets"
                    value={sort ? sort + (reverse ? "-desc" : "-asc") : ""}
                    onChange={(e) => {
                      const [key, direction] = e.target.value.split("-");
                      S(key);
                      R(direction === "desc");
                      G(0);
                    }}
                  >
                    <option value="">Sort by</option>
                    {columns.flatMap(([key, label]) =>
                      ["asc", "desc"].map((direction) => (
                        <option
                          key={key + direction}
                          value={key + "-" + direction}
                        >
                          {label} {direction === "asc" ? "↑" : "↓"}
                        </option>
                      )),
                    )}
                  </select>
                  <button onClick={() => P("filters")}>
                    <SlidersHorizontal />
                    Filters{count ? " (" + count + ")" : ""}
                  </button>
                  <button onClick={download}>
                    <Download />
                    Export
                  </button>
                </div>
              </div>
              {(count > 0 || q || view === 6) && (
                <div className="chips">
                  {view === 6 && "Overdue or due within two hours "}
                  {[q, ...Object.values(f)].filter(Boolean).join(" · ")}
                  {(q || count > 0) && (
                    <button
                      onClick={() => {
                        Q("");
                        F(empty);
                        G(0);
                      }}
                    >
                      Clear <X />
                    </button>
                  )}
                </div>
              )}
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {columns.map(([k, s]) => {
                        return (
                          <th
                            key={s}
                            aria-sort={
                              sort === k
                                ? reverse
                                  ? "descending"
                                  : "ascending"
                                : undefined
                            }
                          >
                            <button
                              onClick={() => {
                                S(k);
                                R(sort === k ? !reverse : false);
                                G(0);
                              }}
                            >
                              {s}
                              {sort === k ? (
                                reverse ? (
                                  " ↓"
                                ) : (
                                  " ↑"
                                )
                              ) : (
                                <ChevronsUpDown size={13} />
                              )}
                            </button>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody key={tab + "-" + start}>
                    {rows.slice(start, start + 10).map((a) => {
                      let p = priorities.indexOf(a.priority);
                      return (
                        <tr key={a.id} onClick={() => open(a)}>
                          <td>
                            <button className="link">{code(a)}</button>
                          </td>
                          <td>
                            <strong>{a.title}</strong>
                            <small>
                              {a.type} <span>·</span> {a.category}
                            </small>
                          </td>
                          <td>
                            <div className="flex">
                              <span className={"bars p" + p}>
                                {[0, 1, 2, 3].map((j) => (
                                  <i
                                    key={j}
                                    style={{
                                      height: 5 + 3 * j,
                                      background:
                                        j < 4 - p
                                          ? "currentColor"
                                          : "var(--line)",
                                    }}
                                  />
                                ))}
                              </span>
                              {a.priority}
                            </div>
                          </td>
                          <td>
                            {!terminal(a.status) ? (
                              <button
                                className={
                                  "pill changeStatus s" +
                                  statuses.indexOf(a.status)
                                }
                                aria-label={
                                  "Update status of " +
                                  code(a) +
                                  " · " +
                                  a.status
                                }
                                title="Update status"
                              >
                                {a.status}
                                <ChevronDown size={13} />
                              </button>
                            ) : (
                              <span
                                className={
                                  "pill s" + statuses.indexOf(a.status)
                                }
                              >
                                {a.status}
                              </span>
                            )}
                            <small
                              className="since"
                              title={exactTime(statusStart(a))}
                            >
                              {terminal(a.status)
                                ? date(statusStart(a))
                                : "For " + elapsed(now - statusStart(a))}
                            </small>
                          </td>
                          <td>
                            <div className="flex">
                              {a.agent ? (
                                <>
                                  {avatar(a.agent, agents.indexOf(a.agent) + 1)}
                                  <span className="agentName" title={a.agent}>
                                    {a.agent}
                                  </span>
                                </>
                              ) : (
                                <small>Unassigned</small>
                              )}
                            </div>
                          </td>
                          <td>
                            <div
                              className={
                                "flex " +
                                (late(a) || (a.resolved && a.due < a.resolved)
                                  ? "red"
                                  : soon(a)
                                    ? "orange"
                                    : a.resolved
                                      ? "green"
                                      : "")
                              }
                            >
                              <Clock3 size={15} />
                              {sla(a, now)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {!rows.length && (
                <div className="emptyQueue" role="status">
                  <Inbox />
                  <strong>
                    {!email
                      ? "Queue unavailable"
                      : q || count || tab
                        ? "No matching tickets"
                        : "No tickets in this view"}
                  </strong>
                  {email && (q || count || tab) ? (
                    <button
                      className="link"
                      onClick={() => {
                        Q("");
                        F(empty);
                        B(0);
                        G(0);
                      }}
                    >
                      Reset view
                    </button>
                  ) : null}
                </div>
              )}
              <div className="pages">
                {rows.length ? start + 1 : 0}–
                {Math.min(start + 10, rows.length)} of {rows.length} tickets{" "}
                <button
                  aria-label="Previous page"
                  disabled={!start}
                  onClick={() => G(start / 10 - 1)}
                >
                  <ChevronLeft />
                </button>
                {1 + start / 10}
                <button
                  aria-label="Next page"
                  disabled={start + 10 >= rows.length}
                  onClick={() => G(start / 10 + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </article>
          )}
          {!loading && view === 7 && (
            <div className="grid">
              {["priority", "type", "status", "agent"].map((k) => (
                <article className="box" key={k}>
                  <h2>Tickets by {k}</h2>
                  {Array.from(new Set(all.map((a) => a[k]))).map((v) => {
                    let n = all.filter((a) => a[k] === v).length;
                    return (
                      <p key={v}>
                        {v || "Unassigned"} · {n}
                        <progress max={all.length} value={n} />
                      </p>
                    );
                  })}
                </article>
              ))}
            </div>
          )}
          {view === 8 && (
            <div className="grid">
              {articles.map(([title, cat, body]) => (
                <article className="box" key={title}>
                  <small>{cat}</small>
                  <h2>{title}</h2>
                  <p>{body}</p>
                  <button className="link" onClick={() => create(cat)}>
                    Create related ticket <ArrowUpRight />
                  </button>
                </article>
              ))}
            </div>
          )}
          {view === 9 && (
            <article className="box">
              <h2>Resolution targets in hours</h2>
              <p>
                Applies to new tickets and priority changes. Time runs
                continuously from creation.
              </p>
              <div className="grid">
                {priorities.map((p, i) => (
                  <label key={p}>
                    {p}
                    <input
                      type="number"
                      value={cfg.hours[i]}
                      onChange={(e) =>
                        C({
                          ...cfg,
                          hours: cfg.hours.map((v: number, j: number) =>
                            i === j ? Number(e.target.value) : v,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
                <label>
                  Auto-close after (days)
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={cfg.closeDays}
                    onChange={(e) =>
                      C({ ...cfg, closeDays: Number(e.target.value) })
                    }
                  />
                  <p>
                    0 disables automatic closure. Applies to future resolutions.
                    Expired tickets close on the next server request.
                  </p>
                </label>
              </div>
              <p>
                Assignees are verified Supabase account emails. All workspace
                members can manage tickets and SLA settings.
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  save({
                    action: "config",
                    closeDays: cfg.closeDays,
                    hours: cfg.hours,
                  })
                }
              >
                Save settings
              </button>
            </article>
          )}
        </section>
      </main>
      {panel && (
        <div
          key={panel}
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) P("");
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="panel-title"
            className={"drawer " + (panel === "ticket" && t.id ? "record" : "")}
          >
            <div className="heading">
              <h2 id="panel-title">
                {panel === "ticket"
                  ? t.id
                    ? code(t)
                    : "New ticket"
                  : panel === "alerts"
                    ? "SLA alerts"
                    : panel === "profile"
                      ? "My profile"
                      : panel === "filters"
                        ? "Filter tickets"
                        : panel}
              </h2>{" "}
              {panel === "ticket" && t.id && (
                <button
                  className="star"
                  aria-pressed={favorites.includes(t.id)}
                  aria-label={
                    favorites.includes(t.id)
                      ? "Remove favorite"
                      : "Add favorite"
                  }
                  onClick={() => star(t.id)}
                >
                  <Star
                    fill={favorites.includes(t.id) ? "currentColor" : "none"}
                  />
                </button>
              )}
              <button
                aria-label="Close panel"
                autoFocus
                onClick={() => {
                  P("");
                  E("");
                }}
              >
                <X />
              </button>
            </div>
            {(panel === "Favorites" || panel === "History") && (
              <>
                <p>
                  {panel === "History"
                    ? "Recently viewed tickets on this device"
                    : "Use the star on a ticket to save it here."}
                </p>
                {(panel === "Favorites" ? favorites : recent)
                  .map((id) => all.find((a) => a.id === id))
                  .filter(Boolean)
                  .map((a) => card(a!))}
              </>
            )}
            {panel === "profile" && (
              <>
                <h2>{email || accountEmail}</h2>
                <p>Shared workspace · Full ticket and settings access</p>
                <button className="primary" onClick={changePassword}>
                  Change password
                </button>
                {logout}
              </>
            )}
            {panel === "alerts" && (
              <>
                <p>Breached or due within two hours</p>
                {all.filter((a) => late(a) || soon(a)).map(card)}
                {!all.some((a) => late(a) || soon(a)) && "No alerts"}
              </>
            )}
            {panel === "filters" && (
              <>
                {field("status", "Status", statuses, true)}
                {field("type", "Type", types, true)}
                {field("priority", "Priority", priorities, true)}
                {field("agent", "Assignee", agents, true)}
                <div className="actions">
                  <button onClick={() => F(empty)}>Reset</button>
                  <button className="primary" onClick={() => P("")}>
                    Show {rows.length} tickets
                  </button>
                </div>
              </>
            )}
            {panel === "ticket" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!busy && !locked) save(t);
                }}
              >
                <div className="recordBody">
                  {t.id && (
                    <>
                      <div className="summary">
                        <span className={"pill s" + statuses.indexOf(original)}>
                          {original}
                        </span>
                        <span>
                          {""}Opened {date(t.created)}
                        </span>
                        <span>SLA {sla(t, now)}</span>
                      </div>
                      <h2 className="subject">{t.title}</h2>
                      <div className="statusTime">
                        {original} since {exactTime(statusStart(t))}
                      </div>
                      {!!t.resolved && (
                        <div className="resolution">
                          <h3>Resolution information</h3>
                          <div className="grid">
                            <div>
                              <small>Resolved by</small>
                              {t.resolvedBy ||
                                t.history.find((e: T) => e.at === t.resolved)
                                  ?.by ||
                                "Not recorded"}
                            </div>
                            <div>
                              <small>Resolved on</small>
                              {date(t.resolved)}
                            </div>
                            <div>
                              <small>Resolution code</small>
                              {t.resolutionCode || "Not recorded"}
                            </div>
                            <div>
                              <small>Caller confirmation</small>
                              {t.confirmation ||
                                (locked
                                  ? "Not recorded"
                                  : "Awaiting confirmation")}
                            </div>
                          </div>
                          <small>Resolution notes</small>
                          <div className="notes">
                            {t.resolutionNotes ||
                              t.history.find((e: T) => e.at === t.resolved)
                                ?.text ||
                              "No notes recorded"}
                          </div>
                          {t.closed ? (
                            <p>
                              Closed by {t.closedBy} · {date(t.closed)}
                            </p>
                          ) : (
                            !!t.closeAt && (
                              <p>Automatic closure due {date(t.closeAt)}</p>
                            )
                          )}
                        </div>
                      )}
                      {!!t.reopens && (
                        <p>
                          Reopened {t.reopens} time{t.reopens === 1 ? "" : "s"}
                        </p>
                      )}
                      {!locked && !action && (
                        <div className="quick">
                          {original === "Resolved" ? (
                            <>
                              {
                                <button
                                  type="button"
                                  className="primary"
                                  onClick={() => stage("Closed")}
                                >
                                  <CircleCheck />{" "}
                                  {"Close " + t.type.toLowerCase()}
                                </button>
                              }
                              <button
                                type="button"
                                onClick={() => stage("In progress")}
                              >
                                <RefreshCw />
                                Reopen
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="primary"
                                onClick={() => stage("Resolved")}
                              >
                                <CircleCheck />
                                Resolve
                              </button>
                              {t.agent !== name && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    save({
                                      ...t,
                                      agent: name,
                                      status:
                                        original === "New"
                                          ? "In progress"
                                          : original,
                                    })
                                  }
                                >
                                  <UserRound />
                                  Assign to me
                                </button>
                              )}
                              {original !== "In progress" && (
                                <button
                                  type="button"
                                  onClick={() => stage("In progress")}
                                >
                                  {onHold(original) ? "Resume" : "Start work"}
                                </button>
                              )}
                              {original !== "On hold" && (
                                <button
                                  type="button"
                                  onClick={() => stage("On hold")}
                                >
                                  On hold
                                </button>
                              )}
                              <button
                                type="button"
                                className="red"
                                onClick={() => stage("Cancelled")}
                              >
                                Cancel ticket
                              </button>
                            </>
                          )}
                        </div>
                      )}
                      {action && (
                        <div className="process" key={t.status}>
                          <h3>{actionTitle}</h3>
                          {t.status === "Resolved" && (
                            <>
                              <div className="grid">
                                <div>
                                  <small>Resolved by</small>
                                  {name}
                                </div>
                                <div>
                                  <small>Resolved on</small>Recorded when saved
                                </div>
                              </div>
                              <label>
                                Resolution code *
                                <select
                                  required
                                  value={t.resolutionCode || ""}
                                  onChange={(e) =>
                                    Tk({ ...t, resolutionCode: e.target.value })
                                  }
                                >
                                  <option value="">Select a code</option>
                                  {codes.map((v) => (
                                    <option key={v}>{v}</option>
                                  ))}
                                </select>
                              </label>
                              <p>
                                {config.closeDays
                                  ? "Automatic closure after " +
                                    config.closeDays +
                                    " days without reopening."
                                  : "Automatic closure is off."}
                              </p>
                            </>
                          )}
                          {t.status === "On hold" && (
                            <>
                              <label>
                                Hold reason *
                                <select
                                  required
                                  value={t.holdReason || ""}
                                  onChange={(e) =>
                                    Tk({ ...t, holdReason: e.target.value })
                                  }
                                >
                                  <option value="">Select a reason</option>
                                  {reasons.map((v) => (
                                    <option key={v}>{v}</option>
                                  ))}
                                </select>
                              </label>
                              <p>The SLA clock continues while on hold.</p>
                            </>
                          )}
                          {t.status === "Closed" && (
                            <label className="accept">
                              <input
                                required
                                type="checkbox"
                                checked={t.confirmation === "Confirmed"}
                                onChange={(e) =>
                                  Tk({
                                    ...t,
                                    confirmation: e.target.checked
                                      ? "Confirmed"
                                      : "",
                                  })
                                }
                              />
                              {"The caller has accepted the resolution."}
                            </label>
                          )}
                          <label>
                            {t.status === "Resolved"
                              ? "Resolution notes *"
                              : t.status === "Closed"
                                ? "Closure comment"
                                : original === "Resolved"
                                  ? "Reason for reopening *"
                                  : t.status === "Cancelled"
                                    ? "Cancellation reason *"
                                    : t.status === "On hold"
                                      ? "Hold notes *"
                                      : "Comment"}
                            <textarea
                              required={needsNote}
                              maxLength={3000}
                              value={t.note}
                              onChange={(e) =>
                                Tk({ ...t, note: e.target.value })
                              }
                              placeholder={
                                t.status === "Resolved"
                                  ? "Describe the fix and how it was verified."
                                  : "Visible in ticket history"
                              }
                            />
                          </label>
                          {err && <p className="error">{err}</p>}
                          <div className="actions">
                            <button
                              type="button"
                              onClick={() => stage(original)}
                            >
                              Back
                            </button>
                            <button
                              disabled={busy || (needsNote && !t.note.trim())}
                              className={
                                t.status === "Cancelled" ? "danger" : "primary"
                              }
                            >
                              {busy ? "Saving…" : actionTitle}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  {!action && (
                    <>
                      {t.id && (
                        <div className="tabs recordTabs">
                          {["Overview", "Details", "Task SLAs"].map((label) => (
                            <button
                              type="button"
                              key={label}
                              className={recordTab === label ? "active" : ""}
                              onClick={() => setRecordTab(label)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                      {t.id && recordTab === "Overview" && (
                        <div className="overview">
                          <dl>
                            {[
                              ["Number", code(t)],
                              ["Requester", t.requester],
                              ["Assigned to", t.agent || "Unassigned"],
                              ["Priority", t.priority],
                              ["Category", t.category],
                              ["Type", t.type],
                            ].map(([label, value]) => (
                              <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                              </div>
                            ))}
                          </dl>
                          <h3>Description</h3>
                          <div className="notes">
                            {t.description || "No description provided."}
                          </div>
                          {!locked && original !== "Resolved" && (
                            <button
                              type="button"
                              className="link edit"
                              onClick={() => setRecordTab("Details")}
                            >
                              Edit details <ArrowUpRight />
                            </button>
                          )}
                        </div>
                      )}
                      {t.id && recordTab === "Task SLAs" && (
                        <div className="overview">
                          <h3>Resolution · {t.priority} priority</h3>
                          <dl>
                            {[
                              ["Target", (t.due - t.created) / hour + " hours"],
                              ["SLA status", sla(t, now)],
                              ["Started", exactTime(t.created)],
                              ["Due", exactTime(t.due)],
                              [
                                "Elapsed",
                                elapsed(
                                  (t.resolved || t.cancelled || now) -
                                    t.created,
                                ),
                              ],
                              [
                                "Clock",
                                t.resolved || t.cancelled
                                  ? "Stopped"
                                  : "Running",
                              ],
                            ].map(([k, v]) => (
                              <div key={k}>
                                <dt>{k}</dt>
                                <dd>{v}</dd>
                              </div>
                            ))}
                          </dl>
                          <progress
                            max={t.due - t.created}
                            value={Math.max(
                              0,
                              (t.resolved || t.cancelled || now) - t.created,
                            )}
                          />
                          <p>Time runs continuously, including time on hold.</p>
                        </div>
                      )}
                      <div hidden={!!t.id && recordTab !== "Details"}>
                        {!locked && original !== "Resolved" && t.id && (
                          <label>
                            Status
                            <select
                              value={t.status}
                              onChange={(e) => stage(e.target.value)}
                            >
                              {statuses
                                .filter(
                                  (v) =>
                                    v === original ||
                                    !["New", "Pending", "Closed"].includes(v),
                                )
                                .map((v) => (
                                  <option key={v}>{v}</option>
                                ))}
                            </select>
                          </label>
                        )}
                        {original === "On hold" && (
                          <p>Hold reason · {t.holdReason}</p>
                        )}
                        <fieldset disabled={locked || original === "Resolved"}>
                          {field("title", "Subject")}
                          <label>
                            Description
                            <textarea
                              maxLength={5000}
                              value={t.description}
                              onChange={(e) =>
                                Tk({ ...t, description: e.target.value })
                              }
                            />
                          </label>
                          <div className="grid">
                            {field("type", "Type", types)}
                            {field("category", "Category", categories)}
                            {field("priority", "Priority", priorities)}
                            {field("agent", "Assignee", ["", ...agents])}
                            {field("requester", "Requester")}
                          </div>
                        </fieldset>
                      </div>
                      {!t.id && (
                        <button
                          className="link"
                          type="button"
                          onClick={() => Tk({ ...t, agent: name })}
                        >
                          Assign to me
                        </button>
                      )}
                      {!locked && original !== "Resolved" && (
                        <>
                          {
                            <label>
                              Add a comment
                              <textarea
                                maxLength={3000}
                                placeholder="Visible in ticket history"
                                value={t.note}
                                onChange={(e) =>
                                  Tk({ ...t, note: e.target.value })
                                }
                              />
                            </label>
                          }
                          <div className="actions">
                            <button type="button" onClick={() => P("")}>
                              Cancel
                            </button>
                            <button
                              className="primary"
                              disabled={busy}
                              aria-busy={busy}
                            >
                              {busy && <LoaderCircle className="spin" />}
                              {busy
                                ? "Saving…"
                                : t.id
                                  ? "Save changes"
                                  : "Create ticket"}
                            </button>
                          </div>
                        </>
                      )}
                      {err && <p className="error">{err}</p>}
                    </>
                  )}
                </div>
                {t.id && (
                  <div className="context">
                    <div className="tabs">
                      {["Activity", "Knowledge"].map((label) => (
                        <button
                          type="button"
                          key={label}
                          className={contextTab === label ? "active" : ""}
                          onClick={() => setContextTab(label)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {contextTab === "Activity"
                      ? t.history.map((a: T, i: number) => (
                          <div className="entry" key={i}>
                            {avatar(a.by, i)}
                            <div>
                              <strong title={a.email}>{a.by}</strong>
                              <small>{exactTime(a.at)}</small>
                              <div className="notes">{a.text}</div>
                            </div>
                          </div>
                        ))
                      : [...articles]
                          .sort(
                            (a, b) =>
                              Number(b[1] === t.category) -
                              Number(a[1] === t.category),
                          )
                          .map(([title, cat, body]) => (
                            <details key={title}>
                              <summary>{title}</summary>
                              <p>{body}</p>
                              {!locked &&
                                !action &&
                                original !== "Resolved" && (
                                  <button
                                    type="button"
                                    className="link"
                                    onClick={() =>
                                      Tk({
                                        ...t,
                                        note: [t.note, body]
                                          .filter(Boolean)
                                          .join("\n"),
                                      })
                                    }
                                  >
                                    Insert in comment
                                  </button>
                                )}
                            </details>
                          ))}
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <CircleCheck />
          {toast}
        </div>
      )}
    </div>
  );
}
