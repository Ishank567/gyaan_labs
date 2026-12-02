"use client";
import { useEffect, useId, useState } from "react";
import type { Exam } from "@/lib/content/types";
import { dayKey } from "@/lib/stats";
import { useProgress } from "@/lib/progress/provider";
import { Icon } from "@/components/Icons";

const key = (exam: string) => `gyaan-exam-date-${exam}`;
const DAY = 86400000;

/** Days to the student's exam (a date they set, kept on this device) above this week's study strip. */
export function ExamCountdown({ exam }: { exam: Exam }) {
  const { progress } = useProgress();
  const [date, setDate] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [mounted, setMounted] = useState(false);
  const id = useId();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    try { setDate(localStorage.getItem(key(exam.id))); } catch { /* ignore */ }
  }, [exam.id]);
  const save = (v: string) => {
    setEditing(false);
    setDate(v || null);
    try { if (v) localStorage.setItem(key(exam.id), v); else localStorage.removeItem(key(exam.id)); } catch { /* ignore */ }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = date ? Math.round((new Date(`${date}T00:00:00`).getTime() - today.getTime()) / DAY) : null;
  // Monday-first week strip
  const start = new Date(today);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const studied = new Set(progress.days);
  const week = Array.from({ length: 7 }, (_, k) => {
    const d = new Date(start);
    d.setDate(start.getDate() + k);
    const kk = dayKey(d);
    return { kk, n: d.getDate(), w: d.toLocaleDateString("en-IN", { weekday: "narrow" }), long: d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }), on: studied.has(kk), today: kk === dayKey(today), future: d > today };
  });

  return (
    <section className="card countdown" aria-label="Exam countdown and this week">
      <div className="cd-top">
        {!mounted ? <div style={{ height: 56 }} /> : editing || days === null ? (
          <div className="cd-set">
            <label htmlFor={id} className="w-lab">{days === null && !editing ? `When is your ${exam.name} exam?` : "Exam date"}</label>
            <div className="row" style={{ gap: 8 }}>
              <span className="cd-pick">
                <Icon name="calendar" size={18} />
                <span aria-hidden="true">{date ? "Change date" : "Pick a date"}</span>
                <input id={id} type="date" defaultValue={date ?? ""} min={dayKey(today)} onChange={(e) => e.target.value && save(e.target.value)} onClick={(e) => { try { (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); } catch { /* not supported */ } }} />
              </span>
              {date && <button type="button" className="btn ghost" onClick={() => setEditing(false)}>Cancel</button>}
            </div>
          </div>
        ) : (
          <>
            <div>
              <div className="dot-num cd-num" aria-hidden="true">{Math.max(0, days)}</div>
              <p className="w-lab" style={{ marginTop: 6 }}>
                {days > 0 ? `day${days === 1 ? "" : "s"} to ${exam.name}` : days === 0 ? `${exam.name} is today. All the best!` : `${exam.name} date has passed`}
                <span className="sr">{days > 0 ? `${days} days to ${exam.name}` : ""}</span>
              </p>
            </div>
            <button type="button" className="icon-btn" aria-label="Change exam date" onClick={() => setEditing(true)}><Icon name="calendar" size={20} /></button>
          </>
        )}
      </div>
      <ol className="weekstrip" aria-label="This week">
        {week.map((d) => (
          <li key={d.kk} className={`${d.on ? "on" : ""}${d.today ? " today" : ""}${d.future ? " future" : ""}`} aria-label={`${d.long}: ${d.on ? "studied" : d.future ? "upcoming" : "not studied"}`}>
            <span aria-hidden="true">{d.w}</span>
            <b aria-hidden="true">{d.n}</b>
            <i aria-hidden="true" />
          </li>
        ))}
      </ol>
    </section>
  );
}
