"use client";
import { useEffect } from "react";
import { animate, inView, stagger } from "motion";
import { $$, anime, burst, hasWebGL, reduced, trackHeader } from "./fx";

type Cleanup = () => void;

const ORBIT_LEGEND =
  '<div class="n-lgd" aria-hidden="true"><span style="color:#FFB067">● LEO ~400 km · 51.6° tilt (like the ISS) · 90 min</span><br>' +
  '<span style="color:#B9A2FF">● MEO ~20,200 km · 55° (GPS) · 12 h</span><br><span style="color:#E8E0FF">● GEO 35,786 km · equator · 24 h</span></div>';
const ORBIT_CAP =
  "3D, drag to turn. Sunlight comes from one side, so you see day, night and city lights. LEO satellites race round on tilted paths; GEO satellites sit over the equator and keep pace with Earth's spin. Satellites and orbit gaps are enlarged so you can see them.";

/** Two-state diagrams: El Niño versus La Niña, and QKD with or without an eavesdropper. */
function setState(v: HTMLElement, s: string) {
  if (v.dataset.k === "enso") {
    const el = s === "elnino";
    v.querySelectorAll<SVGElement>(".n-pool, .n-pooltxt").forEach((p) => (p.style.transform = el ? "translateX(150px)" : "none"));
    const w = v.querySelector(".n-wind");
    if (w) w.textContent = el ? "▷ trade winds weaken" : "◀◀ strong trade winds";
    const m = v.querySelector<SVGElement>(".n-mon");
    if (m) { m.textContent = el ? "India: monsoon usually weaker" : "India: monsoon normal or strong"; m.style.fill = el ? "var(--bad)" : "var(--ok)"; }
  }
  if (v.dataset.k === "qkd") {
    const on = s === "on";
    const eve = v.querySelector<SVGElement>(".n-eve");
    if (eve) eve.style.opacity = on ? "1" : "0";
    v.querySelectorAll<SVGElement>(".n-ph").forEach((p, i) => (p.style.fill = on && i % 2 ? "var(--bad)" : "var(--ok)"));
    const t = v.querySelector<SVGElement>(".n-qtxt");
    if (t) { t.textContent = on ? "Errors jump: key is discarded" : "Errors low: key is safe to use"; t.style.fill = on ? "var(--bad)" : "var(--ok)"; }
  }
}

/**
 * Science notes interactions: flashcards, MCQs, the two-state diagrams, the rail highlight,
 * the 3D helix and orbit scenes, and the entrance motion.
 */
