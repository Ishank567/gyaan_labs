"use client";
import { useEffect, useState } from "react";
import data from "../../../content/verses.json";
import { dayKey } from "@/lib/stats";

interface Verse { id: string; src: string; sa: string; hi: string; en: string; href?: string }
const VERSES = data.verses as Verse[];
const LANG = "gyaan-verse-lang";

/** Same verse for everyone on a given day, rotating through the list. */
export function verseFor(day = dayKey()): Verse {
  const [y, m, d] = day.split("-").map(Number);
  const n = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return VERSES[n % VERSES.length];
}

/** Verse of the day: Sanskrit original with a plain Hindi or English meaning, linked to Dharma Granth. */
export function DailyVerse() {
  const [v, setV] = useState<Verse | null>(null);
  const [lang, setLang] = useState<"hi" | "en">("hi");
  useEffect(() => {
    // The day comes from the device clock, so pick after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setV(verseFor());
    try { if (localStorage.getItem(LANG) === "en") setLang("en"); } catch { /* ignore */ }
  }, []);
  const pick = (l: "hi" | "en") => { setLang(l); try { localStorage.setItem(LANG, l); } catch { /* ignore */ } };
  if (!v) return <div className="card verse" aria-hidden="true" style={{ minHeight: 220 }} />;
  return (
    <figure className="card verse">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <p className="eyebrow">Verse of the day · आज का श्लोक</p>
        <div className="seg" role="group" aria-label="Meaning in">
          <button type="button" aria-pressed={lang === "hi"} onClick={() => pick("hi")} lang="hi">हिन्दी</button>
          <button type="button" aria-pressed={lang === "en"} onClick={() => pick("en")}>English</button>
        </div>
      </div>
      <blockquote className="verse-sa" lang="sa">{v.sa}</blockquote>
      <p className="verse-mean" lang={lang}>{lang === "hi" ? v.hi : v.en}</p>
      <figcaption className="verse-src">
        <span>{v.src}</span>
        {v.href && <a href={v.href} target="_blank" rel="noopener noreferrer">Read on Dharma Granth<span className="sr"> (opens in a new tab)</span></a>}
      </figcaption>
    </figure>
  );
}
