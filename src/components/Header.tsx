"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { ExamId } from "@/lib/content/types";
import { useExam } from "@/lib/exam/context";
import { useProgress } from "@/lib/progress/provider";
import { hasSupabase } from "@/lib/supabase/env";

const TABS = [
  { href: "/", label: "Today" },
  { href: "/syllabus", label: "Syllabus" },
  { href: "/notes", label: "Notes" },
  { href: "/practice", label: "Practice" },
  { href: "/mock", label: "Mock tests" },
  { href: "/affairs", label: "Current affairs" },
  { href: "/saved", label: "Saved" },
];

export function Header() {
  const path = usePathname();
  const { exam, setExam, pending } = useExam();
  const { toast, user } = useProgress();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  const choose = (id: ExamId) => {
    if (id === exam) return;
    if (typeof window !== "undefined" && sessionStorage.getItem("gyaan-live-test")) {
      toast("Submit or finish the test first");
      return;
    }
    setExam(id);
  };

  return (
    <header className="top">
      <div className="wrap">
        <div className="topbar">
          <Link href="/" className="brand" style={{ textDecoration: "none" }} aria-label="Gyaan Labs home">
            <Image src="/icons/apple-touch-icon.png" alt="" width={38} height={38} priority />
            <span className="wm">
              Gyaan <em>Labs</em>
            </span>
          </Link>
          <div className="top-actions">
            <Link className="avatar-btn search-btn" href="/search" aria-label="Search" aria-current={active("/search") ? "page" : undefined}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </Link>
            <div className="exam-switch" role="group" aria-label="Choose exam" aria-busy={pending}>
              <button type="button" aria-pressed={exam === "ssc"} onClick={() => choose("ssc")}>
                SSC CGL
              </button>
              <button type="button" aria-pressed={exam === "upsc"} onClick={() => choose("upsc")}>
                UPSC Prelims
              </button>
            </div>
            {hasSupabase && (
              <Link className="avatar-btn" href={user ? "/account" : "/login"} aria-label={user ? "Your account" : "Sign in"}>
                {user ? (user.email?.[0] ?? "U").toUpperCase() : "Sign in"}
              </Link>
            )}
          </div>
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined}>
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
