"use client";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useProgress } from "@/lib/progress/provider";
import { prefersReducedMotion } from "@/lib/motion";

/** Paper tabs, search across every paper and the revised count for the EPW notes. */
export function EpwBar({ tabs, keys, rootId }: { tabs: { id: string; label: string }[]; keys: string[]; rootId: string }) {
  const { progress } = useProgress();
  const [active, setActive] = useState(tabs[0].id);
  const [q, setQ] = useState("");
  const bar = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const n = keys.filter((k) => progress.done[k]).length;

  const show = useCallback((id: string, push: boolean) => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const panels = [...root.querySelectorAll<HTMLElement>(".n-panel")];
    if (!panels.some((p) => p.id === id)) id = tabs[0].id;
    panels.forEach((p) => { p.hidden = p.id !== id; p.querySelectorAll<HTMLElement>(".n-topic").forEach((t) => (t.hidden = false)); });
    setActive(id);
    if (push && location.hash !== `#${id}`) history.replaceState(history.state, "", `#${id}`);
    root.dispatchEvent(new CustomEvent("epw:panel", { detail: id }));
    const tab = strip.current?.querySelector<HTMLElement>(`#tab-${id}`);
    if (tab && strip.current && strip.current.scrollWidth > strip.current.clientWidth) strip.current.scrollTo({ left: tab.offsetLeft - 24, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [rootId, tabs]);

  useEffect(() => {
    const fromHash = () => { const h = location.hash.slice(1); if (h && tabs.some((t) => t.id === h)) show(h, false); };
    fromHash();
    addEventListener("hashchange", fromHash);
    return () => removeEventListener("hashchange", fromHash);
  }, [show, tabs]);

  useEffect(() => {
    const s = strip.current;
    if (!s) return;
    const f = () => setAtEnd(s.scrollLeft + s.clientWidth >= s.scrollWidth - 4);
    f();
    s.addEventListener("scroll", f, { passive: true });
    addEventListener("resize", f);
    return () => { s.removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);

  const search = (value: string) => {
    setQ(value);
    const root = document.getElementById(rootId);
    if (!root) return;
    const term = value.trim().toLowerCase();
    if (!term) { show(active, false); return; }
    root.querySelectorAll<HTMLElement>(".n-panel").forEach((p) => {
      let any = false;
      p.querySelectorAll<HTMLElement>(".n-topic").forEach((t) => { const hit = (t.textContent ?? "").toLowerCase().includes(term); t.hidden = !hit; any ||= hit; });
      if (p.id === "prelims") p.querySelectorAll<HTMLElement>(".n-flip").forEach((c) => { const hit = (c.textContent ?? "").toLowerCase().includes(term); c.hidden = !hit; any ||= hit; });
      p.hidden = !any || p.id === "test";
    });
  };

  const pick = (id: string) => {
    if (q) { setQ(""); }
    show(id, true);
    bar.current?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const t = tabs[(to + tabs.length) % tabs.length];
    pick(t.id);
    strip.current?.querySelector<HTMLElement>(`#tab-${t.id}`)?.focus();
  };

  const pct = keys.length ? (n / keys.length) * 100 : 0;
  return (
    <nav className="n-bar" aria-label="Syllabus papers" ref={bar}>
      <div className="n-bar-in">
        <div className={`n-tabs${atEnd ? " n-at-end" : ""}`} role="tablist" aria-label="Papers" ref={strip}>
          {tabs.map((t, i) => {
            const on = active === t.id && !q;
            return (
              <button key={t.id} type="button" className="n-tab" role="tab" id={`tab-${t.id}`} aria-controls={t.id} aria-selected={on} tabIndex={active === t.id ? 0 : -1} onClick={() => pick(t.id)} onKeyDown={(e) => onKey(e, i)}>
                {t.label}
              </button>
            );
          })}
        </div>
        <input className="n-search" type="search" placeholder="Search topics, Acts, Articles" aria-label="Search the EPW notes" value={q} onChange={(e) => search(e.target.value)} />
      </div>
      <div className="n-progress" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
      <div className="n-progress-label" role="status">{n} of {keys.length} topics revised</div>
    </nav>
  );
}
