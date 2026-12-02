import "server-only";
import { EPW, GS, SCIENCE, deepTopic } from "@/lib/notes";
import type { ExamContent } from "@/lib/content/types";
import type { SearchItem } from "./types";

const L = "ABCD";
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…", middot: "·", rarr: "→", times: "×", deg: "°" };

/** Plain text from trusted notes HTML: drops tags, scripts and styles, decodes common entities, collapses spaces. */
export function plain(html: string, max = 1500): string {
  const t = html
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
      e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENT[e.toLowerCase()] ?? m))
    .replace(/\s+/g, " ")
    .trim();
  return t.length > max ? `${t.slice(0, max).replace(/\s\S*$/, "")}…` : t;
}

/** Search entries for the given exams' content plus all bundled study notes. */
export function searchIndex(contents: ExamContent[]): SearchItem[] {
  const items: SearchItem[] = [];
  const affairs = new Map<string, SearchItem>();
  for (const c of contents) {
    for (const q of c.questions)
      items.push({
        k: "q", exams: [q.exam], title: q.question, sub: `${c.exam.name} · ${q.subject} · ${q.topic}`,
        text: q.options.join(" · "), href: `/practice?topic=${encodeURIComponent(q.topic)}`,
        ans: `Answer ${L[q.answer]}: ${q.options[q.answer]}. ${q.explanation}`.trim(),
      });
    for (const s of c.syllabus)
      items.push({ k: "topic", exams: [s.exam], title: s.topic, sub: `${c.exam.name} syllabus · ${s.subject}`, text: s.note, href: "/syllabus" });
    for (const a of c.affairs)
      if (!affairs.has(a.id)) affairs.set(a.id, { k: "affair", exams: a.exams, title: a.title, sub: `Current affairs · ${a.category}`, text: a.body, href: "/affairs" });
  }
  items.push(...affairs.values());
  for (const s of GS.subjects)
    for (const t of s.topics)
      items.push({ k: "note", exams: null, title: t.title, sub: `GS notes · ${s.name}`, text: plain(t.html), href: `/notes/gs/${s.id}#${t.id}` });
  for (const s of GS.subjects)
    for (const t of s.topics)
      for (const x of deepTopic(s.id, t.id)?.sections ?? [])
        items.push({ k: "note", exams: null, title: x.h, sub: `In-depth notes · ${t.title}`, text: plain(x.html, 600), href: `/notes/gs/${s.id}/${t.id}#${x.id}` });
  for (const p of EPW.papers)
    for (const t of p.topics)
      items.push({ k: "note", exams: null, title: t.title, sub: `EPW notes · ${p.title}`, text: plain(t.html, 800), href: `/notes/epw#${p.id}` });
  for (const u of SCIENCE.units)
    for (const t of u.topics)
      items.push({ k: "note", exams: null, title: t.title, sub: `Science and tech · ${u.title}`, text: plain([t.news, ...t.concepts, t.trap].join(" "), 800), href: `/notes/science#${u.id}` });
  return items;
}
