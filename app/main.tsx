import { ThemeSwitch } from "./Appearance";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  createClient,
  type SupabaseClient,
  type Session,
} from "@supabase/supabase-js";
import ServiceArt from "./ServiceArt";
import { Layers, ArrowRight, LoaderCircle } from "lucide-react";
import Desk from "./Desk";

const root = createRoot(document.getElementById("root")!);
const redirectTo = location.origin + "/";
const params = new URLSearchParams(location.hash.slice(1));
const recovering = params.get("type") === "recovery";
const invalidLink =
  params.has("error") || new URLSearchParams(location.search).has("error");
const titles = {
  login: "Sign in",
  signup: "Create account",
  forgot: "Reset password",
  reset: "Choose a new password",
};
function App({ client }: { client: SupabaseClient }) {
  const [mode, setMode] = useState<keyof typeof titles>(
    recovering ? "reset" : "login",
  );
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState(
    invalidLink
      ? "This link is invalid or has expired. Request another link."
      : "",
  );
  function switchTo(next: keyof typeof titles) {
    setMode(next);
    setPassword("");
    setConfirm("");
    setMsg("");
  }
  useEffect(() => {
    const { data } = client.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") switchTo("reset");
      if (event === "SIGNED_OUT") switchTo("login");
      setSession(s);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);
  async function logout() {
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) {
      alert(error.message);
      return;
    }
    setSession(null);
    switchTo("login");
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if ((mode === "signup" || mode === "reset") && password !== confirm)
        throw Error("Passwords do not match.");
      if (mode === "login") {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else if (mode === "signup") {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (!data.session) {
          switchTo("login");
          setMsg(
            "Check your inbox and follow the confirmation link before signing in.",
          );
        }
      } else if (mode === "forgot") {
        const { error } = await client.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo },
        );
        if (error) throw error;
        switchTo("login");
        setMsg(
          "If this account exists, check your inbox for the recovery link.",
        );
      } else {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        await logout();
        setMsg("Password updated. Sign in with your new password.");
      }
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
      setPassword("");
      setConfirm("");
    }
  }
  if (!ready)
    return (
      <div className="auth" role="status">
        <LoaderCircle className="spin" />
        Checking session…
      </div>
    );
  if (session && mode !== "reset")
    return (
      <Desk
        key={session.user.id}
        accountEmail={session.user.email || ""}
        client={client}
        logoutUser={logout}
        changePassword={() => switchTo("reset")}
      />
    );
  const expired = mode === "reset" && !session;
  return (
    <div className="auth">
      <article>
        <div className="authVisual">
          <div className="brand">
            <b>
              <Layers />
            </b>
            Flowdesk
          </div>
          <ServiceArt />
          <div className="authCaption">
            <strong>Service operations</strong>
            <span>
              Track requests, monitor SLAs and resolve tickets in one shared
              workspace.
            </span>
          </div>
        </div>
        <div className="authBody" key={mode}>
          <div className="heading">
            <h1>{titles[mode]}</h1>
            <ThemeSwitch />
          </div>
          <p>
            {expired
              ? "Your recovery link has expired."
              : mode === "forgot"
                ? "We’ll email you a link to choose a new password."
                : mode === "reset"
                  ? session?.user.email
                  : mode === "signup"
                    ? "Join your team’s service desk."
                    : "Use your email to access your workspace."}
          </p>
          {!expired && (
            <form onSubmit={submit}>
              {mode !== "reset" && (
                <label>
                  Email address
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
              )}
              {mode !== "forgot" && (
                <label>
                  {mode === "reset" ? "New password" : "Password"}
                  <input
                    type="password"
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    minLength={mode === "login" ? 1 : 8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
              )}
              {["reset", "signup"].includes(mode) && (
                <label>
                  Confirm password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    value={confirm}
                    required
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
              )}
              {mode === "signup" && (
                <p>
                  Use at least 8 characters. Your email identifies you to others
                  in the shared queue.
                </p>
              )}
              <button className="primary" aria-busy={busy} disabled={busy}>
                {busy
                  ? "Please wait…"
                  : mode === "forgot"
                    ? "Send recovery link"
                    : mode === "reset"
                      ? "Save password"
                      : titles[mode]}
                {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
              </button>
            </form>
          )}
          {msg && <p role="status">{msg}</p>}
          <div className="authLinks">
            {mode === "login" ? (
              <>
                <button onClick={() => switchTo("signup")}>
                  Create account
                </button>
                <button onClick={() => switchTo("forgot")}>
                  Forgot password?
                </button>
              </>
            ) : (
              <button onClick={() => (session ? logout() : switchTo("login"))}>
                Back to sign in
              </button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
fetch("/config")
  .then((r) => r.json())
  .then(({ url, key }) =>
    root.render(
      <App
        client={createClient(url, key, { auth: { flowType: "implicit" } })}
      />,
    ),
  )
  .catch(() => root.render(<p>Could not load Supabase configuration.</p>));
