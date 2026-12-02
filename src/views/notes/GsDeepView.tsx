import Link from "next/link";
import "@/styles/notes.css";
import "@/styles/notes-gs.css";
import { GS_DEEP, GS_PYQ, GS_STUDY, deepTopic, gsSubject, gsTopic, pyqCount } from "@/lib/notes";
import type { McQ } from "@/lib/notes/types";
import { StudyToggle } from "@/components/notes/Toggles";
import { GsEnhancer } from "@/components/notes/GsEnhancer";
import { ReadingTools } from "@/components/notes/ReadingTools";
import { GuidedStudy } from "@/components/notes/GuidedStudy";
import { DeepProgress } from "@/components/notes/DeepProgress";
import { StudyMains, StudyQuiz, StudyRecap } from "./GsStudy";
import { Crumbs } from "./Crumbs";

/* In-depth notes for one GS topic: a long-form page built for learning, not just revision.
   Order follows how memory works: goals first (what to look for), short sections that each end with a
   one-question check (retrieval), then traps, cases, flashcards and the recap (consolidation), and
   finally guided study, which schedules the topic for spaced review. Content: content/notes/deep/<subject>.json. */

const html = (h: string) => ({ __html: h });

function Check({ id, q }: { id: string; q: McQ }) {
  return (
    <div className="n-vis n-quiz n-check" role="group" aria-labelledby={`${id}-ck`}>
      <div className="n-cap" id={`${id}-ck`}>Quick check</div>
      <div className="n-qq">
        <p className="n-qt">{q.q}</p>
        <div className="n-qos">
          {q.options.map((o, j) => <button type="button" className="n-qo" data-ok={j === q.answer ? "1" : "0"} key={o}>{o}</button>)}
        </div>
        <p className="n-qe" hidden>{q.why}</p>
      </div>
    </div>
  );
}

