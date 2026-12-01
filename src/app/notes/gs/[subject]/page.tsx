import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GS, gsSubject } from "@/lib/notes";
import { GsSubjectView } from "@/views/notes/GsViews";

type Props = { params: Promise<{ subject: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return GS.subjects.map((s) => ({ subject: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = gsSubject((await params).subject);
  if (!s) return {};
  return {
    title: `${s.name} notes`,
    description: `UPSC Prelims ${s.name} notes: ${s.topics.length} topics with PYQ weightage, diagrams and a quick quiz.`,
    alternates: { canonical: `/notes/gs/${s.id}` },
  };
}

export default async function Page({ params }: Props) {
  const { subject } = await params;
  if (!gsSubject(subject)) notFound();
  return <GsSubjectView slug={subject} />;
}
