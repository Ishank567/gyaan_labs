import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";
import { AccountActions } from "./AccountActions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function Page() {
  if (!hasSupabase) redirect("/");
  const { user, isAdmin } = await currentUser();
  if (!user) redirect("/login?next=/account");
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Account</p>
        <h1>Your account</h1>
        <p className="muted">Signed in as {user.email}. Progress syncs automatically.</p>
      </section>
      {isAdmin && (
        <div className="card">
          <h2 className="h3">Content admin</h2>
          <p className="muted">Add questions, import a CSV, and publish current affairs.</p>
          <Link className="btn primary" href="/admin">Open admin</Link>
        </div>
      )}
      <AccountActions />
    </>
  );
}