export function GsDeepView({ subject, topic }: { subject: string; topic: string }) {
  const s = gsSubject(subject);
  const d = deepTopic(subject, topic);
  const t = s?.topics.find((x) => x.id === topic);
  if (!s || !d || !t) return null;
  const st = GS_STUDY.topics[t.id];
  const pyq = pyqCount(s.id, t.id);
  const i = s.topics.findIndex((x) => x.id === t.id);
  const prev = s.topics[i - 1], next = s.topics[i + 1];
  const href = (id: string) => (deepTopic(s.id, id) ? `/notes/gs/${s.id}/${id}` : `/notes/gs/${s.id}#${id}`);
  const words = d.sections.reduce((n, x) => n + x.html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length, 0);
  const toc = [
    ...d.sections.map((x) => ({ id: x.id, label: x.h })),
    ...(d.cases?.length ? [{ id: "cases", label: "Landmark cases" }] : []),
    { id: "traps", label: "Exam traps" },
    ...(d.current.length ? [{ id: "now", label: "Recent developments" }] : []),
    { id: "cards", label: "Flashcards" },
    ...(st ? [{ id: "recap", label: "Recap and practice" }] : []),
  ];

  return (
    <div className="nb-gs nb-wide" id="nb-gs">
      <DeepProgress />
      <div className="n-doc">
        <Crumbs items={[{ href: "/notes", label: "Notes" }, { href: "/notes/gs", label: "UPSC GS" }, { href: `/notes/gs/${s.id}`, label: s.name }, { label: t.title }]} />
        <div className="n-layout n-deep">
          <aside className="n-toc n-dtoc" aria-label="On this page">
            <p className="n-tochd">On this page</p>
            <ol>
              {toc.map((x, k) => (
                <li key={x.id}><a href={`#${x.id}`}><i>{String(k + 1).padStart(2, "0")}</i>{x.label}</a></li>
              ))}
            </ol>
            <Link className="n-dback" href={`/notes/gs/${s.id}#${t.id}`}>Back to the {s.name} cards</Link>
          </aside>
          <article className="n-main n-dmain" aria-labelledby="dt-h">
            <header className="n-dhead">
              <p className="n-dkick"><span className="n-num">{s.name} · {t.num}</span></p>
              <h1 id="dt-h">{t.title}</h1>
              <div className="n-dmeta">
                <span className={`n-pill n-${t.weight}`}>{t.weight} PYQ weight</span>
                {pyq > 0 && <span className="n-pill n-pyqpill">{pyq} Prelims Qs since 2008</span>}
                <span className="n-pill">{d.minutes} min read · {d.sections.length} sections · {Math.round(words / 100) * 100} words</span>
              </div>
              <div className="n-acts"><StudyToggle subject={s.name} topic={t.syllabusTopic} /></div>
            </header>

            <details className="n-dtocm">
              <summary>On this page <span>{toc.length} parts</span></summary>
              <ol>
                {toc.map((x, k) => (
                  <li key={x.id}><a href={`#${x.id}`}><i>{String(k + 1).padStart(2, "0")}</i>{x.label}</a></li>
                ))}
              </ol>
            </details>

            <section className="n-goals" aria-labelledby="dt-goals">
              <h2 id="dt-goals">By the end of this page you can</h2>
              <ol>{d.goals.map((g) => <li key={g}>{g}</li>)}</ol>
              <p className="n-gtip">How to use it: read one section, answer its quick check without scrolling back, then move on. Wrong answers are useful: they show you what to re-read.</p>
            </section>

            <ReadingTools rootId="nb-gs" revNote="Quick revision: headings, checks, traps, flashcards and the recap only." />

            <div id={`${t.id}-body`}>
              {d.sections.map((x, k) => (
                <section className="n-dsec" id={x.id} key={x.id} aria-labelledby={`${x.id}-h`}>
                  <h2 id={`${x.id}-h`}><span className="n-dno" aria-hidden="true">{k + 1}</span>{x.h}</h2>
                  <div className="n-dbody" dangerouslySetInnerHTML={html(x.html)} />
                  {x.check && <Check id={x.id} q={x.check} />}
                </section>
              ))}
            </div>

            {d.cases && d.cases.length > 0 && (
              <section className="n-dsec" id="cases" aria-labelledby="cases-h">
                <h2 id="cases-h">Landmark cases</h2>
                <div className="n-tw"><table className="n-cases">
                  <thead><tr><th scope="col">Case</th><th scope="col">Year</th><th scope="col">What it held</th></tr></thead>
                  <tbody>{d.cases.map((c) => <tr key={c.name}><th scope="row">{c.name}</th><td className="n-k">{c.year}</td><td>{c.held}</td></tr>)}</tbody>
                </table></div>
              </section>
            )}

            <section className="n-traps n-dtraps" id="traps" aria-labelledby="traps-h">
              <h2 id="traps-h">Exam traps</h2>
              <ul>{d.traps.map((x) => <li key={x}>{x}</li>)}</ul>
            </section>
            {d.hook && <div className="n-hook"><h3>Memory hook</h3><p>{d.hook}</p></div>}

            {d.current.length > 0 && (
              <section className="n-now" id="now" aria-labelledby="now-h">
                <h2 id="now-h">Recent developments</h2>
                <ul>{d.current.map((x) => <li key={x}>{x}</li>)}</ul>
              </section>
            )}

            <section className="n-vis n-deckv" id="cards" aria-labelledby="cards-h">
              <h2 className="n-cap" id="cards-h">Flashcards: {d.cards.length} cards</h2>
              <p className="n-muted" style={{ margin: 0, fontSize: 13 }}>Say the answer aloud, then tap to flip and check.</p>
              <div className="n-deck">
                {d.cards.map((c) => (
                  <button type="button" className="n-flip" aria-pressed="false" key={c.f}><span className="n-f">{c.f}</span><span className="n-b">{c.b}</span></button>
                ))}
              </div>
            </section>

            {st && (
              <section className="n-drecap" id="recap" aria-labelledby="recap-h">
                <h2 id="recap-h">Recap and practice</h2>
                <StudyRecap id={t.id} s={st} />
                <StudyMains s={st} />
                <StudyQuiz id={t.id} title={t.title} s={st} />
                <GuidedStudy reviewKey={`gs|${s.id}|${t.id}`} subject={s.name} syllabusTopic={t.syllabusTopic} topicId={t.id} title={t.title} recap={st.recap} quiz={st.quiz} />
              </section>
            )}

            {d.connect.length > 0 && (
              <section className="n-connect" aria-labelledby="cx-h">
                <h2 id="cx-h">Connect the dots</h2>
                <ul>
                  {d.connect.map((c) => {
                    const g = gsTopic(c.topic);
                    if (!g) return null;
                    return <li key={c.topic}><Link href={deepTopic(g.s.id, g.t.id) ? `/notes/gs/${g.s.id}/${g.t.id}` : `/notes/gs/${g.s.id}#${g.t.id}`}><b>{g.t.title}</b><small>{g.s.name}</small></Link><span>{c.why}</span></li>;
                  })}
                </ul>
              </section>
            )}

            <nav className="n-pager" aria-label="More topics">
              {prev ? <Link href={href(prev.id)}><small>Previous topic</small>{prev.title}</Link> : <Link href={`/notes/gs/${s.id}`}><small>Back to</small>{s.name}</Link>}
              {next ? <Link className="n-next" href={href(next.id)}><small>Next topic</small>{next.title}</Link> : <Link className="n-next" href={`/notes/gs/${s.id}`}><small>Back to</small>{s.name}</Link>}
            </nav>
            <p className="n-note-src"><b>Sources:</b> {GS_DEEP[s.id].sources.join("; ")}. Written in Gyaan&apos;s own words; no text or questions are copied. PYQ counts: {GS_PYQ.source}</p>
          </article>
        </div>
      </div>
      <GsEnhancer rootId="nb-gs" />
    </div>
  );
}
