"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";

const KEY = "gyaan-continue";
const TTL = 3 * 864e5;
const HUBS = new Set(["/", "/notes", "/syllabus", "/mock", "/saved", "/progress"]);
interface Spot { href: string; title: string; kind: "notes" | "practice"; at: number }

const norm = (p: string) => (p.length > 1 ? p.replace(/\/$/, "") : p);
function read(): Spot | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Spot | null;
    return s && Date.now() - s.at < TTL ? s : null;
  } catch { return null; }
}

/**
 * "Continue" glass pill: remembers the last notes page or practice set and offers it again on the
 * hub screens, floating just above the tab bar (bottom-right on desktop). Dismissible; expires after 3 days.
 */
export function ContinuePill() {
  const path = norm(usePathname() ?? "/");
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(() => {
    const kind = path.startsWith("/notes/") ? "notes" : path === "/practice" ? "practice" : null;
    if (kind) {
      // Wait for the page heading to render, then remember where the student is.
      const t = setTimeout(() => {
        const h1 = document.querySelector("main h1")?.textContent?.trim() ?? "";
        const topic = new URLSearchParams(location.search).get("topic") ?? new URLSearchParams(location.search).get("subject");
        const title = kind === "practice" ? (topic ? `Practice: ${topic}` : "Practice") : h1 || "Your notes";
        try { localStorage.setItem(KEY, JSON.stringify({ href: path + location.search, title: title.slice(0, 60), kind, at: Date.now() } satisfies Spot)); } catch { /* storage off */ }
      }, 800);
      // localStorage only exists after hydration, so the pill is decided in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSpot(null);
      return () => clearTimeout(t);
    }
    setSpot(HUBS.has(path) ? read() : null);
  }, [path]);

  useEffect(() => {
    if (spot) document.body.dataset.cont = "";
    else delete document.body.dataset.cont;
    return () => { delete document.body.dataset.cont; };
  }, [spot]);

  if (!spot) return null;
  const dismiss = () => {
    try { localStorage.removeItem(KEY); } catch { /* storage off */ }
    setSpot(null);
  };
  return (
    <aside className="cont-pill" aria-label="Pick up where you left off">
      <Link href={spot.href} className="cont-go">
        <span className="cont-ic"><Icon name={spot.kind === "notes" ? "notes" : "practice"} size={20} /></span>
        <span className="cont-t"><small>Continue</small>{spot.title}</span>
        <Icon name="play" size={16} className="cont-play" />
      </Link>
      <button type="button" className="cont-x" onClick={dismiss} aria-label="Dismiss continue">
        <Icon name="close" size={16} />
      </button>
    </aside>
  );
}
