import Link from "next/link";
import "@/styles/notes.css";
import "@/styles/notes-gs.css";
import { GS, GS_PYQ, GS_STUDY, deepTopic, gsSubject, pyqCount } from "@/lib/notes";
import { QUESTIONS } from "@/lib/content/bundled";
import { Cover } from "@/components/Art";
import { StudyToggle } from "@/components/notes/Toggles";
import { GsEnhancer } from "@/components/notes/GsEnhancer";
import { ReadingTools } from "@/components/notes/ReadingTools";
import { GuidedStudy } from "@/components/notes/GuidedStudy";
import { ReviewQueue } from "@/components/notes/ReviewQueue";
import { reviewItems } from "@/lib/notes/review";
import { PyqThemes, StudyMains, StudyQuiz, StudyRecap } from "./GsStudy";
import { Crumbs } from "./Crumbs";

/* UPSC GS notes, rendered on the server (or at build time for the Android app).
   Topic bodies are Gyaan's own HTML from content/notes/gs.json. */

const html = (h: string) => ({ __html: h });

function SubjectNav({ current }: { current: string }) {
  return (
    <nav className="n-subnav" aria-label="GS subjects">
      <Link href="/notes/gs" aria-current={current === "overview" ? "page" : undefined}>Overview</Link>
      {GS.subjects.map((s) => (
        <Link key={s.id} href={`/notes/gs/${s.id}`} aria-current={current === s.id ? "page" : undefined}>{s.name}</Link>
      ))}
    </nav>
  );
}

