"use client";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";

type Filter = "all" | "p" | "m";
const FILTERS: [Filter, string][] = [["all", "All"], ["p", "Prelims"], ["m", "GS3 Mains"]];

/** Paper filter, search, revised count and the motion switch for the science notes. */
export function SciTools({ keys, rootId }: { keys: string[]; rootId: string }) {
  const { progress } = useProgress();
  const [f, setF] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [paused, setPaused] = useState(false);
  const n = keys.filter((k) => progress.done[k]).length;
  const pct = keys.length ? Math.round((n / keys.length) * 100) : 0;

  const apply = (filter: Filter, term: string) => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const t = term.trim().toLowerCase();
    let shown = 0;
    root.querySelectorAll<HTMLElement>(".n-topic").forEach((a) => {
      /* Search the notes text, not the labels inside the diagram */
      const text = (a.firstElementChild?.textContent ?? "").toLowerCase();
      const ok = (filter === "all" || (a.dataset.tags ?? "").includes(filter)) && (!t || text.includes(t));
      a.hidden = !ok;
      if (ok) shown++;
    });
    root.querySelectorAll<HTMLElement>("section.n-unit").forEach((s) => { if (s.id !== "revise") s.hidden = !s.querySelector(".n-topic:not([hidden])"); });
    const none = root.querySelector<HTMLElement>("#sci-none");
    if (none) none.hidden = shown > 0;
  };

  const pause = () => {
    const p = !paused;
    setPaused(p);
    const root = document.getElementById(rootId);
    if (!root) return;
    root.querySelector(".n-doc")?.classList.toggle("n-anim-paused", p);
    if (p) root.dataset.paused = "1"; else delete root.dataset.paused;
  };

  return (
    <div className="n-tools">
      <div className="n-seg" role="group" aria-label="Filter by paper">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={f === id} onClick={() => { setF(id); apply(id, q); }}>{label}</button>
        ))}
      </div>
      <input id="sci-q" type="search" placeholder="Search a topic, e.g. CRISPR, El Niño, PFBR" aria-label="Search the science notes" value={q} onChange={(e) => { setQ(e.target.value); apply(f, e.target.value); }} />
      <div className="n-prog">
        <span>{n} of {keys.length} revised</span>
        <div className="n-bar" role="progressbar" aria-label="Topics revised" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="n-seg" role="group" aria-label="Animation">
        <button type="button" aria-pressed={paused} onClick={pause}>Pause motion</button>
      </div>
    </div>
  );
}
