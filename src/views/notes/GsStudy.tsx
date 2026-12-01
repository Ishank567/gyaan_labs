import type { GsStudyTopic, PyqTheme } from "@/lib/notes/types";

/* The exam layer on each GS topic card, from content/notes/gs-study.json: a 30-second recap and how
   UPSC frames the topic at the top, then a Mains answer frame and a two-question check at the end. */

const STEPS = ["Introduce", "Explain", "Analyse", "Conclude"];

export function StudyRecap({ id, s }: { id: string; s: GsStudyTopic }) {
  return (
    <section className="n-recap" aria-labelledby={`${id}-rc`}>
      <h3 id={`${id}-rc`}><span className="n-rcicon" aria-hidden="true">⚡</span>30-second recap</h3>
      <ol>{s.recap.map((r) => <li key={r}>{r}</li>)}</ol>
      <p className="n-asks"><b>How UPSC asks:</b> {s.asks}</p>
    </section>
  );
}

export function StudyMains({ s }: { s: GsStudyTopic }) {
  return (
    <details className="n-mains">
      <summary>
        <span className="n-mtag">{s.mains.paper} Mains</span>
        <span className="n-mq">Answer frame: {s.mains.q}</span>
      </summary>
      <ol className="n-frame" aria-label={`Answer frame for: ${s.mains.q}`}>
        {s.mains.frame.map((f, i) => <li key={i}><b>{STEPS[i] ?? `Step ${i + 1}`}</b>{f}</li>)}
      </ol>
      <p className="n-mnote">Aim for about 250 words: one line per step in the intro and conclusion, the rest in the body. Add a diagram or a data point if you can.</p>
    </details>
  );
}

export function StudyQuiz({ id, title, s }: { id: string; title: string; s: GsStudyTopic }) {
  return (
    <div className="n-vis n-quiz n-tq" role="group" aria-labelledby={`${id}-tq`}>
      <div className="n-cap" id={`${id}-tq`}>Test yourself: {title}</div>
      {s.quiz.map((q, i) => (
        <div className="n-qq" key={q.q}>
          <p className="n-qt"><b>{i + 1}.</b> {q.q}</p>
          <div className="n-qos">
            {q.options.map((o, j) => <button type="button" className="n-qo" data-ok={j === q.answer ? "1" : "0"} key={o}>{o}</button>)}
          </div>
          <p className="n-qe" hidden>{q.why}</p>
        </div>
      ))}
    </div>
  );
}

/** Bar list of a subject's most-asked Prelims themes; each bar jumps to the topic that covers it. */
export function PyqThemes({ subject, themes, years, source }: { subject: string; themes: PyqTheme[]; years: string; source: string }) {
  if (!themes.length) return null;
  const sorted = [...themes].sort((a, b) => b.n - a.n);
  const max = sorted[0].n;
  return (
    <section className="n-pyq" aria-labelledby={`${subject}-pyq`}>
      <h2 id={`${subject}-pyq`}>Most-asked themes, Prelims {years}</h2>
      <ol>
        {sorted.map((t) => (
          <li key={t.theme}>
            <a href={`#${t.topic}`}>
              <span className="n-pyqt">{t.theme}</span>
              <span className="n-pyqbar" aria-hidden="true"><i style={{ width: `${Math.round((t.n / max) * 100)}%` }} /></span>
              <b>{t.n}<span className="n-sr"> questions</span></b>
            </a>
          </li>
        ))}
      </ol>
      <p className="n-pyqsrc">{source}</p>
    </section>
  );
}
