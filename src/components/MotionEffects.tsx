"use client";
import { useEffect } from "react";
import { animate } from "motion";
import { prefersReducedMotion } from "@/lib/motion";
import { haptic } from "@/lib/haptics";

/** Global tap feedback on buttons and answer options: a light haptic tick, plus a press animation unless motion is reduced. */
export function MotionEffects() {
  useEffect(() => {
    const still = prefersReducedMotion();
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      const nav = t?.closest<HTMLElement>(".dock a,.dock button,.pillnav a,.list a,.chip,.exam-switch button,.seg button,input[type=checkbox]");
      const el = t?.closest<HTMLElement>(".btn,.opt,.chip,.save-btn,.omr button,.exam-switch button");
      if ((el ?? nav) && !((el ?? nav) as HTMLButtonElement).disabled) haptic(nav ? "select" : "tap");
      if (still || !el || (el as HTMLButtonElement).disabled) return;
      animate(el, { scale: [1, 0.94, 1] }, { duration: 0.28, ease: "easeOut" });
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
  return null;
}
