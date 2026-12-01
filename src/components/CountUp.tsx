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
    const a = anime({ targets: o, v: to, duration: 1100, easing: "easeOutExpo", update: () => { el.textContent = o.v.toFixed(decimals) + suffix; } });
    return () => a.pause();
  }, [to, decimals, suffix]);
  return <span ref={ref}>{to.toFixed(decimals) + suffix}</span>;
}
