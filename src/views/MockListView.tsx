"use client";
import Link from "next/link";
import { useProgress } from "@/lib/progress/provider";
import type { Exam, Mock } from "@/lib/content/types";

export function MockListView({ exam, mocks }: { exam: Exam; mocks: Mock[] }) {
  const { progress } = useProgress();
  const hist = progress.history.filter((h) => h.exam === exam.id);
  return (
    <>
      <section className="hero">
        <p className="eyebrow">{exam.name}</p>
        <h1>Mock tests</h1>
        <p className="muted">Timed tests with the real marking scheme, including negative marking.</p>
      </section>
      <div className="mocklist">
        {mocks.map((m) => {
          const tries = hist.filter((h) => h.mockId === m.id);
          const best = tries.slice().sort((a, b) => b.pct - a.pct)[0];
          return (
            <div className="card mock lift" key={m.id}>
              <div className="row">
                <h2 className="h3 info">{m.name}</h2>
                {best ? <span className="pill good">Best {best.pct}%</span> : <span className="pill hot">New</span>}
              </div>
              <div className="mock-stats">
                <div><b className="dot-num">{m.questionIds.length}</b><span>Questions</span></div>
                <div><b className="dot-num">{m.minutes}</b><span>Minutes</span></div>
                <div><b className="dot-num">+{m.positive}</b><span>−{m.negative} wrong</span></div>
              </div>
              <div className="row">
                <span className="muted" style={{ fontSize: 13 }}>{tries.length ? `${tries.length} attempt${tries.length > 1 ? "s" : ""}` : "Not attempted yet"}</span>
                <Link className="btn primary" href={`/mock/${m.id}`} aria-label={`Start ${m.name}`}>{tries.length ? "Retake" : "Start test"}</Link>
              </div>
            </div>
          );
        })}
      </div>
      {hist.length > 0 && (
        <div className="card">
          <p className="eyebrow">Past attempts</p>
          <div className="tablewrap">
            <table className="pattern">
              <thead><tr><th scope="col">Test</th><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Accuracy</th><th scope="col"><span className="sr">Analysis</span></th></tr></thead>
              <tbody>
                {hist.slice().reverse().map((h) => (
                  <tr key={h.id}>
                    <td>{h.name}</td>
                    <td>{new Date(h.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                    <td>{h.score.toFixed(2)} / {h.max}</td>
                    <td>{h.accuracy}%</td>
                    <td><Link className="linkbtn" href={`/analysis?a=${encodeURIComponent(h.id)}`} aria-label={`Analyse ${h.name}`}>Analyse</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
