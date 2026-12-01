"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** Loads three.js only on the client, after first paint, and only when WebGL works. */
export function Hero3D() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    const cv = ref.current;
    if (!cv) return;
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
    const run = () =>
      import("./scene").then(({ createDeskScene }) => {
        if (cancelled) return;
        try {
          stop = createDeskScene(cv, { reducedMotion: prefersReducedMotion() }).stop;
        } catch {
          /* WebGL context lost or blocked: the gradient hero still reads fine */
        }
      });
    const ric = typeof window.requestIdleCallback === "function";
    const idle = ric ? window.requestIdleCallback(run, { timeout: 1200 }) : setTimeout(run, 300);
    return () => {
      cancelled = true;
      if (ric) window.cancelIdleCallback(idle as number);
      else clearTimeout(idle);
      stop?.();
    };
  }, []);
  return <canvas ref={ref} id="orb" aria-hidden="true" />;
}
