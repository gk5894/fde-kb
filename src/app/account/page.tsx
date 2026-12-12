"use client";
import { useState } from "react";
import { supabase, useUserData } from "@/lib/userdata";

export default function AccountPage() {
  const { user, ready, accountsEnabled, signOut, list, syncError } = useUserData();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  if (!ready) return null;

  if (!accountsEnabled) {
    return (
      <div className="narrow">
        <h1>Account</h1>
        <div className="notice">
          Accounts aren&apos;t switched on yet, so your saved posts, notes and scores are kept in this browser. To
          sync across devices, add your Supabase keys (see the README, “Turn on accounts”).
        </div>
      </div>
    );
  }

  if (user) {
    const counts = {
      saved: list<{ saved?: boolean }>("post").filter((p) => p.data.saved).length,
      read: list<{ read?: boolean }>("post").filter((p) => p.data.read).length,
      quizzes: list("quiz").length,
    };
    return (
      <div className="narrow">
        <h1>Account</h1>
        <p className="muted">Signed in as {user.email}</p>
        {syncError && <div className="notice">Couldn&apos;t sync: {syncError}</div>}
        <div className="stat-grid">
          <div className="card stat">
            <div className="num">{counts.saved}</div>
            <div className="label">Saved posts</div>
          </div>
          <div className="card stat">
            <div className="num">{counts.read}</div>
            <div className="label">Posts read</div>
          </div>
          <div className="card stat">
            <div className="num">{counts.quizzes}</div>
            <div className="label">Quizzes taken</div>
          </div>
        </div>
        <button className="btn" onClick={() => signOut()}>
          Sign out
        </button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage(null);
    const { data, error } =
      mode === "signin"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) setMessage({ kind: "error", text: error.message });
    else if (mode === "signup" && !data.session)
      setMessage({ kind: "info", text: "Check your email for a link to confirm your account, then sign in." });
  }

  return (
    <div className="narrow" style={{ maxWidth: 420 }}>
      <h1>{mode === "signin" ? "Sign in" : "Create an account"}</h1>
      <p className="muted">Your saved posts, notes, project progress and practice scores sync across devices.</p>
      <form onSubmit={submit} className="stack">
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "signup" && <p className="small muted" style={{ marginTop: 6 }}>At least 8 characters.</p>}
        </div>
        {message && (
          <div className="notice" role="status" style={message.kind === "error" ? { background: "var(--danger-soft)" } : undefined}>
            {message.text}
          </div>
        )}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
      <p className="small" style={{ marginTop: "1.5rem" }}>
        {mode === "signin" ? "New here? " : "Already have an account? "}
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setMessage(null);
          }}
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
    </div>
  );
}
