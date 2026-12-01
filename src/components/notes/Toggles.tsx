"use client";
import { useProgress } from "@/lib/progress/provider";
import { topicKey } from "@/lib/stats";

/** Marks a UPSC syllabus topic as studied. Shares its tick with the syllabus tracker. */
export function StudyToggle({ subject, topic }: { subject: string; topic: string }) {
  const { progress, update, touchDay, toast } = useProgress();
  const k = topicKey("upsc", subject, topic);
  const on = !!progress.done[k];
  return (
    <button
      type="button"
      className="n-act"
      aria-pressed={on}
      onClick={() => {
        update((p) => ({ ...p, done: { ...p.done, [k]: !on } }));
        if (!on) { touchDay(); toast("Marked as studied"); }
      }}
    >
      {on ? "✓ Studied" : "Mark as studied"}
      <span className="sr"> {topic}</span>
    </button>
  );
}

/** "Revised" tick for current-affairs and science notes, saved with the rest of the student's progress. */
export function ReviseToggle({ k, label, title }: { k: string; label?: [string, string]; title: string }) {
  const { progress, update, touchDay } = useProgress();
  const on = !!progress.done[k];
  const [off, yes] = label ?? ["Mark as revised", "✓ Revised"];
  return (
    <button
      type="button"
      className="n-done"
      aria-pressed={on}
      onClick={() => {
        update((p) => ({ ...p, done: { ...p.done, [k]: !on } }));
        if (!on) touchDay();
      }}
    >
      {on ? yes : off}
      <span className="sr"> {title}</span>
    </button>
  );
}

/** "3 of 25 revised" with a bar, for a list of note keys. */
export function RevisedCount({ keys, barClass, textClass }: { keys: string[]; barClass: string; textClass?: string }) {
  const { progress } = useProgress();
  const n = keys.filter((k) => progress.done[k]).length;
  const pct = keys.length ? Math.round((n / keys.length) * 100) : 0;
  return (
    <>
      <span className={textClass}>{n} of {keys.length} revised</span>
      <span className={barClass} role="progressbar" aria-label="Topics revised" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${pct}%` }} />
      </span>
    </>
  );
}
