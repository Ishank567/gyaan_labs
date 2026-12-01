import type { Metadata } from "next";
import { SciView } from "@/views/notes/SciView";

export const metadata: Metadata = {
  title: "Science and tech 2026",
  description: "UPSC science and technology notes for 2026: news hooks tied to the syllabus, animated diagrams, 3D DNA and orbit models, flashcards and MCQs.",
  alternates: { canonical: "/notes/science" },
};

export default function Page() {
  return <SciView />;
}
