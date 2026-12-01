"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { dayKey, dueReviews } from "@/lib/stats";

export interface ReviewItem { k: string; title: string; subject: string; href: string }

/**
 * Topics due for spaced review, from guided study ratings. Shown on the notes home and the GS overview.
 * Renders after hydration only, because the schedule lives on the device (or the student's account).
 */
export function ReviewQueue({ items }: { items: ReviewItem[] }) {
  const { progress } = useProgress();
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 0); return () => clearTimeout(t); }, []);
  const review = progress.review ?? {};
  const byKey = new Map(items.map((i) => [i.k, i]));
  const due = ready ? dueReviews(review).map((k) => byKey.get(k)).filter((x): x is ReviewItem => !!x) : [];
  const today = dayKey();
  const later = ready ? Object.entries(review).filter(([k, r]) => r.due > today && byKey.has(k)).length : 0;

  return (
    <section className="nh-review" aria-labelledby="nh-rv">
      <div className="nh-rvhead">
        <h2 id="nh-rv">Due for review</h2>
        {ready && <span className="nh-rvcount">{due.length ? `${due.length} today` : "All caught up"}{later ? ` · ${later} coming up` : ""}</span>}
      </div>
      {due.length > 0 ? (
        <ol className="nh-rvlist">
          {due.slice(0, 8).map((d) => (
            <li key={d.k}><Link href={d.href}><small>{d.subject}</small>{d.title}</Link></li>
          ))}
        </ol>
      ) : (
        <p className="nh-rvempty">
          Open any GS topic and press <b>Start</b> on <b>Guided study</b>. You warm up with two questions, read, recall the key points from memory and rate yourself.
          Each topic then comes back here after 1, 3, 7, 16, 35 and 75 days, sooner if you found it hard.
        </p>
      )}
    </section>
  );
}
