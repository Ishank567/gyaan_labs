import type { Metadata } from "next";
import { EpwView } from "@/views/notes/EpwView";

export const metadata: Metadata = {
  title: "EPW current affairs 2026",
  description: "A year of EPW debates mapped to UPSC GS1 to GS4 in original words, with live diagrams, Prelims flip cards and a self-test.",
  alternates: { canonical: "/notes/epw" },
};

export default function Page() {
  return <EpwView />;
}
