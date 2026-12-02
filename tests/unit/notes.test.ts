import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import gsJson from "@content/notes/gs.json";
import epwJson from "@content/notes/epw.json";
import sciJson from "@content/notes/science.json";
import linksJson from "@content/notes/links.json";
import studyJson from "@content/notes/gs-study.json";
import pyqJson from "@content/notes/gs-pyq.json";
import { SYLLABUS } from "@/lib/content/bundled";
import { notesHref } from "@/lib/notes/links";
import deepPolityJson from "@content/notes/deep/polity.json";
import type { DeepSubject, EpwNotes, GsNotes, GsPyq, GsStudy, NotesLinks, SciNotes } from "@/lib/notes/types";

/* The notes are bundled with the app (web and Android), so these checks guard what ships. */
const GS = gsJson as GsNotes, EPW = epwJson as EpwNotes, SCI = sciJson as SciNotes, LINKS = linksJson as NotesLinks;
const STUDY = studyJson as GsStudy, PYQ = pyqJson as GsPyq;

const gsPages = GS.subjects.map((s) => ({ name: `gs/${s.id}`, html: [s.intro, s.trend ?? "", ...s.topics.map((t) => t.html), ...s.extras].join("\n"), ids: s.topics.map((t) => t.id) }));
const overview = [GS.overview.intro, GS.overview.donut, GS.overview.heatmap, GS.infographicsIntro].join("\n");
const epwPage = [EPW.hero.title, ...EPW.papers.flatMap((p) => [p.intro, ...p.topics.map((t) => t.html), ...p.extras]), EPW.prelims.intro, EPW.test.intro, EPW.source].join("\n");
const sciPage = [SCI.brand, ...Object.values(SCI.anims).map((a) => a.svg)].join("\n");
const allHtml = [overview, epwPage, sciPage, ...gsPages.map((p) => p.html)];
const allText = JSON.stringify([GS, EPW, SCI]);

