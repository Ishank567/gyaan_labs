"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { animate } from "motion";
import type { ExamId } from "@/lib/content/types";
import { useExam } from "@/lib/exam/context";
import { useProgress } from "@/lib/progress/provider";
import { hasSupabase } from "@/lib/supabase/env";
import { EASE, prefersReducedMotion } from "@/lib/motion";
import { Icon, type IconName } from "./Icons";
import { haptic, hapticsOn, setHapticsOn } from "@/lib/haptics";

type Tab = { href: string; label: string; short?: string; icon: IconName };
const TABS: Tab[] = [
  { href: "/", label: "Today", icon: "today" },
  { href: "/syllabus", label: "Syllabus", icon: "syllabus" },
  { href: "/notes", label: "Notes", icon: "notes" },
  { href: "/practice", label: "Practice", icon: "practice" },
  { href: "/mock", label: "Mock tests", short: "Mocks", icon: "mock" },
  { href: "/affairs", label: "Current affairs", icon: "affairs" },
  { href: "/saved", label: "Saved", icon: "saved" },
];
/* Phones get a thumb-reach dock with the four daily destinations; the rest live in the "More" sheet. */
const DOCK = ["/", "/notes", "/practice", "/mock"];
const MORE: Tab[] = [
  { href: "/progress", label: "Your progress", icon: "chart" },
  { href: "/daily", label: "Daily quiz", icon: "quiz" },
  { href: "/revise", label: "Revise mistakes", icon: "review" },
  ...TABS.filter((t) => !DOCK.includes(t.href)),
  { href: "/search", label: "Search", icon: "search" },
];

export function Header() {
  const path = usePathname();
  const { exam, setExam, pending } = useExam();
  const { toast, user } = useProgress();
  const [sheet, setSheet] = useState(false);
  const [buzz, setBuzz] = useState(true);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setBuzz(hapticsOn()), [sheet]);
  const toggleBuzz = () => { const on = !buzz; setHapticsOn(on); setBuzz(on); if (on) haptic("success"); };
  const dlg = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const moreActive = MORE.some((t) => active(t.href)) || path.startsWith("/account") || path.startsWith("/about");

  const choose = (id: ExamId) => {
    if (id === exam) return;
    if (typeof window !== "undefined" && sessionStorage.getItem("gyaan-live-test")) {
      toast("Submit or finish the test first");
      return;
    }
    setExam(id);
  };

  // Native <dialog> gives focus trapping, Escape to close and an inert page for free.
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (sheet && !d.open) {
      d.showModal();
      if (!prefersReducedMotion() && panel.current) animate(panel.current, { y: ["100%", "0%"] }, { type: "spring", stiffness: 420, damping: 38 });
    } else if (!sheet && d.open) {
      const p = panel.current;
      if (p && !prefersReducedMotion()) animate(p, { y: ["0%", "100%"] }, { duration: 0.22, ease: EASE }).then(() => d.close());
      else d.close();
    }
  }, [sheet]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setSheet(false), [path]);

  return (
    <>
      <header className="top">
        <div className="wrap topbar">
          <Link href="/" className="brand" aria-label="Gyaan Labs home">
            <Image src="/icons/apple-touch-icon.png" alt="" width={36} height={36} priority />
            <span className="wm">
              Gyaan <em>Labs</em>
            </span>
          </Link>
          <nav className="pillnav" aria-label="Sections">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined}>
                {t.label}
              </Link>
            ))}
          </nav>
          <div className="top-actions">
            <Link className="icon-btn search-btn" href="/search" aria-label="Search" aria-current={active("/search") ? "page" : undefined}>
              <Icon name="search" size={20} />
            </Link>
            <div className="exam-switch" role="group" aria-label="Choose exam" aria-busy={pending}>
              <button type="button" aria-pressed={exam === "ssc"} onClick={() => choose("ssc")}>
                <span className="lg">SSC CGL</span><span className="sm" aria-hidden="true">SSC</span>
              </button>
              <button type="button" aria-pressed={exam === "upsc"} onClick={() => choose("upsc")}>
                <span className="lg">UPSC Prelims</span><span className="sm" aria-hidden="true">UPSC</span>
              </button>
            </div>
            {hasSupabase && (
              <Link className="avatar-btn" href={user ? "/account" : "/login"} aria-label={user ? "Your account" : "Sign in"}>
                {user ? (user.email?.[0] ?? "U").toUpperCase() : <Icon name="user" size={20} />}
              </Link>
            )}
          </div>
        </div>
      </header>

      <nav className="dock" aria-label="Sections">
        {TABS.filter((t) => DOCK.includes(t.href)).map((t) => {
          const on = active(t.href);
          return (
            <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}>
              <span className="dk-ic"><Icon name={t.icon} /></span>
              <span className="dk-l">{t.short ?? t.label}</span>
            </Link>
          );
        })}
        <button type="button" className={moreActive ? "on" : undefined} aria-haspopup="dialog" aria-expanded={sheet} onClick={() => setSheet(true)}>
          <span className="dk-ic"><Icon name="more" /></span>
          <span className="dk-l">More</span>
        </button>
      </nav>

      <dialog ref={dlg} className="sheet" aria-labelledby="sheet-t" onClose={() => setSheet(false)} onClick={(e) => e.target === e.currentTarget && setSheet(false)}>
        <div className="sheet-panel" ref={panel}>
          <div className="sheet-grab" aria-hidden="true" />
          <div className="sheet-head">
            <h2 id="sheet-t">More</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => setSheet(false)}><Icon name="close" size={20} /></button>
          </div>
          <ul className="list">
            {MORE.map((t) => (
              <li key={t.href}>
                <Link href={t.href} aria-current={active(t.href) ? "page" : undefined}>
                  <span className="li-ic"><Icon name={t.icon} size={22} /></span>
                  <span className="li-t">{t.label}</span>
                  <Icon name="chevron" size={18} className="li-chev" />
                </Link>
              </li>
            ))}
            {hasSupabase && (
              <li>
                <Link href={user ? "/account" : "/login"}>
                  <span className="li-ic"><Icon name="user" size={22} /></span>
                  <span className="li-t">{user ? "Account" : "Sign in"}</span>
                  <Icon name="chevron" size={18} className="li-chev" />
                </Link>
              </li>
            )}
            <li>
              <Link href="/about">
                <span className="li-ic"><Icon name="info" size={22} /></span>
                <span className="li-t">About Gyaan Labs</span>
                <Icon name="chevron" size={18} className="li-chev" />
              </Link>
            </li>
          </ul>
          <h3 className="sheet-sub">Settings</h3>
          <ul className="list">
            <li>
              <button type="button" className="li li-btn" role="switch" aria-checked={buzz} onClick={toggleBuzz}>
                <span className="li-ic"><Icon name="vibrate" size={22} /></span>
                <span className="li-t">Vibration feedback<small>A light buzz on taps, right and wrong answers and timer warnings</small></span>
                <span className="switch" aria-hidden="true"><i /></span>
              </button>
            </li>
          </ul>
        </div>
      </dialog>
    </>
  );
}
