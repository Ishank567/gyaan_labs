import type { ExamId } from "@/lib/content/types";
import type { SearchItem, SearchKind } from "./types";

export const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
export const terms = (q: string) => norm(q).split(/[^\p{L}\p{N}]+/u).filter((t) => t.length > 1 || /\d/.test(t));

export interface Hit { item: SearchItem; score: number }

/**
 * Every term must appear somewhere in the entry. Title matches count most, then the subtitle, then
 * the body; a title that starts with or contains the whole phrase gets a boost.
 */
export function search(items: SearchItem[], q: string, opts: { exam?: ExamId; kind?: SearchKind | null; limit?: number } = {}): Hit[] {
  const ts = terms(q);
  if (!ts.length) return [];
  const phrase = norm(q.trim());
  const hits: Hit[] = [];
  for (const item of items) {
    if (opts.kind && item.k !== opts.kind) continue;
    if (opts.exam && item.exams && !item.exams.includes(opts.exam)) continue;
    const t = norm(item.title), s = norm(item.sub), b = norm(item.text);
    let score = 0;
    let all = true;
    for (const term of ts) {
      const inT = t.includes(term), inS = s.includes(term), inB = b.includes(term);
      if (!inT && !inS && !inB) { all = false; break; }
      score += (inT ? 6 : 0) + (inS ? 3 : 0) + (inB ? 1 : 0);
    }
    if (!all) continue;
    if (t.startsWith(phrase)) score += 10;
    else if (t.includes(phrase)) score += 5;
    if (item.k === "note" || item.k === "topic") score += 1;
    hits.push({ item, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length).slice(0, opts.limit ?? 40);
}

/** A short window of the body around the first matching term, for the result line. */
export function snippet(text: string, q: string, width = 160): string {
  const ts = terms(q);
  const n = norm(text);
  let at = -1;
  for (const t of ts) { const i = n.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
  if (at < 0 || text.length <= width) return text.slice(0, width) + (text.length > width ? "…" : "");
  const start = Math.max(0, at - 50);
  return `${start > 0 ? "…" : ""}${text.slice(start, start + width).trim()}${start + width < text.length ? "…" : ""}`;
}

/** Splits text into plain and matched parts, for highlighting with <mark>. */
export function highlight(text: string, q: string): { s: string; m: boolean }[] {
  const ts = terms(q).sort((a, b) => b.length - a.length);
  if (!ts.length) return [{ s: text, m: false }];
  const n = norm(text);
  // norm() keeps string length for most text; if not (rare decomposed characters), skip highlighting.
  if (n.length !== text.length) return [{ s: text, m: false }];
  const parts: { s: string; m: boolean }[] = [];
  let i = 0;
  while (i < text.length) {
    let best = -1, len = 0;
    for (const t of ts) { const j = n.indexOf(t, i); if (j >= 0 && (best < 0 || j < best)) { best = j; len = t.length; } }
    if (best < 0) { parts.push({ s: text.slice(i), m: false }); break; }
    if (best > i) parts.push({ s: text.slice(i, best), m: false });
    parts.push({ s: text.slice(best, best + len), m: true });
    i = best + len;
  }
  return parts;
}
