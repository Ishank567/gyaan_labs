import "server-only";
import gsJson from "@content/notes/gs.json";
import epwJson from "@content/notes/epw.json";
import scienceJson from "@content/notes/science.json";
import studyJson from "@content/notes/gs-study.json";
import pyqJson from "@content/notes/gs-pyq.json";
import deepPolity from "@content/notes/deep/polity.json";
import type { DeepSubject, EpwNotes, GsNotes, GsPyq, GsStudy, SciNotes } from "./types";

/* Server-only: these files are large, so they stay out of client bundles. Pages render them
   on the server (or at build time for the Android app) and send plain HTML. */
export const GS = gsJson as GsNotes;
export const EPW = epwJson as EpwNotes;
export const SCIENCE = scienceJson as SciNotes;
export const GS_STUDY = studyJson as GsStudy;
export const GS_PYQ = pyqJson as GsPyq;
/** Prelims questions on the themes a topic covers, summed. */
export const pyqCount = (subject: string, topicId: string) => (GS_PYQ.subjects[subject] ?? []).filter((t) => t.topic === topicId).reduce((n, t) => n + t.n, 0);

/** Full study notes, one file per GS subject. Subjects are added in batches. */
export const GS_DEEP: Record<string, DeepSubject> = Object.fromEntries(
  [deepPolity as DeepSubject].map((d) => [d.subject, d]),
);
export const deepTopic = (subject: string, topicId: string) => GS_DEEP[subject]?.topics[topicId] ?? null;
/** Every topic that has full notes, in syllabus order, for static params and links. */
export const deepParams = () =>
  GS.subjects.flatMap((s) => s.topics.filter((t) => deepTopic(s.id, t.id)).map((t) => ({ subject: s.id, topic: t.id })));
/** Finds a GS topic by id in any subject. */
export const gsTopic = (topicId: string) => {
  for (const s of GS.subjects) {
    const t = s.topics.find((x) => x.id === topicId);
    if (t) return { s, t };
  }
  return null;
};

export const gsSubject = (slug: string) => GS.subjects.find((s) => s.id === slug) ?? null;
export const notesCounts = () => ({
  gsTopics: GS.subjects.reduce((n, s) => n + s.topics.length, 0),
  gsSubjects: GS.subjects.length,
  epwTopics: EPW.papers.reduce((n, p) => n + p.topics.length, 0),
  sciTopics: SCIENCE.units.reduce((n, u) => n + u.topics.length, 0),
});
