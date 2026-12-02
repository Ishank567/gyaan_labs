"use client";
import { useEffect } from "react";
import { animate } from "motion";
import { prefersReducedMotion } from "@/lib/motion";

/** Global tap feedback on buttons and answer options. */
export function MotionEffects() {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(".btn,.opt,.chip,.save-btn,.omr button,.exam-switch button");
      if (!el || (el as HTMLButtonElement).disabled) return;
      animate(el, { scale: [1, 0.94, 1] }, { duration: 0.28, ease: "easeOut" });
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}
