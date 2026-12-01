"use client";
import { useActionState, useTransition } from "react";
import { deleteQuestion, importQuestions, saveAffair, saveQuestion, setQuestionStatus, type ActionState } from "./actions";

const init: ActionState = { ok: false, message: "" };
const Msg = ({ s }: { s: ActionState }) => (s.message ? <p className={`notice ${s.ok ? "good" : "bad"}`} role={s.ok ? "status" : "alert"}>{s.message}</p> : null);

export function QuestionForm() {
  const [state, action, pending] = useActionState(saveQuestion, init);
  return (
    <form action={action} className="form">
      <Msg s={state} />
      <div className="grid2">
        <div className="field"><label htmlFor="qid">ID</label><input id="qid" name="id" className="input" required placeholder="u-polity-101" /></div>
        <div className="field"><label htmlFor="qexam">Exam</label><select id="qexam" name="exam" className="input"><option value="ssc">SSC CGL</option><option value="upsc">UPSC Prelims</option></select></div>
        <div className="field"><label htmlFor="qsub">Subject</label><input id="qsub" name="subject" className="input" required /></div>
        <div className="field"><label htmlFor="qtop">Topic</label><input id="qtop" name="topic" className="input" required /></div>
      </div>
      <div className="field"><label htmlFor="qq">Question</label><textarea id="qq" name="question" className="input" required style={{ fontFamily: "inherit" }} /></div>
      <div className="grid2">
        {["A", "B", "C", "D"].map((l, i) => (
          <div className="field" key={l}><label htmlFor={`qo${i}`}>Option {l}</label><input id={`qo${i}`} name={`o${i}`} className="input" required /></div>
        ))}
      </div>
      <div className="grid2">
        <div className="field"><label htmlFor="qa">Correct option</label><select id="qa" name="answer" className="input">{["A", "B", "C", "D"].map((l, i) => <option key={l} value={i}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="qst">Status</label><select id="qst" name="status" className="input"><option value="review">Needs review</option><option value="published">Published</option></select></div>
      </div>
      <div className="field"><label htmlFor="qe">Explanation</label><textarea id="qe" name="explanation" className="input" style={{ fontFamily: "inherit" }} /></div>
      <div className="field"><label htmlFor="qsrc">Source (book, PYQ year or URL, for fact-checking)</label><input id="qsrc" name="source" className="input" /></div>
      <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save question"}</button>
    </form>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState(importQuestions, init);
  return (
    <form action={action} className="form">
      <Msg s={state} />
      <div className="field">
        <label htmlFor="csv">CSV rows</label>
        <textarea id="csv" name="csv" className="input" required placeholder={'id,exam,subject,topic,question,A,B,C,D,answer,explanation\nu-eco-201,upsc,Economy,Inflation,"Which index…",WPI,CPI,GDP deflator,IIP,B,"CPI is used for…"'} />
      </div>
      <div className="field"><label htmlFor="ist">Import as</label><select id="ist" name="status" className="input"><option value="review">Needs review</option><option value="published">Published</option></select></div>
      <button className="btn primary" disabled={pending}>{pending ? "Importing…" : "Import questions"}</button>
    </form>
  );
}

export function AffairForm() {
  const [state, action, pending] = useActionState(saveAffair, init);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="form">
      <Msg s={state} />
      <div className="grid2">
        <div className="field"><label htmlFor="acat">Category</label><input id="acat" name="category" className="input" required placeholder="Economy" /></div>
        <div className="field"><label htmlFor="adate">Date</label><input id="adate" name="publishedOn" type="date" className="input" defaultValue={today} required /></div>
      </div>
      <div className="field"><label htmlFor="atitle">Title</label><input id="atitle" name="title" className="input" required /></div>
      <div className="field"><label htmlFor="abody">Explainer (write it in your own words)</label><textarea id="abody" name="body" className="input" required style={{ fontFamily: "inherit" }} /></div>
      <div className="field"><label htmlFor="asrc">Official source URL (PIB, ministry, RBI…)</label><input id="asrc" name="source" type="url" className="input" /></div>
      <div className="field"><label htmlFor="acq">Check question</label><input id="acq" name="cq" className="input" required /></div>
      <div className="grid2">
        {["A", "B", "C", "D"].map((l, i) => (
          <div className="field" key={l}><label htmlFor={`aco${i}`}>Option {l}{i > 1 ? " (optional)" : ""}</label><input id={`aco${i}`} name={`co${i}`} className="input" required={i < 2} /></div>
        ))}
      </div>
      <div className="grid2">
        <div className="field"><label htmlFor="aca">Correct option</label><select id="aca" name="ca" className="input">{["A", "B", "C", "D"].map((l, i) => <option key={l} value={i}>{l}</option>)}</select></div>
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 600, fontSize: "var(--t-sm)" }}>Show for</legend>
          <div className="row">
            <label className="row" style={{ gap: 6, minHeight: 44 }}><input type="checkbox" name="exams" value="ssc" defaultChecked /> SSC</label>
            <label className="row" style={{ gap: 6, minHeight: 44 }}><input type="checkbox" name="exams" value="upsc" defaultChecked /> UPSC</label>
          </div>
        </fieldset>
      </div>
      <label className="row" style={{ gap: 6, minHeight: 44 }}><input type="checkbox" name="published" /> Publish now</label>
      <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save explainer"}</button>
    </form>
  );
}

export function QuestionRowActions({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="row" style={{ gap: 4 }}>
      {status !== "published" ? (
        <button type="button" className="linkbtn" disabled={pending} onClick={() => start(() => setQuestionStatus(id, "published"))}>Publish</button>
      ) : (
        <button type="button" className="linkbtn" disabled={pending} onClick={() => start(() => setQuestionStatus(id, "review"))}>Unpublish</button>
      )}
      <button type="button" className="linkbtn" style={{ color: "var(--bad)" }} disabled={pending}
        onClick={() => { if (window.confirm(`Delete ${id}? This cannot be undone.`)) start(() => deleteQuestion(id)); }}>Delete</button>
    </div>
  );
}
