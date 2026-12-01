import linksJson from "@content/notes/links.json";
import type { ExamId } from "@/lib/content/types";
import type { NotesLinks } from "./types";

/** Small index (safe for client bundles) from syllabus topics to their notes. Kept in sync with gs.json by a unit test. */
export const NOTES_LINKS = linksJson as NotesLinks;

export function notesHref(exam: ExamId, topic: string): string | null {
  if (exam === "upsc") {
    const t = NOTES_LINKS.topics[topic];
    return t ? `/notes/gs/${t.s}#${t.id}` : null;
  }
  return NOTES_LINKS.ssc[topic] ?? null;
}

export const notesKey = (set: "epw" | "sci", id: string) => `notes|${set}|${id}`;
