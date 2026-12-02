"use client";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import type { Affair } from "@/lib/content/types";

export function AffairsView({ affairs }: { affairs: Affair[] }) {
  const { touchDay } = useProgress();
  const [picked, setPicked] = useState<Record<string, number>>({});
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Current affairs</p>
        <h1>Daily digest</h1>
        <p className="muted">Short explainers with a one-question check, written from official sources.</p>
      </section>
      {affairs.length === 0 ? (
        <div className="card muted">No explainers published yet. Check back tomorrow morning.</div>
      ) : (
        <div className="card ca">
          {affairs.map((x) => {
            const p = picked[x.id];
            const done = p !== undefined;
            return (
              <article key={x.id} aria-labelledby={`ca-${x.id}`}>
                <div className="row" style={{ gap: 8 }}>
                  <span className="pill">{x.category}</span>
                  <time className="muted" style={{ fontSize: 12 }} dateTime={x.publishedOn}>
                    {new Date(`${x.publishedOn}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </time>
                </div>
                <h2 className="h3" id={`ca-${x.id}`} style={{ fontSize: "var(--t-md)", margin: "var(--s1) 0" }}>{x.title}</h2>
                <p style={{ margin: "0 0 10px", maxWidth: "65ch" }}>{x.body}</p>
                <p style={{ margin: "0 0 6px", fontWeight: 500, fontSize: 14 }} id={`caq-${x.id}`}>{x.check.question}</p>
                <div className="row ca-opts" role="group" aria-labelledby={`caq-${x.id}`}>
                  {x.check.options.map((o, j) => {
                    const right = done && j === x.check.answer;
                    const wrong = done && j === p && p !== x.check.answer;
                    return (
                      <button type="button" key={j} className={`btn ${done && !right ? "ghost" : ""}`} disabled={done}
                        onClick={() => { setPicked((s) => ({ ...s, [x.id]: j })); touchDay(); }}
                        style={right ? { borderColor: "var(--good)", color: "var(--good)" } : wrong ? { borderColor: "var(--bad)", color: "var(--bad)" } : undefined}>
                        {o}
                      </button>
                    );
                  })}
                </div>
                {done && (
                  <p role="status" style={{ margin: "8px 0 0", fontSize: 13, color: `var(--${p === x.check.answer ? "good" : "bad"})` }}>
                    {p === x.check.answer ? "Correct." : `Not quite. The answer is ${x.check.options[x.check.answer]}.`}
                  </p>
                )}
                {x.source && <p className="source">Source: <a href={x.source} target="_blank" rel="noopener noreferrer">{new URL(x.source).hostname}</a></p>}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
