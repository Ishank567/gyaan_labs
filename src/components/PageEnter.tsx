"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { animate, stagger } from "motion";
import { EASE, prefersReducedMotion } from "@/lib/motion";

/**
 * Wraps each screen: staggers its sections in with Motion, then moves focus to the
 * screen heading so keyboard and screen reader users land on the new content.
 */
export function PageEnter({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const first = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!first.current) {
      const h = el.querySelector<HTMLElement>("h1, h2");
      if (h) {
        h.setAttribute("tabindex", "-1");
        h.focus({ preventScroll: true });
      }
    }
    first.current = false;
    if (prefersReducedMotion()) return;
    const kids = [...el.children] as HTMLElement[];
    const a = animate(kids, { opacity: [0, 1], y: [18, 0] }, { duration: 0.55, delay: stagger(0.06), ease: EASE });
    const tiles = el.querySelectorAll<HTMLElement>(".bento>*,.grid3>*,.mocklist>*");
    const b = tiles.length ? animate([...tiles], { opacity: [0, 1], scale: [0.94, 1] }, { duration: 0.5, delay: stagger(0.07, { startDelay: 0.15 }), ease: EASE }) : null;
    el.classList.add("enter", "motion");
    return () => {
      a.stop();
      b?.stop();
    };
  }, [path]);

  return (
    <div ref={ref} style={{ display: "grid", gap: "var(--s4)" }}>
      {children}
    </div>
  );
}
