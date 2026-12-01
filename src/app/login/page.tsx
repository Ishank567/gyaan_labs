import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const [{ user }, sp] = await Promise.all([currentUser(), searchParams]);
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  if (user) redirect(next);
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Account</p>
        <h1>Sign in to Gyaan Labs</h1>
        <p className="muted">Keep your streak, saved questions and mock history on every device.</p>
      </section>
      <div className="card" style={{ maxWidth: 440 }}>
        <LoginForm next={next} error={sp.error} />
      </div>
    </>
  );
}
