"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { setExam } from "@/app/actions/exam";
import type { ExamId } from "@/lib/content/types";
import { useProgress } from "@/lib/progress/provider";
import { hasSupabase } from "@/lib/supabase/env";

const TABS = [
  { href: "/", label: "Today" },
  { href: "/syllabus", label: "Syllabus" },
  { href: "/practice", label: "Practice" },
  { href: "/mock", label: "Mock tests" },
  { href: "/affairs", label: "Current affairs" },
  { href: "/saved", label: "Saved" },
];

export function Header({ exam }: { exam: ExamId }) {
  const path = usePathname();
  const router = useRouter();
  const [pending, start] = useTransition();
  const { toast, user } = useProgress();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  const choose = (id: ExamId) => {
    if (id === exam) return;
    if (typeof window !== "undefined" && sessionStorage.getItem("gyaan-live-test")) {
      toast("Submit or finish the test first");
      return;
    }
    start(async () => {
      await setExam(id);
      router.refresh();
    });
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