describe("notes content", () => {
  it("has every set filled in", () => {
    expect(GS.subjects).toHaveLength(10);
    expect(GS.subjects.reduce((n, s) => n + s.topics.length, 0)).toBe(83);
    expect(EPW.papers.map((p) => p.id)).toEqual(["gs1", "gs2", "gs3", "gs4"]);
    expect(SCI.units.flatMap((u) => u.topics).length).toBeGreaterThan(15);
  });

  it("every UPSC syllabus topic links to its GS notes topic", () => {
    const upsc = SYLLABUS.filter((s) => s.exam === "upsc");
    expect(upsc.length).toBeGreaterThan(0);
    for (const s of upsc) {
      const href = notesHref("upsc", s.topic);
      expect(href, s.topic).toBeTruthy();
      const [, subj, id] = href!.match(/^\/notes\/gs\/(\w+)#(\w+)$/)!;
      const topic = GS.subjects.find((x) => x.id === subj)?.topics.find((t) => t.id === id);
      expect(topic?.syllabusTopic, s.topic).toBe(s.topic);
    }
  });

  it("the link index matches the GS notes", () => {
    expect(LINKS.subjects.map((s) => [s.slug, s.name, s.count])).toEqual(GS.subjects.map((s) => [s.id, s.name, s.topics.length]));
    const fromGs = Object.fromEntries(GS.subjects.flatMap((s) => s.topics.map((t) => [t.syllabusTopic, { s: s.id, id: t.id }])));
    expect(LINKS.topics).toEqual(fromGs);
  });

  it("SSC links point at real GS subjects and SSC syllabus topics", () => {
    for (const [topic, href] of Object.entries(LINKS.ssc)) {
      expect(SYLLABUS.some((s) => s.exam === "ssc" && s.topic === topic), topic).toBe(true);
      const slug = href.replace("/notes/gs/", "");
      expect(GS.subjects.some((s) => s.id === slug), href).toBe(true);
    }
  });

  it("every image and video it references is in public/", () => {
    const refs = new Set(allText.match(/\/media\/notes\/[\w/.-]+\.(webp|mp4|png|jpg)/g) ?? []);
    expect(refs.size).toBeGreaterThan(30);
    for (const r of refs) expect(existsSync(join("public", r)), r).toBe(true);
    for (const f of ["day", "bump", "rough"]) expect(existsSync(`public/media/notes/gs/tex/earth-${f}.webp`)).toBe(true);
    for (const f of ["day", "night", "spec", "bump", "clouds"]) expect(existsSync(`public/media/notes/epw/tex/earth-${f}.webp`)).toBe(true);
  });

  it("uses only n- classes, so it never picks up app styles", () => {
    for (const h of allHtml) {
      for (const [, cls] of h.matchAll(/\sclass="([^"]*)"/g)) {
        for (const c of cls.split(/\s+/).filter(Boolean)) expect(c, cls).toMatch(/^n-/);
      }
    }
  });

  it("has no scripts, inline handlers or external links that would break offline", () => {
    for (const h of allHtml) {
      expect(h).not.toMatch(/<script|<iframe|\son[a-z]+=/i);
      expect(h).not.toMatch(/\s(src|href)="https?:\/\/(?!creativecommons)/i);
    }
  });

  it("in-page and cross-subject links land on a real topic", () => {
    const idsOn = (h: string) => new Set([...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const p of gsPages) {
      const ids = new Set([...p.ids, ...idsOn(p.html)]);
      for (const [, id] of p.html.matchAll(/href="#([^"]+)"/g)) expect(ids.has(id), `${p.name} -> #${id}`).toBe(true);
      for (const [, s, id] of p.html.matchAll(/href="\/notes\/gs\/(\w+)#(\w+)"/g)) {
        expect(gsPages.find((x) => x.name === `gs/${s}`)?.ids, `${p.name} -> ${s}#${id}`).toContain(id);
      }
    }
  });

  it("has no repeated ids within a page", () => {
    for (const [name, h] of [["epw", epwPage], ["sci", sciPage], ["overview", overview], ...gsPages.map((p) => [p.name, p.html])]) {
      const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      expect(ids.filter((x, i) => ids.indexOf(x) !== i), name).toEqual([]);
    }
  });

  it("quiz answers point at a real option", () => {
    for (const q of [...EPW.quiz, ...SCI.quiz]) {
      expect(q.options.length, q.q).toBeGreaterThanOrEqual(2);
      expect(q.answer, q.q).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.q).toBeLessThan(q.options.length);
      expect(q.why, q.q).toBeTruthy();
    }
    for (const p of gsPages) {
      const chunks = p.html.split('<div class="n-qq">').slice(1).map((c) => c.split('class="n-qscore"')[0]);
      for (const c of chunks) expect((c.match(/data-ok="1"/g) ?? []).length, p.name).toBe(1);
    }
  });

  it("every GS topic has a full study layer with valid quiz answers", () => {
    const ids = GS.subjects.flatMap((s) => s.topics.map((t) => t.id));
    expect(Object.keys(STUDY.topics).sort()).toEqual([...ids].sort());
    for (const [id, s] of Object.entries(STUDY.topics)) {
      expect(s.recap.length, id).toBeGreaterThanOrEqual(3);
      expect(s.asks.length, id).toBeGreaterThan(20);
      expect(s.mains.paper, id).toMatch(/^GS[1-4]$/);
      expect(s.mains.frame.length, id).toBe(4);
      expect(s.quiz.length, id).toBeGreaterThanOrEqual(2);
      for (const q of s.quiz) {
        expect(new Set(q.options).size, q.q).toBe(q.options.length);
        expect(q.answer, q.q).toBeGreaterThanOrEqual(0);
        expect(q.answer, q.q).toBeLessThan(q.options.length);
        expect(q.why, q.q).toBeTruthy();
      }
    }
    expect(STUDY.source.length).toBeGreaterThan(80);
  });

  it("most-asked themes point at real topics in their own subject", () => {
    for (const [subj, themes] of Object.entries(PYQ.subjects)) {
      const s = GS.subjects.find((x) => x.id === subj);
      expect(s, subj).toBeTruthy();
      for (const t of themes) {
        expect(s!.topics.map((x) => x.id), `${subj}: ${t.theme}`).toContain(t.topic);
        expect(t.n).toBeGreaterThan(0);
      }
    }
    expect(PYQ.source.length).toBeGreaterThan(80);
  });

  it("records its sources", () => {
    for (const src of [GS.source, EPW.source, SCI.source]) expect(src.length).toBeGreaterThan(80);
  });
});

describe("full notes pages (deep notes)", () => {
  // mirrors GS_DEEP in src/lib/notes (server-only, so not importable here); add new subjects to both
  const GS_DEEP: Record<string, DeepSubject> = Object.fromEntries([deepPolityJson as DeepSubject].map((d) => [d.subject, d]));
  // ids the full notes page itself uses; section ids must not collide with them
  const reserved = new Set(["nb-gs", "dt-h", "dt-goals", "cases", "cases-h", "traps", "traps-h", "now", "now-h", "cards", "cards-h", "recap", "recap-h", "cx-h"]);
  const words = (h: string) => h.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  const deepTopics = Object.values(GS_DEEP).flatMap((d) => Object.entries(d.topics).map(([id, t]) => ({ subject: d.subject, id, t })));

  it("covers every Polity topic and only real GS topics", () => {
    const polity = GS.subjects.find((s) => s.id === "polity")!;
    expect(Object.keys(GS_DEEP.polity.topics)).toEqual(polity.topics.map((t) => t.id));
    for (const { subject, id } of deepTopics) {
      expect(GS.subjects.find((s) => s.id === subject)?.topics.map((t) => t.id), `${subject}/${id}`).toContain(id);
    }
  });

  it("each topic is a real long read with goals, sections, traps and flashcards", () => {
    for (const { id, t } of deepTopics) {
      const w = t.sections.reduce((n, s) => n + words(s.html), 0);
      expect(w, id).toBeGreaterThanOrEqual(1200);
      expect(t.minutes, id).toBe(Math.max(5, Math.round(w / 180)));
      expect(t.goals.length, id).toBeGreaterThanOrEqual(3);
      expect(t.sections.length, id).toBeGreaterThanOrEqual(5);
      expect(t.traps.length, id).toBeGreaterThanOrEqual(5);
      expect(t.current.length, id).toBeGreaterThanOrEqual(2);
      expect(t.cards.length, id).toBeGreaterThanOrEqual(8);
      expect(new Set(t.cards.map((c) => c.f)).size, id).toBe(t.cards.length);
      for (const c of t.cases ?? []) expect(c.year, `${id} ${c.name}`).toMatch(/^\d{4}$/);
    }
  });

  it("section ids are unique, safe and do not clash with the page's own ids", () => {
    for (const { id, t } of deepTopics) {
      const ids = t.sections.map((s) => s.id);
      expect(new Set(ids).size, id).toBe(ids.length);
      for (const s of ids) {
        expect(s, id).toMatch(/^[a-z][a-z0-9-]*$/);
        expect(reserved.has(s), `${id}#${s}`).toBe(false);
      }
    }
  });

  it("every section ends with a quick check whose answer is a real option", () => {
    for (const { id, t } of deepTopics) {
      for (const s of t.sections) {
        const c = s.check;
        expect(c, `${id}#${s.id}`).toBeTruthy();
        expect(new Set(c!.options).size, c!.q).toBe(c!.options.length);
        expect(c!.answer, c!.q).toBeGreaterThanOrEqual(0);
        expect(c!.answer, c!.q).toBeLessThan(c!.options.length);
        expect(c!.why, c!.q).toBeTruthy();
      }
    }
  });

  it("section HTML is safe and uses only n- classes", () => {
    for (const { id, t } of deepTopics) {
      for (const s of t.sections) {
        expect(s.html, `${id}#${s.id}`).not.toMatch(/<script|<iframe|<style|\son[a-z]+=|\sid=|\sstyle=/i);
        expect(s.html, `${id}#${s.id}`).not.toMatch(/\s(src|href)="https?:/i);
        for (const [, cls] of s.html.matchAll(/\sclass="([^"]*)"/g)) {
          for (const c of cls.split(/\s+/).filter(Boolean)) expect(c, `${id}#${s.id}`).toMatch(/^n-/);
        }
      }
    }
  });

  it("connect-the-dots links point at real topics and records its sources", () => {
    const ids = new Set(GS.subjects.flatMap((s) => s.topics.map((t) => t.id)));
    for (const { id, t } of deepTopics) for (const c of t.connect) expect(ids.has(c.topic), `${id} -> ${c.topic}`).toBe(true);
    for (const d of Object.values(GS_DEEP)) expect(d.sources.length, d.subject).toBeGreaterThanOrEqual(3);
  });
});
