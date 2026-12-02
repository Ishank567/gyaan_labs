"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useProgress } from "@/lib/progress/provider";
import { DAILY_SIZE, dueQuestions, quizKey, quizStreak } from "@/lib/stats";
import { readPref, syncReminders } from "@/lib/reminders";
import type { ExamId } from "@/lib/content/types";
import "@/styles/study.css";

/** Home screen row: today's quiz and mistakes due for revision. Also refreshes the week of reminders once per visit. */
export function TodayCards({ exam, questionIds }: { exam: ExamId; questionIds: string[] }) {
  const { progress, ready } = useProgress();
  const done = progress.quiz[quizKey(exam)];
  const st = quizStreak(progress.quiz, exam);
  const ids = new Set(questionIds);
  const due = dueQuestions(progress.review).filter((id) => ids.has(id)).length;
  const synced = useRef(false);

  useEffect(() => {
    if (!ready || synced.current) return;
    synced.current = true;
    const pref = readPref();
    if (pref.on) syncReminders(pref, done !== undefined, st).catch(() => {});
  }, [ready, done, st]);

  return (
    <div className="grid2 st-today">
      <Link className="card st-tile" href="/daily">
        <span className="eyebrow">Daily quiz{st ? ` · ${st}-day streak` : ""}</span>
        <b className="h3">{!ready ? "Today's 10" : done !== undefined ? `Done today: ${done}/${DAILY_SIZE}` : "Today's 10 questions are ready"}</b>
        <span className="muted">{done !== undefined ? "A new quiz unlocks tomorrow." : "About five minutes. Mixed subjects."}</span>
      </Link>
      <Link className="card st-tile" href="/revise">
        <span className="eyebrow">Revise mistakes</span>
        <b className="h3">{!ready ? "Spaced revision" : due ? `${due} question${due > 1 ? "s" : ""} due today` : "Nothing due today"}</b>
        <span className="muted">Missed questions return after 1, 3 and 7 days.</span>
      </Link>
    </div>
  );
}
