"use client";
import anime from "animejs";
import { animate, inView } from "motion";
import { prefersReducedMotion } from "@/lib/motion";

/* Shared motion helpers for the notes screens. Everything is progressive: content is fully
   visible without JavaScript, and nothing moves when the student asks for reduced motion. */

export { anime };
export const reduced = prefersReducedMotion;
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

type Cleanup = () => void;

/** Keeps --app-hdr in step with the app header, so sticky notes bars sit just below it. */
export function trackHeader(): Cleanup {
  const h = document.querySelector<HTMLElement>("header.top");
  if (!h) return () => {};
  const set = () => document.documentElement.style.setProperty("--app-hdr", `${Math.round(h.getBoundingClientRect().height)}px`);
  set();
  const ro = new ResizeObserver(set);
  ro.observe(h);
  return () => ro.disconnect();
}

/** Lets keyboard users scroll wide diagrams and tables: any that overflow get a tab stop and a name. */
export function focusScrollers(root: HTMLElement, sel: string): Cleanup {
  const els = $$(sel, root);
  if (!els.length) return () => {};
  const set = () => els.forEach((el) => {
    const wide = el.scrollWidth > el.clientWidth + 1;
    if (wide && !el.dataset.scroller && !el.hasAttribute("tabindex")) {
      const cap = el.closest(".n-vis")?.querySelector(".n-cap")?.textContent?.trim();
      el.tabIndex = 0;
      el.setAttribute("role", "region");
      el.setAttribute("aria-label", cap ? `${cap}, scrolls sideways` : "Wide content, scrolls sideways");
      el.dataset.scroller = "1";
    } else if (!wide && el.dataset.scroller) {
      for (const a of ["tabindex", "role", "aria-label", "data-scroller"]) el.removeAttribute(a);
    }
  });
  set();
  const ro = new ResizeObserver(set);
  els.forEach((e) => ro.observe(e));
  return () => ro.disconnect();
}

/** Runs fn once when el scrolls into view. */
export function onView(el: Element, fn: (el: Element) => void, amount = 0.15): Cleanup {
  const stop = inView(el, () => { fn(el); }, { margin: "0px 0px -10% 0px", amount });
  return () => stop();
}

/** Fades and lifts elements in as they scroll into view, staggered within each group. */
export function reveal(els: HTMLElement[], groupOf?: (el: HTMLElement) => Element | null): Cleanup {
  if (reduced()) return () => {};
  const idx = new Map<HTMLElement, number>();
  if (groupOf) {
    const counts = new Map<Element, number>();
    for (const el of els) {
      const g = groupOf(el);
      if (!g) continue;
      const n = counts.get(g) ?? 0;
      idx.set(el, n);
      counts.set(g, n + 1);
    }
  }
  const stops: Cleanup[] = [];
  for (const el of els) {
    el.style.opacity = "0";
    /* Any visible pixel starts it: topics can be taller than the screen */
    stops.push(onView(el, () => {
      const d = Math.min(idx.get(el) ?? 0, 10) * 0.06;
      animate(el, { opacity: [0, 1], transform: ["translateY(22px)", "translateY(0px)"] }, { duration: 0.7, delay: d, ease: [0.2, 0.7, 0.2, 1] }).then(() => {
        el.style.transform = "";
        el.style.opacity = "";
      });
    }, 0));
  }
  return () => {
    stops.forEach((s) => s());
    els.forEach((el) => { el.style.opacity = ""; el.style.transform = ""; });
  };
}

/** A short burst of brand-coloured confetti inside a box (used when a quiz is all right). */
export function burst(box: HTMLElement) {
  if (reduced()) return;
  const cols = ["#7C4DFF", "#FF9B3D", "#E8506B", "#4CC17E", "#FFB547"];
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit";
  box.style.position = "relative";
  box.appendChild(layer);
  for (let i = 0; i < 28; i++) {
    const d = document.createElement("i");
    d.style.cssText = `position:absolute;left:50%;bottom:20px;width:8px;height:12px;border-radius:2px;background:${cols[i % 5]}`;
    layer.appendChild(d);
  }
  anime({
    targets: layer.children,
    translateX: () => anime.random(-180, 180),
    translateY: () => anime.random(-220, -60),
    rotate: () => anime.random(-360, 360),
    opacity: [1, 0],
    duration: () => anime.random(900, 1400),
    easing: "easeOutCubic",
    complete: () => layer.remove(),
  });
}

/** Counts a number up from zero (or shows it straight away with reduced motion). */
export function countUp(el: HTMLElement, to: number, { dec = 0, suffix = "", from = 0, duration = 1300, delay = 0 } = {}) {
  if (reduced()) { el.textContent = to.toFixed(dec) + suffix; return; }
  const o = { v: from };
  anime({ targets: o, v: to, duration, delay, easing: "easeOutExpo", update: () => { el.textContent = o.v.toFixed(dec) + suffix; } });
}

/** Turns plain internal links in note HTML into client-side navigations. */
export function routeLinks(root: HTMLElement, push: (href: string) => void): Cleanup {
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[href^='/']");
    if (!a || a.target || a.hasAttribute("download") || !root.contains(a)) return;
    const href = a.getAttribute("href")!;
    if (/\.(webp|png|jpg|mp4)$/.test(href)) return;
    e.preventDefault();
    push(href);
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}

/** True when WebGL can run here (it can be missing on old phones or in headless tests). */
export function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
