"use client";
import { useEffect } from "react";
import { animate, inView, stagger } from "motion";
import { $$, anime, countUp, focusScrollers, hasWebGL, reduced, trackHeader } from "./fx";

type Cleanup = () => void;

/**
 * EPW notes interactions: flip cards with filters, the self-test, the live diagrams (balance scale,
 * old-versus-new law switch, inflation needle, case study), the 3D globe in the header and the motion layer.
 */
export function EpwEnhancer({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const reduce = reduced();
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanups: Cleanup[] = [trackHeader(), focusScrollers(root, ".n-tbl")];
    let score = 0;

    /* Live diagrams replay their entrance when they come into view (they are complete at rest) */
    const play = (vis: HTMLElement) => {
      if (reduce) return;
      vis.classList.remove("n-play");
      void vis.offsetWidth;
      vis.classList.add("n-play");
      vis.querySelectorAll<HTMLElement>("[data-num]").forEach((n) => { const v = Number(n.dataset.num); if (v === 4.6) { n.textContent = "7.4%"; setTimeout(() => countUp(n, 4.6, { dec: 1, suffix: "%", from: 7.4, duration: 1200 }), 300); } });
      const nd = vis.querySelector<HTMLElement>("#needle");
      if (nd) { nd.style.transition = "none"; nd.style.left = "74%"; void nd.offsetWidth; nd.style.transition = ""; setTimeout(() => (nd.style.left = "46%"), 350); }
    };
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !seen.has(e.target)) { seen.add(e.target); play(e.target as HTMLElement); } }), { threshold: 0.35 });
    $$(".n-vis.n-anim", root).forEach((v) => io.observe(v));
    cleanups.push(() => io.disconnect());

    let tilted = false;
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      if (!root.contains(t)) return;

      const flip = t.closest<HTMLButtonElement>(".n-flip");
      if (flip) { const on = flip.classList.toggle("n-on"); flip.setAttribute("aria-pressed", String(on)); return; }

      const fb = t.closest<HTMLButtonElement>(".n-fbtn");
      if (fb) {
        $$(".n-fbtn", root).forEach((x) => x.setAttribute("aria-pressed", String(x === fb)));
        const f = fb.dataset.f;
        $$<HTMLElement>(".n-cards .n-flip", root).forEach((c) => (c.hidden = !(f === "all" || c.dataset.gs === f)));
        return;
      }

      const caseOpt = t.closest<HTMLButtonElement>("#caseOpts .n-opt");
      if (caseOpt) {
        $$<HTMLButtonElement>("#caseOpts .n-opt", root).forEach((o) => o.classList.toggle("n-right", o.dataset.ok === "1"));
        if (caseOpt.dataset.ok !== "1") caseOpt.classList.add("n-wrong");
        const rv = root.querySelector<HTMLElement>("#caseReveal");
        if (rv) rv.hidden = false;
        return;
      }

      const opt = t.closest<HTMLButtonElement>(".n-q .n-opt");
      if (opt) {
        const box = opt.closest<HTMLElement>(".n-q")!;
        if (box.dataset.done) return;
        box.dataset.done = "1";
        const ans = Number(box.dataset.a);
        $$<HTMLButtonElement>(".n-opt", box).forEach((o, j) => { if (j === ans) o.classList.add("n-right"); o.disabled = true; });
        const right = Number(opt.dataset.j) === ans;
        if (right) score++; else opt.classList.add("n-wrong");
        const why = box.querySelector<HTMLElement>(".n-why");
        if (why) why.hidden = false;
        const sc = root.querySelector<HTMLElement>("#epw-sc");
        if (sc) sc.textContent = String(score);
        if (!reduce) {
          if (!right) anime({ targets: opt, translateX: [0, -8, 8, -5, 5, 0], duration: 420, easing: "easeInOutSine" });
          else if (sc) anime({ targets: sc, scale: [1.6, 1], duration: 700, easing: "easeOutElastic(1,.5)" });
        }
        return;
      }

      const law = t.closest<HTMLButtonElement>("[data-law]");
      if (law) {
        const which = law.dataset.law!, cmp = root.querySelector<HTMLElement>("#cmp");
        $$("[data-law]", root).forEach((b) => b.setAttribute("aria-pressed", String(b === law)));
        if (!cmp) return;
        cmp.classList.add("n-swap");
        setTimeout(() => { cmp.querySelectorAll<HTMLElement>(".n-v").forEach((v) => (v.textContent = v.dataset[which] ?? v.textContent)); cmp.classList.remove("n-swap"); }, reduce ? 0 : 220);
        return;
      }

      const tilt = t.closest<HTMLButtonElement>("[data-tilt]");
      if (tilt) {
        tilted = !tilted;
        const beam = root.querySelector<SVGElement>("#beam");
        if (beam) beam.style.transform = tilted ? "rotate(-9deg)" : "rotate(0deg)";
        const cap = root.querySelector<HTMLElement>("#tiltCap");
        if (cap) cap.textContent = tilted
          ? "Shorter hours and flat real earnings (Nos 8, 12) tip the balance toward distress. Mention the opportunity view, then conclude with the data."
          : "Both readings start equal. Tap the button to see how the PLFS hours and earnings evidence moves the balance.";
        tilt.textContent = tilted ? "Reset" : "Add the hours data";
        return;
      }

      const replay = t.closest<HTMLButtonElement>("[data-replay]");
      if (replay) { const v = replay.closest<HTMLElement>(".n-vis"); if (v) play(v); }
    };
    root.addEventListener("click", onClick);
    cleanups.push(() => root.removeEventListener("click", onClick));
    $$<HTMLButtonElement>("button:not([type])", root).forEach((b) => (b.type = "button"));
    $$<HTMLButtonElement>("[data-law]", root).forEach((b) => { if (!b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", "false"); });

    /* Hero counters */
    $$("[data-count]", root).forEach((el) => countUp(el, Number(el.dataset.count), { duration: 1200 }));

    /* 3D globe facing India, nudged each time the paper changes */
    const hero = root.querySelector<HTMLElement>(".n-hero");
    let globe: { nudge: (v: number) => void; dispose: () => void } | null = null;
    let dead = false;
    if (hero && hasWebGL()) {
      import("./three/epwGlobe").then(({ mountEpwGlobe }) => {
        if (!dead) globe = mountEpwGlobe(hero, "/media/notes/epw/tex", reduce, fine);
      }).catch(() => {});
    }
    cleanups.push(() => { dead = true; globe?.dispose(); });

    const onPanel = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (globe && !reduce) {
        const o = { v: 0 };
        anime({ targets: o, v: (Math.random() < 0.5 ? -1 : 1) * 0.5, duration: 1400, easing: "easeInOutQuart", update: () => globe?.nudge(o.v),
          complete: () => anime({ targets: o, v: 0, duration: 2600, easing: "easeInOutSine", update: () => globe?.nudge(o.v) }) });
      }
      if (reduce) return;
      const p = root.querySelector<HTMLElement>(`#${id}`);
      if (!p || p.hidden) return;
      const items = p.querySelectorAll<HTMLElement>(".n-panel-head, .n-topic, .n-flip, .n-q, .n-filters");
      anime.remove(items);
      anime({ targets: items, translateY: [28, 0], opacity: [0, 1], delay: anime.stagger(id === "prelims" ? 25 : 70), duration: 650, easing: "easeOutCubic",
        complete: () => items.forEach((el) => { el.style.transform = ""; el.style.opacity = ""; }) });
    };
    root.addEventListener("epw:panel", onPanel);
    cleanups.push(() => root.removeEventListener("epw:panel", onPanel));

    if (!reduce) {
      /* Load-time entrances use Motion (Web Animations), so anything waiting for animations to finish can see them */
      animate($$(".n-hero-in > *", root), { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0px)"] }, { delay: stagger(0.09), duration: 0.8, ease: [0.33, 1, 0.68, 1] });
      animate($$(".n-stat", root), { opacity: [0, 1], transform: ["scale(0.9)", "scale(1)"] }, { delay: stagger(0.11, { startDelay: 0.3 }), duration: 0.7, ease: [0.34, 1.56, 0.64, 1] });

      /* Spring tilt on the diagrams for mouse users, and the Prelims hooks slide in */
      if (fine) {
        $$(".n-vis", root).forEach((v) => {
          const mv = (e: PointerEvent) => {
            const r = v.getBoundingClientRect();
            const ry = ((e.clientX - r.left) / r.width - 0.5) * 10, rx = -((e.clientY - r.top) / r.height - 0.5) * 8;
            animate(v, { "--rx": `${rx}deg`, "--ry": `${ry}deg` } as Record<string, string>, { type: "spring", stiffness: 220, damping: 18 });
          };
          const lv = () => animate(v, { "--rx": "0deg", "--ry": "0deg" } as Record<string, string>, { type: "spring", stiffness: 160, damping: 14 });
          v.addEventListener("pointermove", mv);
          v.addEventListener("pointerleave", lv);
          cleanups.push(() => { v.removeEventListener("pointermove", mv); v.removeEventListener("pointerleave", lv); });
        });
      }
      const stop = inView($$(".n-hook", root), (el) => { animate(el, { opacity: [0, 1], transform: ["translateX(-18px)", "translateX(0px)"] }, { duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }); }, { amount: 0.6 });
      cleanups.push(() => stop());
    }

    root.dataset.enhanced = "1"; // tests wait for this before checking the page
    return () => { delete root.dataset.enhanced; cleanups.forEach((c) => c()); };
  }, [rootId]);
  return null;
}
