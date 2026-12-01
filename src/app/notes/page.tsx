import type { Metadata } from "next";
import { NotesHome } from "@/views/notes/NotesHome";

export const metadata: Metadata = {
  title: "Notes",
  description: "Original UPSC GS notes for all ten subjects, EPW current affairs for GS1 to GS4, and 2026 science and tech, with animated diagrams and 3D models.",
  alternates: { canonical: "/notes" },
};

export default function Page() {
  return <NotesHome />;
}
