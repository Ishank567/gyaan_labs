"use client";
import { useEffect, useRef } from "react";

/**
 * Reading progress for a full-notes page: a thin bar at the top that fills as you scroll, and the
 * "On this page" link for the section you are reading is marked with aria-current.
 */
export function DeepProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = bar.current?.closest<HTMLElement>(".nb-gs");
    if (!root) return;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const main = root.querySelector<HTMLElement>(".n-dmain");
      if (!main || !bar.current) return;
      const r = main.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    const links = new Map<string, HTMLAnchorElement[]>();
    root.querySelectorAll<HTMLAnchorElement>(".n-dtoc a[href^='#'], .n-dtocm a[href^='#']").forEach((a) => {
      const id = a.hash.slice(1);
      links.set(id, [...(links.get(id) ?? []), a]);
    });
    const seen = new Set<string>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id)));
      const first = [...links.keys()].find((id) => seen.has(id));
      if (!first) return;
      links.forEach((as, id) => as.forEach((a) => (id === first ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"))));
    }, { rootMargin: "-20% 0px -60% 0px" });
    links.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);
  return <div className="n-dprog" aria-hidden="true"><div ref={bar} /></div>;
}
