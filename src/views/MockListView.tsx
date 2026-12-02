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
          const best = hist.filter((h) => h.mockId === m.id).sort((a, b) => b.pct - a.pct)[0];
          return (
            <div className="card mock" key={m.id}>
              <div className="info">
                <h2 className="h3">{m.name}</h2>
                <p className="muted" style={{ margin: "4px 0 0", fontSize: 13.5 }}>
                  {m.questionIds.length} questions · {m.minutes} min · +{m.positive} / −{m.negative}
                </p>
              </div>
              {best ? <span className="pill good">Best {best.pct}%</span> : <span className="pill hot">Not attempted</span>}
              <Link className="btn primary" href={`/mock/${m.id}`} aria-label={`Start ${m.name}`}>Start test</Link>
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
