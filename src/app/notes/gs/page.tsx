import type { Metadata } from "next";
import { GsOverviewView } from "@/views/notes/GsViews";

export const metadata: Metadata = {
  title: "UPSC GS notes",
  description: "UPSC Prelims GS notes for 10 subjects and 83 topics, with PYQ weightage, timelines, flowcharts, a 3D Earth and animated infographics.",
  alternates: { canonical: "/notes/gs" },
};

export default function Page() {
  return <GsOverviewView />;
}
