"use client";
import { useEffect, useRef } from "react";
import anime from "animejs";
import { prefersReducedMotion } from "@/lib/motion";

export function CountUp({ to, decimals = 0, suffix = "" }: { to: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !to || prefersReducedMotion()) return;
    const o = { v: 0 };
    const a = anime({ targets: o, v: to, duration: 1100, easing: "easeOutExpo", update: () => { el.textContent = o.v.toFixed(decimals); } });
    return () => a.pause();
  }, [to, decimals, suffix]);
  // The suffix (e.g. "%") is set in the UI font: Doto's "%" reads like an X.
  return <><span ref={ref}>{to.toFixed(decimals)}</span>{suffix && <small className="cu-suf">{suffix}</small>}</>;
}
