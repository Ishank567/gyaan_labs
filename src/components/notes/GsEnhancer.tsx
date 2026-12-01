"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { $$, anime, burst, focusScrollers, hasWebGL, onView, reduced, reveal, routeLinks, trackHeader } from "./fx";

type Cleanup = () => void;

/**
 * Brings the GS notes to life: 3D flip flashcards, quick quizzes, the topic index that follows
 * your scroll, charts that draw themselves, the infographic viewer and the 3D Earth.
 * The notes are complete without it; it only adds motion and interaction.
 */
export function GsEnhancer({ rootId }: { rootId: string }) {
  const router = useRouter();
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const reduce = reduced();
    const cleanups: Cleanup[] = [trackHeader(), routeLinks(root, (h) => router.push(h)), focusScrollers(root, ".n-tw, .n-svgbox, pre.n-mermaid")];

    /* Flashcards and quizzes */
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element;
      const f = t.closest<HTMLButtonElement>(".n-flip");
      if (f && root.contains(f)) {
        const next = f.getAttribute("aria-pressed") === "true" ? "false" : "true";
        if (reduce) { f.setAttribute("aria-pressed", next); return; }
        anime.remove(f);
        anime.timeline({ targets: f, easing: "easeInQuad" })
          .add({ rotateY: [0, 90], duration: 180, complete: () => f.setAttribute("aria-pressed", next) })
          .add({ rotateY: [-90, 0], duration: 420, easing: "easeOutElastic(1,.7)" });
        return;
      }
      const o = t.closest<HTMLButtonElement>(".n-qo");
      if (o && root.contains(o)) {
        const q = o.closest<HTMLElement>(".n-qq");
        if (!q || q.dataset.done) return;
        q.dataset.done = "1";
        $$<HTMLButtonElement>(".n-qo", q).forEach((b) => { if (b.dataset.ok === "1") b.classList.add("n-right"); b.disabled = true; });
        if (o.dataset.ok !== "1") o.classList.add("n-wrong");
        const why = q.querySelector<HTMLElement>(".n-qe");
        if (why) why.hidden = false;
        const box = o.closest<HTMLElement>(".n-vis.n-quiz");
        if (!box) return;
        const qs = $$(".n-qq", box);
        const done = qs.filter((x) => x.dataset.done).length;
        const ok = qs.filter((x) => x.dataset.done && !x.querySelector(".n-qo.n-wrong")).length;
        let s = box.querySelector<HTMLElement>(".n-qscore");
        if (!s) { s = document.createElement("p"); s.className = "n-qscore"; s.setAttribute("role", "status"); s.style.margin = "0"; box.appendChild(s); }
        s.textContent = `Score: ${ok} of ${done}${done === qs.length ? (ok === qs.length ? ". Perfect!" : ". Review the explanations above.") : ""}`;
        if (!reduce) {
          const r = q.querySelector(".n-qo.n-right"), w = q.querySelector(".n-qo.n-wrong");
          if (r) anime({ targets: r, scale: [1, 1.06, 1], duration: 500, easing: "easeOutElastic(1,.6)" });
          if (w) anime({ targets: w, translateX: [0, -7, 7, -5, 5, 0], duration: 420, easing: "easeInOutSine" });
          if (done === qs.length && ok === qs.length) burst(box);
        }
      }
    };
    root.addEventListener("click", onClick);
    cleanups.push(() => root.removeEventListener("click", onClick));

    /* Topic index follows the scroll */
    const toc: Record<string, HTMLAnchorElement> = {};
    $$<HTMLAnchorElement>(".n-toc a[href^='#']", root).forEach((a) => (toc[a.getAttribute("href")!.slice(1)] = a));
    if (Object.keys(toc).length) {
      const spy = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        const a = toc[e.target.id];
        if (!a) return;
        Object.values(toc).forEach((x) => { x.classList.remove("n-on"); x.removeAttribute("aria-current"); });
        a.classList.add("n-on");
        a.setAttribute("aria-current", "location");
        const ol = a.closest("ol");
        if (ol && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: a.offsetLeft - 24, behavior: reduce ? "auto" : "smooth" });
      }), { rootMargin: "-30% 0px -60% 0px" });
      $$("article.n-topic[id]", root).forEach((s) => spy.observe(s));
      cleanups.push(() => spy.disconnect());
    }

    /* Infographic viewer: open large, swipe or use arrows through all nine, jump to the notes */
    const figs = $$(".n-igal figure", root);
    if (figs.length && "HTMLDialogElement" in window) {
      const dlg = document.createElement("dialog");
      dlg.className = "n-lb";
      dlg.setAttribute("aria-label", "Infographic viewer");
      dlg.innerHTML = '<div class="n-lbin"><div class="n-lbmedia"></div><div class="n-lbbar"><b></b><div class="n-grp"><button type="button" data-k="-1" aria-label="Previous">‹</button><button type="button" data-k="1" aria-label="Next">›</button><a class="n-go" href="#">Open notes</a><a class="n-full" target="_blank" rel="noopener">Full size</a><button type="button" data-k="x" aria-label="Close">✕</button></div></div></div>';
      root.appendChild(dlg);
      const media = dlg.querySelector<HTMLElement>(".n-lbmedia")!;
      let cur = 0;
      const show = (i: number) => {
        cur = (i + figs.length) % figs.length;
        const f = figs[cur], a = f.querySelector<HTMLAnchorElement>("a.n-ig")!, vid = f.querySelector("video")!;
        const png = vid.getAttribute("poster")!;
        media.innerHTML = "";
        if (!reduce) {
          const v = document.createElement("video");
          v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.poster = png;
          $$("source", vid).forEach((s) => v.appendChild(s.cloneNode()));
          v.setAttribute("aria-label", vid.getAttribute("aria-label") ?? "");
          media.appendChild(v);
        } else {
          const im = document.createElement("img");
          im.src = png; im.alt = vid.getAttribute("aria-label") ?? "";
          media.appendChild(im);
        }
        dlg.querySelector("b")!.textContent = f.querySelector("figcaption b")!.textContent;
        dlg.querySelector(".n-go")!.setAttribute("href", a.getAttribute("href")!);
        dlg.querySelector(".n-full")!.setAttribute("href", png);
      };
      const opens = figs.map((f, i) => {
        const a = f.querySelector<HTMLAnchorElement>("a.n-ig")!;
        const h = (e: MouseEvent) => { e.preventDefault(); show(i); dlg.showModal(); };
        a.addEventListener("click", h);
        return () => a.removeEventListener("click", h);
      });
      const onDlg = (e: MouseEvent) => {
        const b = (e.target as Element).closest<HTMLElement>("[data-k]");
        if (b) { const k = b.dataset.k!; if (k === "x") dlg.close(); else show(cur + Number(k)); return; }
        const go = (e.target as Element).closest<HTMLAnchorElement>(".n-go");
        if (go) { e.preventDefault(); dlg.close(); router.push(go.getAttribute("href")!); return; }
        if (e.target === dlg) dlg.close();
      };
      const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") show(cur + 1); if (e.key === "ArrowLeft") show(cur - 1); };
      let sx: number | null = null;
      const ts = (e: TouchEvent) => { sx = e.touches[0].clientX; };
      const te = (e: TouchEvent) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; };
      const onClose = () => { media.innerHTML = ""; };
      dlg.addEventListener("click", onDlg);
      dlg.addEventListener("keydown", onKey);
      dlg.addEventListener("touchstart", ts, { passive: true });
      dlg.addEventListener("touchend", te);
      dlg.addEventListener("close", onClose);
      cleanups.push(() => { opens.forEach((c) => c()); dlg.remove(); });
    }

    /* Gallery videos play only while on screen */
    const vids = $$<HTMLVideoElement>(".n-igal video", root);
    if (vids.length && !reduce) {
      const vo = new IntersectionObserver((es) => es.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
      }), { threshold: 0.35 });
      vids.forEach((v) => vo.observe(v));
      cleanups.push(() => vo.disconnect());
    }

    /* 3D Earth cutaway (Geography) */
    const e3 = root.querySelector<HTMLElement>(".n-e3");
    if (e3 && hasWebGL()) {
      let dispose: Cleanup | null = null, dead = false;
      const stop = onView(e3.closest(".n-vis") ?? e3, () => {
        import("./three/earthCutaway").then(({ mountEarthCutaway }) => {
          if (!dead) dispose = mountEarthCutaway(e3, "/media/notes/gs/tex", reduce);
        }).catch(() => {});
      }, 0.01);
      cleanups.push(() => { dead = true; stop(); dispose?.(); });
    }

    root.dataset.enhanced = "1"; // tests wait for this before checking the page
    cleanups.push(() => { delete root.dataset.enhanced; });
    if (reduce) return () => cleanups.forEach((c) => c());

    /* Reveals */
    const groups = new Set([".n-grid", ".n-deck", ".n-igal", ".n-ovgrid"]);
    cleanups.push(reveal(
      $$(".n-intro, article.n-topic, .n-trend, .n-ovgrid > .n-vis, .n-igal figure, aside.n-toc, .n-grid > .n-tile, .n-deck > .n-flip, .n-ffimg, .n-subjects-grid > a", root),
      (el) => (el.parentElement && [...groups].some((g) => el.parentElement!.matches(g)) ? el.parentElement : null),
    ));

    /* Charts draw themselves */
    const touched: (HTMLElement | SVGElement)[] = [];
    $$<SVGSVGElement>("svg[aria-label]", root).forEach((svg) => {
      const lab = svg.getAttribute("aria-label") ?? "";
      if (/questions per|Gantt|Spectrum|Stacked layers/i.test(lab)) {
        const rs = $$<SVGRectElement>("rect", svg);
        const vert = /questions per/i.test(lab);
        rs.forEach((r) => {
          const w = Number(r.getAttribute("width")), h = Number(r.getAttribute("height"));
          const v = vert && h >= w * 0.3;
          r.style.transformBox = "fill-box";
          r.style.transformOrigin = v ? "50% 100%" : "0 50%";
          r.dataset.ax = v ? "y" : "x";
          r.style.transform = v ? "scaleY(0)" : "scaleX(0)";
          touched.push(r);
        });
        cleanups.push(onView(svg, () => {
          anime({ targets: rs.filter((r) => r.dataset.ax === "y"), scaleY: [0, 1], delay: anime.stagger(80, { start: 150 }), duration: 900, easing: "easeOutElastic(1,.75)" });
          anime({ targets: rs.filter((r) => r.dataset.ax === "x"), scaleX: [0, 1], delay: anime.stagger(90, { start: 150 }), duration: 1000, easing: "easeOutExpo" });
        }));
      } else if (/Mind map|Rock cycle/i.test(lab)) {
        const ps = $$<SVGGeometryElement>("line, path", svg).filter((p) => !(p.tagName === "path" && p.getAttribute("fill") && p.getAttribute("fill") !== "none"));
        ps.forEach((p) => { const L = p.getTotalLength ? p.getTotalLength() : 100; p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = `${L}`; touched.push(p); });
        const nodes = $$<SVGElement>("circle, rect, text, ellipse", svg);
        nodes.forEach((n) => { n.style.opacity = "0"; touched.push(n); });
        cleanups.push(onView(svg, () => {
          anime({ targets: ps, strokeDashoffset: 0, delay: anime.stagger(90, { start: 100 }), duration: 900, easing: "easeInOutSine" });
          anime({ targets: nodes, opacity: [0, 1], delay: anime.stagger(30, { start: 300 }), duration: 500, easing: "linear" });
        }));
      }
    });

    /* Donut draws and counts up */
    $$(".n-donut", root).forEach((dn) => {
      const ps = $$<SVGPathElement>("svg path", dn);
      const nums = $$("svg text, .n-dleg em", dn).filter((t) => /^\d+$/.test(t.textContent!.trim()));
      const ends = nums.map((t) => Number(t.textContent!.trim()));
      ps.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = `${L}`; touched.push(p); });
      nums.forEach((t) => (t.textContent = "0"));
      cleanups.push(onView(dn, () => {
        anime({ targets: ps, strokeDashoffset: 0, delay: anime.stagger(110), duration: 800, easing: "easeOutQuart" });
        nums.forEach((t, i) => { const o = { v: 0 }; anime({ targets: o, v: ends[i], round: 1, duration: 1300, delay: i * 40, easing: "easeOutExpo", update: () => { t.textContent = String(o.v); } }); });
      }));
      cleanups.push(() => nums.forEach((t, i) => (t.textContent = String(ends[i]))));
    });

    /* Heatmap ripples out from the centre */
    $$(".n-heat", root).forEach((h) => {
      const cells = $$(".n-hc", h);
      cells.forEach((c) => { c.style.transform = "scale(0)"; touched.push(c); });
      cleanups.push(onView(h, () => anime({ targets: cells, scale: [0, 1], delay: anime.stagger(14, { from: "center" }), duration: 700, easing: "easeOutBack" })));
    });

    /* Timelines and process flows slide in */
    $$(".n-tl, .n-flow", root).forEach((box) => {
      const items = [...box.children] as HTMLElement[];
      items.forEach((x) => { x.style.opacity = "0"; touched.push(x); });
      cleanups.push(onView(box, () => anime({ targets: items, opacity: [0, 1], translateX: [-16, 0], delay: anime.stagger(70), duration: 600, easing: "easeOutCubic", complete: () => items.forEach((x) => (x.style.transform = "")) })));
    });

    /* Most-asked theme bars grow from zero */
    $$(".n-pyq", root).forEach((box) => {
      const bars = $$(".n-pyqbar i", box);
      bars.forEach((b) => { b.style.transform = "scaleX(0)"; touched.push(b); });
      cleanups.push(onView(box, () => anime({ targets: bars, scaleX: [0, 1], delay: anime.stagger(60, { start: 100 }), duration: 900, easing: "easeOutExpo" })));
    });

    /* Recap lines pop in one after another */
    $$(".n-recap", root).forEach((rc) => {
      const items = $$("li", rc);
      items.forEach((x) => { x.style.opacity = "0"; touched.push(x); });
      cleanups.push(onView(rc, () => anime({ targets: items, opacity: [0, 1], translateY: [10, 0], delay: anime.stagger(70, { start: 120 }), duration: 550, easing: "easeOutCubic", complete: () => items.forEach((x) => (x.style.transform = "")) })));
    });

    /* Mains answer frame: steps slide in when the frame is opened */
    const onToggle = (e: Event) => {
      const d = e.target as HTMLElement;
      if (!(d instanceof HTMLDetailsElement) || !d.open || !d.matches("details.n-mains")) return;
      const steps = $$(".n-frame li", d);
      anime.remove(steps);
      anime({ targets: steps, opacity: [0, 1], translateX: [-12, 0], delay: anime.stagger(80), duration: 450, easing: "easeOutCubic", complete: () => steps.forEach((x) => (x.style.transform = "")) });
    };
    root.addEventListener("toggle", onToggle, true);
    cleanups.push(() => root.removeEventListener("toggle", onToggle, true));

    return () => {
      cleanups.forEach((c) => c());
      touched.forEach((el) => { anime.remove(el); el.style.transform = ""; el.style.opacity = ""; el.style.strokeDasharray = ""; el.style.strokeDashoffset = ""; });
    };
  }, [rootId, router]);
  return null;
}
