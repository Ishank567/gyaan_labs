import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser, serverClient } from "@/lib/supabase/server";
import { AffairForm, ImportForm, QuestionForm, QuestionRowActions } from "./AdminForms";

export const metadata: Metadata = { title: "Content admin", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { user, isAdmin } = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdmin) redirect("/");
  const sb = (await serverClient())!;
  const sp = await searchParams;
  const status = sp.status === "published" ? "published" : "review";
  const { data: rows } = await sb.from("questions").select("id,exam,subject,topic,question,status,source,updated_at").eq("status", status).order("updated_at", { ascending: false }).limit(50);
  const { count: reviewCount } = await sb.from("questions").select("id", { count: "exact", head: true }).eq("status", "review");

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Admin</p>
        <h1>Content admin</h1>
        <p className="muted">Every question is checked by a second person before it is published. Write explanations in your own words and record the source.</p>
      </section>
      <div className="card">
        <div className="row">
          <h2 className="h3" style={{ marginRight: "auto" }}>{status === "review" ? `Needs review (${reviewCount ?? 0})` : "Recently published"}</h2>
          <a className="btn ghost" href={status === "review" ? "/admin?status=published" : "/admin"}>{status === "review" ? "Show published" : "Show review queue"}</a>
        </div>
        <div className="tablewrap">
          <table className="admin-table">
            <thead><tr><th scope="col">ID</th><th scope="col">Question</th><th scope="col">Source</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              {(rows ?? []).map((r) => (
                <tr key={r.id}>
                  <td><code>{r.id}</code><div className="muted">{r.exam} · {r.subject}</div></td>
                  <td>{r.question.slice(0, 140)}{r.question.length > 140 ? "…" : ""}<div className="muted">{r.topic}</div></td>
                  <td>{r.source ?? <span className="muted">None</span>}</td>
                  <td><QuestionRowActions id={r.id} status={r.status} /></td>
                </tr>
              ))}
              {!rows?.length && <tr><td colSpan={4} className="muted">Nothing here.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <details className="card"><summary className="h3" style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>Add or edit a question</summary><div style={{ marginTop: "var(--s3)" }}><QuestionForm /></div></details>
      <details className="card"><summary className="h3" style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>Bulk import from CSV</summary><div style={{ marginTop: "var(--s3)" }}><ImportForm /></div></details>
      <details className="card"><summary className="h3" style={{ cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center" }}>Publish a current affairs explainer</summary><div style={{ marginTop: "var(--s3)" }}><AffairForm /></div></details>
    </>
  );
}
