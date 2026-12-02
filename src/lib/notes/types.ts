/** Shapes of the bundled revision notes in content/notes/*.json. Topic bodies are trusted, Gyaan-written HTML. */
export type Weight = "High" | "Medium" | "Low";

export interface GsTopic {
  id: string;
  num: string;
  title: string;
  weight: Weight;
  /** Exact topic name in content/syllabus.json (UPSC), so notes and the tracker share progress. */
  syllabusTopic: string;
  html: string;
}
export interface GsSubject {
  id: string;
  /** Subject name in content/syllabus.json. */
  name: string;
  title: string;
  intro: string;
  trend: string;
  topics: GsTopic[];
  /** Blocks after the topics, such as the subject's quick quiz. */
  extras: string[];
}
export interface Infographic { subject: string; title: string; poster: string; video: string; label: string }
export interface GsNotes {
  overview: { title: string; intro: string; donut: string; heatmap: string };
  infographicsIntro: string;
  infographics: Infographic[];
  source: string;
  subjects: GsSubject[];
}

export interface EpwTopic {
  id: string;
  full: boolean;
  no: string;
  title: string;
  syllabus: string;
  image: { src: string; alt: string; caption: string; w: number; h: number } | null;
  html: string;
}
export interface EpwPaper { id: string; title: string; intro: string; extras: string[]; topics: EpwTopic[] }
export interface EpwNotes {
  hero: { eyebrow: string; title: string; lede: string; stats: { n: number; label: string }[] };
  tabs: { id: string; label: string }[];
  papers: EpwPaper[];
  prelims: { title: string; intro: string };
  test: { title: string; intro: string };
  source: string;
  facts: { name: string; kind: string; fact: string; paper: string; issue: string }[];
  quiz: { q: string; options: string[]; answer: number; why: string }[];
}

export interface SciTopic {
  id: string;
  /** "p" Prelims, "m" GS3 Mains, "pm" both. */
  tags: string;
  title: string;
  anim: string | null;
  news: string;
  concepts: string[];
  table: string[][] | null;
  trap: string;
  mains: string;
  photo: { src: string; alt: string; w: number; h: number } | null;
}
export interface SciNotes {
  brand: string;
  words: { t: string; yr: boolean }[];
  intro: string;
  stats: { n: number; label: string; id: string | null }[];
  helix: string;
  source: string;
  units: { id: string; syl: string; title: string; q: string; topics: SciTopic[] }[];
  anims: Record<string, { cap: string; svg: string; controls: { label: string; state: string }[] | null }>;
  flashcards: { front: string; back: string }[];
  quiz: { q: string; options: string[]; answer: number; why: string }[];
}

export interface NotesLinks {
  subjects: { slug: string; name: string; title: string; count: number }[];
  topics: Record<string, { s: string; id: string }>;
  ssc: Record<string, string>;
}

export interface McQ { q: string; options: string[]; answer: number; why: string }
/** Exam layer for one GS topic, from content/notes/gs-study.json. Plain text, rendered by React. */
export interface GsStudyTopic {
  /** Four must-know lines for a 30-second revision. */
  recap: string[];
  /** How UPSC usually frames questions on the topic. */
  asks: string;
  /** A Gyaan practice Mains question and a four-step answer frame. */
  mains: { paper: string; q: string; frame: string[] };
  quiz: McQ[];
}
export interface GsStudy { source: string; topics: Record<string, GsStudyTopic> }

/** Prelims question counts by theme, from content/notes/gs-pyq.json. */
export interface PyqTheme { theme: string; n: number; topic: string }
export interface GsPyq { source: string; years: string; subjects: Record<string, PyqTheme[]> }

/** One section of a topic's full notes. `html` is trusted, Gyaan-written HTML using the n- classes. */
export interface DeepSection {
  id: string;
  h: string;
  html: string;
  /** A one-question check after the section (retrieval practice). */
  check?: McQ;
}
/** Full study notes for one GS topic, from content/notes/deep/<subject>.json. */
export interface DeepTopic {
  /** Estimated reading time in minutes. */
  minutes: number;
  /** "By the end of this page you can..." */
  goals: string[];
  sections: DeepSection[];
  /** Landmark cases or key documents: name, year and what was held. */
  cases?: { name: string; year: string; held: string }[];
  /** Statements UPSC uses to trap you, each with the correct position. */
  traps: string[];
  hook?: string;
  /** Developments from 2023 onwards worth knowing for the exam. */
  current: string[];
  /** Links to other GS topics, by topic id, with the reason. */
  connect: { topic: string; why: string }[];
  /** Flashcards: front (question or term) and back (answer). */
  cards: { f: string; b: string }[];
}
export interface DeepSubject { subject: string; sources: string[]; topics: Record<string, DeepTopic> }