export function SciEnhancer({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const reduce = reduced();
    const still = () => reduce || root.dataset.paused === "1";
    const cleanups: Cleanup[] = [trackHeader()];

    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      const fc = t.closest<HTMLButtonElement>(".n-fc");
      if (fc) { const on = fc.classList.toggle("n-flip"); fc.setAttribute("aria-pressed", String(on)); return; }

      const ob = t.closest<HTMLButtonElement>(".n-opts button");
      if (ob) {
        const qq = ob.closest<HTMLElement>(".n-qq")!;
        if (qq.dataset.done) return;
        const a = Number(qq.dataset.a), j = Number(ob.dataset.j);
        qq.dataset.done = j === a ? "ok" : "no";
        const btns = $$<HTMLButtonElement>(".n-opts button", qq);
        btns[a]?.classList.add("n-right");
        if (j !== a) ob.classList.add("n-wrong");
        btns.forEach((b) => (b.disabled = true));
        const why = qq.querySelector<HTMLElement>(".n-why");
        if (why) why.hidden = false;
        const done = $$(".n-qq[data-done]", root), ok = done.filter((x) => x.dataset.done === "ok").length;
        const sc = root.querySelector<HTMLElement>("#sci-score");
        if (sc) sc.textContent = `Score: ${ok} / ${done.length}`;
        if (!reduce) {
          if (j === a) anime({ targets: ob, scale: [1.06, 1], duration: 500, easing: "easeOutElastic(1,.6)" });
          else anime({ targets: ob, translateX: [0, -8, 8, -5, 5, 0], duration: 420, easing: "easeInOutSine" });
          const all = $$(".n-qq", root).length;
          if (sc && done.length === all && ok === all) burst(sc);
        }
        return;
      }

      const cb = t.closest<HTMLButtonElement>(".n-ctl button");
      if (cb) {
        const v = cb.closest<HTMLElement>(".n-viz")!;
        $$(".n-ctl button", v).forEach((b) => b.setAttribute("aria-pressed", String(b === cb)));
        setState(v, cb.dataset.s ?? "");
      }
    };
    root.addEventListener("click", onClick);
    cleanups.push(() => root.removeEventListener("click", onClick));
    $$<HTMLButtonElement>(".n-fc", root).forEach((b) => {
      const f = b.querySelector(".n-f")?.textContent ?? "";
      b.setAttribute("aria-label", `Flashcard: ${f}. Press to show the answer.`);
    });

    /* Rail follows the unit on screen */
    const rail = root.querySelector<HTMLElement>(".n-rail");
    if (rail) {
      const io = new IntersectionObserver((es) => es.forEach((en) => {
        if (!en.isIntersecting) return;
        $$<HTMLAnchorElement>("a", rail).forEach((a) => {
          const on = a.dataset.u === en.target.id;
          a.classList.toggle("n-on", on);
          if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
        });
      }), { rootMargin: "-40% 0px -55% 0px" });
      $$("section.n-unit", root).forEach((s) => io.observe(s));
      cleanups.push(() => io.disconnect());
    }

    /* 3D: the DNA helix in the header and the orbit scene in its card, loaded when they near the screen */
    let dead = false;
    if (hasWebGL()) {
      const helix = root.querySelector<HTMLElement>("#sci-helix");
      const ov = root.querySelector<HTMLElement>('.n-viz[data-k="orbit"]');
      const load = () => import("./three/sciScenes");
      if (helix) {
        const stop = inView(helix, () => {
          load().then(({ mountHelix }) => { if (!dead) cleanups.push(mountHelix(helix, still)); }).catch(() => {});
        }, { margin: "200px 0px" });
        cleanups.push(() => stop());
      }
      if (ov) {
        const stop = inView(ov, () => {
          load().then(({ mountOrbits }) => {
            if (dead) return;
            const svg = ov.querySelector("svg");
            const host = document.createElement("div");
            host.className = "n-three";
            host.innerHTML = ORBIT_LEGEND;
            if (svg) svg.replaceWith(host); else ov.prepend(host);
            const cap = ov.querySelector(".n-cap"), was = cap?.textContent ?? "";
            if (cap) cap.textContent = ORBIT_CAP;
            const dispose = mountOrbits(host, still);
            cleanups.push(() => { dispose(); if (svg) host.replaceWith(svg); else host.remove(); if (cap) cap.textContent = was; });
          }).catch(() => {});
        }, { margin: "200px 0px" });
        cleanups.push(() => stop());
      }
    }

    if (!reduce) {
      /* anime.js: hero words, counters and the rail */
      /* Load-time entrances use Motion (Web Animations), so anything waiting for animations to finish can see them */
      animate($$("#sci-h1 .n-w", root), { opacity: [0.25, 1], transform: ["translateY(22px)", "translateY(0px)"] }, { delay: stagger(0.07), duration: 0.9, ease: [0.16, 1, 0.3, 1] });
      $$(".n-stat b", root).forEach((b) => {
        const n = Number(b.dataset.n) || 0, o = { v: 0 };
        anime({ targets: o, v: n, round: 1, duration: 1400, delay: 300, easing: "easeOutQuart", update: () => (b.textContent = String(o.v)) });
      });
      if (rail) animate($$("a", rail), { opacity: [0.3, 1], transform: ["translateX(-14px)", "translateX(0px)"] }, { delay: stagger(0.04, { startDelay: 0.2 }), duration: 0.6, ease: [0.33, 1, 0.68, 1] });

      /* Motion: cards rise into place as they scroll in */
      const s1 = inView($$(".n-topic", root), (el) => {
        animate(el, { transform: ["translateY(26px)", "translateY(0px)"] }, { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] });
        const lis = el.querySelectorAll("li");
        if (lis.length) animate(lis, { opacity: [0.35, 1], transform: ["translateX(-10px)", "translateX(0px)"] }, { delay: stagger(0.06, { startDelay: 0.15 }), duration: 0.45 });
        const v = el.querySelector(".n-viz");
        if (v) animate(v, { transform: ["scale(.96)", "scale(1)"] }, { duration: 0.8, delay: 0.1 });
      }, { amount: 0.12 });
      const s2 = inView($$(".n-uhead", root), (el) => { animate(el, { transform: ["translateX(-16px)", "translateX(0px)"] }, { duration: 0.6 }); });
      cleanups.push(() => { s1(); s2(); });
    }

    root.dataset.enhanced = "1"; // tests wait for this before checking the page
    return () => {
      delete root.dataset.enhanced;
      dead = true;
      cleanups.forEach((c) => c());
      $$("#sci-h1 .n-w, .n-rail a, .n-topic, .n-topic li, .n-viz, .n-uhead", root).forEach((el) => { el.style.transform = ""; el.style.opacity = ""; });
    };
  }, [rootId]);
  return null;
}