export function GsOverviewView() {
  return (
    <div className="nb-gs nb-wide" id="nb-gs">
      <div className="n-doc">
        <Crumbs items={[{ href: "/notes", label: "Notes" }, { label: "UPSC GS" }]} />
        <SubjectNav current="overview" />
        <section className="n-overview" aria-labelledby="gs-ov">
          <div className="n-intro">
            <h1 id="gs-ov">{GS.overview.title}</h1>
            <p dangerouslySetInnerHTML={html(GS.overview.intro)} />
          </div>
          <div className="n-ovgrid" dangerouslySetInnerHTML={html(GS.overview.donut + GS.overview.heatmap)} />
        </section>
        <div className="n-overview"><ReviewQueue items={reviewItems()} /></div>
        <section className="n-overview" aria-labelledby="gs-subj">
          <h2 id="gs-subj" className="n-tochd" style={{ padding: 0 }}>{GS.subjects.length} subjects, {GS.subjects.reduce((n, s) => n + s.topics.length, 0)} topics</h2>
          <div className="n-subjects-grid">
            {GS.subjects.map((s) => (
              <Link key={s.id} href={`/notes/gs/${s.id}`}>
                <Cover subject={s.name} size={44} />
                <span><b>{s.name}</b><small>{s.topics.length} topics · {s.topics.filter((t) => t.weight === "High").length} high weight</small></span>
              </Link>
            ))}
          </div>
        </section>
        <section className="n-overview" id="infographics" aria-labelledby="gs-ig">
          <div className="n-intro">
            <h2 id="gs-ig" style={{ fontSize: "clamp(24px,3.6vw,34px)" }}>Subject infographics</h2>
            <p dangerouslySetInnerHTML={html(GS.infographicsIntro)} />
          </div>
          <div className="n-igal">
            {GS.infographics.map((g) => (
              <figure key={g.subject}>
                <a className="n-ig" href={`/notes/gs/${g.subject}`} aria-label={`${g.title}: open the infographic`}>
                  <video muted loop playsInline preload="none" poster={g.poster} width={720} height={1280} aria-label={g.label}>
                    <source src={g.video} type="video/mp4" />
                  </video>
                  <span className="n-play" aria-hidden="true">ANIMATED</span>
                </a>
                <figcaption>
                  <b>{g.title}</b>
                  <Link href={`/notes/gs/${g.subject}`}>Read the notes</Link>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        <p className="n-note-src" dangerouslySetInnerHTML={html(GS.source)} />
      </div>
      <GsEnhancer rootId="nb-gs" />
    </div>
  );
}

export function GsSubjectView({ slug }: { slug: string }) {
  const s = gsSubject(slug);
  if (!s) return null;
  const i = GS.subjects.findIndex((x) => x.id === slug);
  const prev = GS.subjects[i - 1], next = GS.subjects[i + 1];
  const practised = new Set(QUESTIONS.filter((q) => q.exam === "upsc" && q.subject === s.name).map((q) => q.topic));
  return (
    <div className="nb-gs nb-wide" id="nb-gs">
      <div className="n-doc">
        <Crumbs items={[{ href: "/notes", label: "Notes" }, { href: "/notes/gs", label: "UPSC GS" }, { label: s.name }]} />
        <SubjectNav current={s.id} />
        <div className="n-layout" id={s.id}>
          <aside className="n-toc" aria-label={`${s.name} topics`}>
            <p className="n-tochd">{s.name} · {s.topics.length} topics</p>
            <ol>
              {s.topics.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`}><i>{t.num}</i><span className={`n-dot n-${t.weight}`} aria-hidden="true" />{t.title}<span className="sr">, {t.weight} weight</span></a>
                </li>
              ))}
            </ol>
          </aside>
          <div className="n-main">
            <section className="n-intro">
              <h1>{s.title}</h1>
              <p dangerouslySetInnerHTML={html(s.intro)} />
              <div className="n-legend" aria-hidden="true">
                <span><i className="n-dot n-High" />High PYQ weight</span><span><i className="n-dot n-Medium" />Medium</span><span><i className="n-dot n-Low" />Low</span>
              </div>
              {s.trend && <div dangerouslySetInnerHTML={html(s.trend)} style={{ display: "contents" }} />}
              <PyqThemes subject={s.id} themes={GS_PYQ.subjects[s.id] ?? []} years={GS_PYQ.years} source={GS_PYQ.source} />
            </section>
            <ReadingTools rootId="nb-gs" revNote="Quick revision: recap, traps, memory hooks and quizzes only." />
            {s.topics.map((t) => {
              const st = GS_STUDY.topics[t.id];
              const pyq = pyqCount(s.id, t.id);
              const deep = deepTopic(s.id, t.id);
              const deepHref = deep ? `/notes/gs/${s.id}/${t.id}` : undefined;
              return (
              <article className="n-topic" id={t.id} key={t.id} aria-labelledby={`${t.id}-h`}>
                <div className="n-thead">
                  <span className="n-num" aria-hidden="true">{t.num}</span>
                  <h2 id={`${t.id}-h`}>{t.title}</h2>
                  <span className={`n-pill n-${t.weight}`}>{t.weight} PYQ weight</span>
                  {pyq > 0 && <span className="n-pill n-pyqpill" title={`Prelims questions on this topic's themes, ${GS_PYQ.years}`}>{pyq} Qs since 2008</span>}
                  <div className="n-acts">
                    <StudyToggle subject={s.name} topic={t.syllabusTopic} />
                    {practised.has(t.syllabusTopic) && (
                      <Link className="n-act" href={`/practice?topic=${encodeURIComponent(t.syllabusTopic)}`}>Practise questions<span className="sr"> on {t.title}</span></Link>
                    )}
                  </div>
                </div>
                {st && <GuidedStudy reviewKey={`gs|${s.id}|${t.id}`} subject={s.name} syllabusTopic={t.syllabusTopic} topicId={t.id} title={t.title} recap={st.recap} quiz={st.quiz} readHref={deepHref} />}
                {st && <StudyRecap id={t.id} s={st} />}
                {deep && (
                  <Link className="n-deeplink" href={deepHref!}>
                    <span className="n-dlico" aria-hidden="true">📖</span>
                    <span><b>Read the in-depth notes<span className="n-sr">: {t.title}</span></b><small>{deep.sections.length} sections with quick checks, cases, traps and flashcards · {deep.minutes} min</small></span>
                    <span className="n-dlgo" aria-hidden="true">→</span>
                  </Link>
                )}
                <div className="n-tbody" id={`${t.id}-body`} dangerouslySetInnerHTML={html(t.html)} />
                {st && <StudyMains s={st} />}
                {st && <StudyQuiz id={t.id} title={t.title} s={st} />}
              </article>
              );
            })}
            {s.extras.map((h, k) => <div key={k} dangerouslySetInnerHTML={html(h)} style={{ display: "contents" }} />)}
            <nav className="n-pager" aria-label="More subjects">
              {prev ? <Link href={`/notes/gs/${prev.id}`}><small>Previous</small>{prev.name}</Link> : <Link href="/notes/gs"><small>Back to</small>Overview</Link>}
              {next ? <Link className="n-next" href={`/notes/gs/${next.id}`}><small>Next</small>{next.name}</Link> : <Link className="n-next" href="/notes/epw"><small>Next</small>EPW current affairs</Link>}
            </nav>
          </div>
        </div>
        <p className="n-note-src" dangerouslySetInnerHTML={html(GS.source)} />
        <p className="n-note-src">{GS_STUDY.source}</p>
      </div>
      <GsEnhancer rootId="nb-gs" />
    </div>
  );
}
