"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";

export function LoginForm({ next, error }: { next: string; error?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(error ? "error" : "idle");
  const [msg, setMsg] = useState(error === "link" ? "That sign-in link has expired or was already used. Request a new one." : "");
  const sb = browserClient();
  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` : undefined;

  if (!sb) return <p className="notice">Accounts are not switched on for this site yet. Your progress is saved on this device.</p>;

  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const { error: err } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
    if (err) { setState("error"); setMsg(err.message); }
    else setState("sent");
  };
  const google = async () => {
    const { error: err } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (err) { setState("error"); setMsg(err.message); }
  };

  if (state === "sent")
    return <p className="notice good" role="status">Check {email} for a sign-in link. It works once and expires in an hour.</p>;

  return (
    <div className="form">
      {state === "error" && <p className="notice bad" role="alert">{msg}</p>}
      <button type="button" className="btn" onClick={google}>Continue with Google</button>
      <div className="divider">or</div>
      <form className="form" onSubmit={sendLink}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <button className="btn primary" type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Email me a sign-in link"}</button>
      </form>
      <p className="muted" style={{ fontSize: 13, margin: 0 }}>No password needed. Signing in syncs your progress across devices.</p>
    </div>
  );
}
