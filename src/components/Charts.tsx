"use client";
import { useEffect, useRef } from "react";
import anime from "animejs";
import { prefersReducedMotion } from "@/lib/motion";

export function Spark({ points }: { points: number[] }) {
  const W = 320, H = 110, p = 14, max = 100;
  const x = (i: number) => p + (i * (W - 2 * p)) / Math.max(1, points.length - 1);
  const y = (v: number) => H - p - (v / max) * (H - 2 * p);
  const line = points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${H - p} L${x(0)},${H - p} Z`;
  const last = points[points.length - 1] ?? 0;
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scores: ${points.join(", ")} percent`}>
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1={p} x2={W - p} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth="1" />
          <text x={W - p} y={y(v) - 3} textAnchor="end" fontSize="9" fill="var(--muted)">{v}%</text>
        </g>
      ))}
      <path d={area} fill="var(--indigo-soft)" />
      <path className="ln" pathLength={1} d={line} fill="none" stroke="var(--indigo)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(last)} r="4.5" fill="var(--yellow)" stroke="var(--indigo)" strokeWidth="1.5" />
      <text x={x(points.length - 1) - 6} y={y(last) - 8} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--ink)">{last}%</text>
    </svg>
  );
}

/** Score ring plus an anime.js timeline that also pops result pills and grows section bars. */
export function Ring({ pct }: { pct: number }) {
  const ref = useRef<SVGCircleElement>(null);
  const C = 2 * Math.PI * 42;
  const off = C * (1 - Math.max(0, Math.min(100, pct)) / 100);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const tl = anime.timeline({ easing: "easeOutExpo" });
    tl.add({ targets: el, strokeDashoffset: [C, off], duration: 1500 })
      .add({ targets: ".res-pills .pill", scale: [0, 1], opacity: [0, 1], delay: anime.stagger(110), duration: 700, easing: "spring(1,80,10,0)" }, "-=1100")
      .add({ targets: ".sec-row .bar i", width: (t: HTMLElement) => ["0%", t.style.width], delay: anime.stagger(120), duration: 900 }, "-=900");
    return () => tl.pause();
  }, [C, off]);
  return (
    <svg className="ring" width="96" height="96" viewBox="0 0 100 100" role="img" aria-label={`${pct} percent`}>
      <defs>
        <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--yellow)" />
        </linearGradient>
      </defs>
      <circle className="trk" cx="50" cy="50" r="42" />
      <circle ref={ref} className="val" cx="50" cy="50" r="42" strokeOpacity={pct > 0 ? 1 : 0} strokeDasharray={C.toFixed(1)} strokeDashoffset={off.toFixed(1)} />
      <text x="50" y="57" textAnchor="middle" fontSize="22">{pct}%</text>
    </svg>
  );
}

export function confetti() {
  if (prefersReducedMotion()) return;
  const cv = document.createElement("canvas");
  cv.id = "confetti";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const x = cv.getContext("2d");
  if (!x) return cv.remove();
  const W = (cv.width = innerWidth), H = (cv.height = innerHeight);
  const cs = getComputedStyle(document.documentElement);
  const cols = [cs.getPropertyValue("--accent"), cs.getPropertyValue("--yellow"), "#FF9B3D", "#B9A2FF", "#FBEBD3"].map((c) => c.trim());
  const ps = Array.from({ length: 120 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * 80, y: H * 0.35, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 11 - 4,
    s: Math.random() * 6 + 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[Math.floor(Math.random() * cols.length)],
  }));
  const t0 = performance.now();
  const f = (t: number) => {
    x.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
    }
    if (t - t0 < 2200) requestAnimationFrame(f);
    else cv.remove();
  };
  requestAnimationFrame(f);
}
