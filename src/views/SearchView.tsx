"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useExam } from "@/lib/exam/context";
import { highlight, search, snippet } from "@/lib/search/match";
import type { SearchItem, SearchKind } from "@/lib/search/types";
import "@/styles/study.css";

const KINDS: { k: SearchKind | null; label: string }[] = [
  { k: null, label: "All" },
  { k: "q", label: "Questions" },
  { k: "note", label: "Notes" },
  { k: "topic", label: "Syllabus" },
  { k: "affair", label: "Current affairs" },
];
const KIND_LABEL: Record<SearchKind, string> = { q: "Question", note: "Notes", topic: "Syllabus", affair: "Current affairs" };

function Marked({ text, q }: { text: string; q: string }) {
  return <>{highlight(text, q).map((p, i) => (p.m ? <mark key={i}>{p.s}</mark> : <span key={i}>{p.s}</span>))}</>;
}

/** Search across questions, study notes, the syllabus and current affairs. Runs on the device, so it works offline. */
export function SearchView({ items }: { items: SearchItem[] }) {
  const { exam } = useExam();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<SearchKind | null>(null);
  const dq = useDeferredValue(q);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const v = new URLSearchParams(location.search).get("q");
    // The query comes from the address bar, which is only readable after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (v) setQ(v);
    else input.current?.focus();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      const url = new URL(location.href);
      if (dq.trim()) url.searchParams.set("q", dq.trim());
      else url.searchParams.delete("q");
      history.replaceState(history.state, "", url);
    }, 400);
    return () => clearTimeout(t);
  }, [dq]);

  const hits = useMemo(() => search(items, dq, { exam, kind }), [items, dq, exam, kind]);
  const counts = useMemo(() => {
    const all = search(items, dq, { exam, limit: 1000 });
    const c: Record<string, number> = { all: all.length };
    for (const h of all) c[h.item.k] = (c[h.item.k] ?? 0) + 1;
    return c;
  }, [items, dq, exam]);

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Search</p>
        <h1>Find anything</h1>
        <p className="muted">Questions, study notes, syllabus topics and current affairs. Works offline.</p>
      </section>
      <form role="search" className="card st-search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="st-q" className="sr">Search</label>
        <input ref={input} id="st-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “Fundamental Rights”, “repo rate” or “photosynthesis”" autoComplete="off" enterKeyHint="search" />
        <div className="row st-kinds" role="group" aria-label="Filter results">
          {KINDS.map((x) => (
            <button key={x.label} type="button" className="btn" aria-pressed={kind === x.k} onClick={() => setKind(x.k)}>
              {x.label}{dq.trim() ? ` (${counts[x.k ?? "all"] ?? 0})` : ""}
            </button>
          ))}
        </div>
      </form>
      <p className="sr" aria-live="polite">{dq.trim() ? `${hits.length} result${hits.length === 1 ? "" : "s"}` : ""}</p>
      {dq.trim() && !hits.length && <div className="card muted">No matches. Try fewer or different words.</div>}
      <ol className="st-hits">
        {hits.map(({ item }, i) => (
          <li key={`${item.k}-${item.href}-${i}`} className="card">
            <p className="st-hit-sub"><span className="pill">{KIND_LABEL[item.k]}</span> {item.sub}</p>
            {item.k === "q" ? (
              <>
                <p className="st-hit-title"><Marked text={item.title} q={dq} /></p>
                <p className="muted st-note"><Marked text={item.text} q={dq} /></p>
                <details className="st-ans">
                  <summary>Show answer</summary>
                  <p>{item.ans}</p>
                  <Link href={item.href}>Practise this topic</Link>
                </details>
              </>
            ) : (
              <>
                <Link className="st-hit-title" href={item.href}><span><Marked text={item.title} q={dq} /></span></Link>
                {item.text && <p className="muted st-note"><Marked text={snippet(item.text, dq)} q={dq} /></p>}
              </>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
