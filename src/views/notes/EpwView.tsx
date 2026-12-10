import Image from "next/image";
import "@/styles/notes.css";
import "@/styles/notes-epw.css";
import { EPW } from "@/lib/notes";
import { notesKey } from "@/lib/notes/links";
import { ReviseToggle } from "@/components/notes/Toggles";
import { EpwBar } from "@/components/notes/EpwBar";
import { EpwEnhancer } from "@/components/notes/EpwEnhancer";
import { ReadingTools } from "@/components/notes/ReadingTools";
import { Crumbs } from "./Crumbs";

const html = (h: string) => ({ __html: h });

/* EPW 2026 current affairs mapped to GS1 to GS4, with Prelims flip cards and a self-test.
   Every panel is in the page, so search works across all of them and it all works offline. */
export function EpwView() {
  const keys = EPW.papers.flatMap((p) => p.topics.map((t) => notesKey("epw", t.id)));
  const tabs = EPW.tabs;
  return (
    <div className="nb-epw nb-wide" id="nb-epw">
      <Crumbs items={[{ href: "/notes", label: "Notes" }, { label: "EPW current affairs" }]} />
      <header className="n-hero">
        <div className="n-orb n-a" aria-hidden="true" />
        <div className="n-orb n-b" aria-hidden="true" />
        <div className="n-hero-in">
          <p className="n-eyebrow">{EPW.hero.eyebrow}</p>
          <h1 dangerouslySetInnerHTML={html(EPW.hero.title)} />
          <p className="n-lede">{EPW.hero.lede}</p>
          <div className="n-stats">
            {EPW.hero.stats.map((s) => (
              <div className="n-stat" key={s.label}><b data-count={s.n}>{s.n}</b><small>{s.label}</small></div>
            ))}
          </div>
          <div className="n-legend">
            <span>(No X) = EPW issue</span>
            <span>Tick &ldquo;Revised&rdquo; to track progress</span>
            <span><span className="n-verify" style={{ borderColor: "#FF8A80", color: "#FF8A80", background: "#0E141F" }}>verify</span> check against official data</span>
          </div>
        </div>
      </header>

      <EpwBar tabs={tabs} keys={keys} rootId="nb-epw" />
      <div className="n-wrap"><ReadingTools rootId="nb-epw" revNote="Quick revision: key points, keywords and Prelims hooks only." /></div>

      <div className="n-wrap" id="epw-notes">
        {EPW.papers.map((p, i) => (
          <section className="n-panel" id={p.id} role="tabpanel" aria-labelledby={`tab-${p.id}`} hidden={i > 0} key={p.id}>
            <div className="n-panel-head"><div><h2>{p.title}</h2><p dangerouslySetInnerHTML={html(p.intro)} /></div></div>
            <div className="n-topics">
              {p.topics.map((t) => (
                <article className={`n-topic${t.full ? " n-full" : ""}`} data-id={t.id} id={`epw-${t.id}`} key={t.id} aria-labelledby={`epw-${t.id}-h`}>
                  {t.image && (
                    <figure className="n-t-img">
                      <Image src={t.image.src} alt={t.image.alt} width={t.image.w} height={t.image.h} sizes="(max-width: 1100px) 100vw, 1060px" />
                      <figcaption>{t.image.caption}</figcaption>
                    </figure>
                  )}
                  <div className="n-t-head">
                    <div>
                      <span className="n-t-no">{t.no}</span>
                      <h3 id={`epw-${t.id}-h`}>{t.title}</h3>
                      {t.syllabus && <p className="n-syl"><b>Syllabus:</b> <span dangerouslySetInnerHTML={html(t.syllabus)} /></p>}
                    </div>
                    <ReviseToggle k={notesKey("epw", t.id)} title={t.title} />
                  </div>
                  <div style={{ display: "contents" }} dangerouslySetInnerHTML={html(t.html)} />
                </article>
              ))}
            </div>
            {p.extras.map((h, k) => <div key={k} dangerouslySetInnerHTML={html(h)} />)}
          </section>
        ))}

        <section className="n-panel" id="prelims" role="tabpanel" aria-labelledby="tab-prelims" hidden>
          <div className="n-panel-head"><div><h2>{EPW.prelims.title}</h2><p dangerouslySetInnerHTML={html(EPW.prelims.intro)} /></div></div>
          <div className="n-filters" role="group" aria-label="Show cards for">
            {["all", "GS1", "GS2", "GS3"].map((f) => (
              <button type="button" className="n-fbtn" data-f={f} aria-pressed={f === "all"} key={f}>{f === "all" ? "All" : f}</button>
            ))}
          </div>
          <div className="n-cards">
            {EPW.facts.map((f) => (
              <button type="button" className="n-flip" data-gs={f.paper} aria-pressed="false" key={f.name}>
                <span className="n-in">
                  <span className="n-fc"><span className="n-ty">{f.kind} <span className="n-gs">{f.paper}</span></span><b>{f.name}</b><span className="n-tap">Tap to reveal</span></span>
                  <span className="n-bc"><span className="n-bp">{f.fact}</span><small>EPW No {f.issue}</small></span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="n-panel" id="test" role="tabpanel" aria-labelledby="tab-test" hidden>
          <div className="n-panel-head"><div><h2>{EPW.test.title}</h2><p dangerouslySetInnerHTML={html(EPW.test.intro)} /></div></div>
          <div className="n-quiz" id="epw-quiz">
            {EPW.quiz.map((q, i) => (
              <div className="n-q" data-a={q.answer} key={q.q}>
                <h3>{i + 1}. {q.q}</h3>
                <div className="n-opts" role="group" aria-label={`Answers for question ${i + 1}`}>
                  {q.options.map((o, j) => <button type="button" className="n-opt" data-j={j} key={o}>{o}</button>)}
                </div>
                <p className="n-why" hidden>{q.why}</p>
              </div>
            ))}
            <div className="n-score" role="status">Score <b id="epw-sc">0</b> / {EPW.quiz.length}</div>
          </div>
        </section>
      </div>
      <footer dangerouslySetInnerHTML={html(EPW.source)} />
      <EpwEnhancer rootId="nb-epw" />
    </div>
  );
}
