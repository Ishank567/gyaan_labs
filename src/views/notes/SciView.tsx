import Image from "next/image";
import "@/styles/notes.css";
import "@/styles/notes-sci.css";
import { SCIENCE } from "@/lib/notes";
import { notesKey } from "@/lib/notes/links";
import { ReviseToggle } from "@/components/notes/Toggles";
import { SciTools } from "@/components/notes/SciTools";
import { SciEnhancer } from "@/components/notes/SciEnhancer";
import { ReadingTools } from "@/components/notes/ReadingTools";
import { Crumbs } from "./Crumbs";

const html = (h: string) => ({ __html: h });

/* Science and technology 2026, one card per topic under the syllabus line it serves,
   with live diagrams (two of them full 3D scenes), flashcards and practice MCQs. */
export function SciView() {
  const topics = SCIENCE.units.flatMap((u) => u.topics);
  const live = topics.filter((t) => t.anim).length;
  const keys = topics.map((t) => notesKey("sci", t.id));
  const stat = (s: (typeof SCIENCE.stats)[number]) => (s.id === "s-topics" ? topics.length : s.id === "s-anim" ? live : s.n);
  return (
    <div className="nb-sci nb-wide" id="nb-sci">
      <div className="n-doc">
        <Crumbs items={[{ href: "/notes", label: "Notes" }, { label: "Science and tech" }]} />
        <header className="n-hero">
          <div className="n-herotext">
            <p className="n-brand" dangerouslySetInnerHTML={html(SCIENCE.brand)} />
            <h1 id="sci-h1">
              {SCIENCE.words.map((w, i) => (
                <span key={i}>{i > 0 && " "}<span className={`n-w${w.yr ? " n-yr" : ""}`}>{w.t}</span></span>
              ))}
            </h1>
            <p>{SCIENCE.intro}</p>
            <div className="n-statrow">
              {SCIENCE.stats.map((s) => <div className="n-stat" key={s.label}><b data-n={stat(s)}>{stat(s)}</b>{s.label}</div>)}
            </div>
          </div>
          <figure className="n-helix" id="sci-helix"><figcaption>{SCIENCE.helix}</figcaption></figure>
        </header>

        <SciTools keys={keys} rootId="nb-sci" />
        <ReadingTools rootId="nb-sci" revNote="Quick revision: concepts and exam traps only, no diagrams." />

        <div className="n-grid">
          <nav className="n-rail" aria-label="Syllabus lines">
            {SCIENCE.units.map((u) => <a key={u.id} href={`#${u.id}`} data-u={u.id}><small>{u.syl.split("·")[0].trim()}</small>{u.title}</a>)}
            <a href="#revise" data-u="revise"><small>Revision</small>Flashcards and MCQs</a>
          </nav>
          <div className="n-main">
            {SCIENCE.units.map((u) => (
              <section className="n-unit" id={u.id} key={u.id} aria-labelledby={`${u.id}-h`}>
                <div className="n-uhead"><div className="n-syl">{u.syl}</div><h2 id={`${u.id}-h`}>{u.title}</h2><q>Syllabus: {u.q}</q></div>
                {u.topics.map((t) => {
                  const an = t.anim ? SCIENCE.anims[t.anim] : null;
                  return (
                    <article className={`n-topic${an ? "" : " n-noanim"}`} data-tags={t.tags} data-id={t.id} key={t.id} aria-labelledby={`sci-${t.id}-h`}>
                      <div>
                        <div className="n-thead">
                          {t.tags.includes("p") && <span className="n-tag n-p">Prelims</span>}
                          {t.tags.includes("m") && <span className="n-tag n-m">GS3 Mains</span>}
                        </div>
                        <h3 id={`sci-${t.id}-h`}>{t.title}</h3>
                        {t.photo && (
                          <figure className="n-photo">
                            <Image src={t.photo.src} alt={t.photo.alt} width={t.photo.w} height={t.photo.h} sizes="(max-width: 980px) 100vw, 520px" />
                            <figcaption>Image: Adobe Firefly, artist’s impression</figcaption>
                          </figure>
                        )}
                        <div className="n-news"><b>In news 2026</b>{t.news}</div>
                        <div className="n-lab">Concept</div>
                        <ul>{t.concepts.map((c) => <li key={c}>{c}</li>)}</ul>
                        {t.table && (
                          <div className="n-tbl" tabIndex={0} role="region" aria-label={`${t.title} table`}>
                            <table>
                              <thead><tr>{t.table[0].map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
                              <tbody>{t.table.slice(1).map((r) => <tr key={r[0]}>{r.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody>
                            </table>
                          </div>
                        )}
                        <div className="n-lab">Exam trap</div>
                        <div className="n-trap">{t.trap}</div>
                        {t.mains && <div className="n-mains"><b>Mains angle:</b> {t.mains}</div>}
                        <ReviseToggle k={notesKey("sci", t.id)} title={t.title} />
                      </div>
                      {an && (
                        <div className="n-viz" data-k={t.anim!}>
                          <div style={{ display: "contents" }} dangerouslySetInnerHTML={html(an.svg)} />
                          {an.controls && (
                            <div className="n-ctl" role="group" aria-label="Diagram state">
                              {an.controls.map((c, i) => <button type="button" data-s={c.state} aria-pressed={i === 0} key={c.state}>{c.label}</button>)}
                            </div>
                          )}
                          <div className="n-cap">{an.cap}</div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>
            ))}
            <section className="n-unit" id="revise" aria-labelledby="sci-fc-h">
              <div className="n-uhead"><div className="n-syl">Quick revision</div><h2 id="sci-fc-h">Flashcards</h2><q>Tap a card to flip it.</q></div>
              <div className="n-cards">
                {SCIENCE.flashcards.map((f) => (
                  <button type="button" className="n-fc" aria-pressed="false" key={f.front}>
                    <span className="n-in"><span className="n-f">{f.front}</span><span className="n-b">{f.back}</span></span>
                  </button>
                ))}
              </div>
              <div className="n-uhead" style={{ marginTop: 28 }}>
                <h2>Practice MCQs</h2><q>UPSC pattern, written fresh. Pick an answer to see why.</q>
                <div className="n-score" id="sci-score" role="status">Score: 0 / 0</div>
              </div>
              <div className="n-quiz">
                {SCIENCE.quiz.map((q, i) => (
                  <div className="n-qq" data-a={q.answer} key={q.q}>
                    <p>{i + 1}. {q.q}</p>
                    <div className="n-opts" role="group" aria-label={`Answers for question ${i + 1}`}>
                      {q.options.map((o, j) => <button type="button" data-j={j} key={o}>({"abcd"[j]}) {o}</button>)}
                    </div>
                    <div className="n-why" hidden>{q.why}</div>
                  </div>
                ))}
              </div>
              <div className="n-empty" id="sci-none" hidden>No topic matches that search. Try a broader word.</div>
            </section>
          </div>
        </div>
        <footer>{SCIENCE.source}</footer>
      </div>
      <SciEnhancer rootId="nb-sci" />
    </div>
  );
}
