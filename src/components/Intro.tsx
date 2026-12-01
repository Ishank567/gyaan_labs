"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { animate } from "motion";
import { Scene, type SceneName } from "./Art";
import { EASE, prefersReducedMotion } from "@/lib/motion";

const FLAG = "gyaan-onboarded";
const STEPS: [SceneName, string, string][] = [
  ["plan", "Know exactly what to study", "A day-by-day plan built from the official syllabus, with short notes for quick revision."],
  ["test", "Practise like the real exam", "Timed mocks with real marking, negative marks and an OMR-style answer sheet."],
  ["progress", "Watch yourself improve", "Score trends, weak topics and streaks show you what to fix next."],
];

/** First-visit splash and 3-step welcome tour. Returning visitors never see it. */
export function Intro() {
  const [stage, setStage] = useState<"none" | "splash" | "tour">("none");
  const [out, setOut] = useState(false);
  const [i, setI] = useState(0);
  const art = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen = true;
    try { seen = localStorage.getItem(FLAG) === "1"; } catch { /* private mode */ }
    // Reading localStorage must wait until after hydration, so this state is set in an effect on purpose.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!seen) setStage("splash");
  }, []);

  useEffect(() => {
    if (stage !== "splash") return;
    const rm = prefersReducedMotion();
    const t1 = setTimeout(() => setOut(true), rm ? 300 : 1400);
    const t2 = setTimeout(() => { setOut(false); setStage("tour"); }, rm ? 300 : 1850);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [stage]);

  useEffect(() => {
    if (stage !== "tour") return;
    next.current?.focus();
    if (!prefersReducedMotion() && art.current) animate(art.current, { opacity: [0, 1], x: [24, 0] }, { duration: 0.45, ease: EASE });
  }, [stage, i]);

  const close = useCallback(() => {
    try { localStorage.setItem(FLAG, "1"); } catch { /* ignore */ }
    setOut(true);
    setTimeout(() => { setStage("none"); setOut(false); document.getElementById("main")?.focus(); }, prefersReducedMotion() ? 0 : 300);
  }, []);

  if (stage === "splash")
    return (
      <div className={`splash${out ? " out" : ""}`} role="presentation" onClick={() => { setOut(false); setStage("tour"); }}>
        <div className="splash-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-512.png" alt="" width={112} height={112} />
          <div className="splash-wm">Gyaan <em>Labs</em></div>
          <div className="splash-tag">PADHO · SAMJHO · SELECTION PAO</div>
          <div className="splash-bar"><i /></div>
        </div>
      </div>
    );
  if (stage !== "tour") return null;
  const [scene, title, text] = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <div className={`onboard${out ? " out" : ""}`} role="dialog" aria-modal="true" aria-labelledby="ob-title" onKeyDown={(e) => e.key === "Escape" && close()}>
      <div className="ob-card">
        <button type="button" className="linkbtn ob-skip" onClick={close}>Skip</button>
        <div className="ob-art" ref={art}><Scene name={scene} /></div>
        <h2 className="ob-t" id="ob-title">{title}</h2>
        <p className="ob-d">{text}</p>
        <div className="ob-dots" aria-label={`Step ${i + 1} of ${STEPS.length}`} role="img">
          {STEPS.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}
        </div>
        <div className="row actions" style={{ justifyContent: "space-between" }}>
          <button type="button" className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
          <button type="button" ref={next} className="btn primary" onClick={() => (last ? close() : setI(i + 1))}>
            {last ? "Start studying" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
