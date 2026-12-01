"use client";
import { useEffect, useSyncExternalStore } from "react";

type Size = "s" | "m" | "l";
const SIZES: Size[] = ["s", "m", "l"];
const MODE_KEY = "gyaan.notes.revise";
const SIZE_KEY = "gyaan.notes.size";

/* Saved reading choices live in localStorage. A private window can block it, so every access is guarded
   and a session-only copy keeps the choice for this visit. */
const mem = new Map<string, string>();
const listeners = new Set<() => void>();
const read = (k: string) => { try { return localStorage.getItem(k) ?? mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } };
const write = (k: string, v: string) => {
  mem.set(k, v);
  try { localStorage.setItem(k, v); } catch { /* session-only */ }
  listeners.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener("storage", f);
  return () => { listeners.delete(f); removeEventListener("storage", f); };
};
const usePref = (k: string, fallback: string) => useSyncExternalStore(subscribe, () => read(k) ?? fallback, () => fallback);

/**
 * Reading controls shared by the three note sets. "Quick revision" hides the long explanations and
 * diagrams and keeps what you revise from the night before (recap, traps, hooks, quizzes). Text size
 * scales the topic cards. Both choices are remembered on this device and work offline.
 */
export function ReadingTools({ rootId, revNote }: { rootId: string; revNote: string }) {
  const rev = usePref(MODE_KEY, "0") === "1";
  const saved = usePref(SIZE_KEY, "m") as Size;
  const size: Size = SIZES.includes(saved) ? saved : "m";

  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    if (rev) root.dataset.rev = "1"; else delete root.dataset.rev;
    root.dataset.size = size;
    return () => { delete root.dataset.rev; delete root.dataset.size; };
  }, [rev, size, rootId]);

  const step = (d: number) => write(SIZE_KEY, SIZES[Math.min(SIZES.length - 1, Math.max(0, SIZES.indexOf(size) + d))]);

  return (
    <div className="n-rtools">
      <div className="n-rseg" role="group" aria-label="Reading mode">
        <button type="button" aria-pressed={!rev} onClick={() => write(MODE_KEY, "0")}>Full notes</button>
        <button type="button" aria-pressed={rev} onClick={() => write(MODE_KEY, "1")}>Quick revision</button>
      </div>
      <div className="n-rseg" role="group" aria-label="Text size">
        <button type="button" onClick={() => step(-1)} disabled={size === "s"} aria-label="Smaller text">A<small aria-hidden="true">−</small></button>
        <button type="button" onClick={() => step(1)} disabled={size === "l"} aria-label="Larger text">A<small aria-hidden="true">+</small></button>
      </div>
      <p className="n-rnote" role="status">{rev ? revNote : ""}</p>
    </div>
  );
}
