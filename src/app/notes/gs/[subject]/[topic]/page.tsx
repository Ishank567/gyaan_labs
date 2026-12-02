import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deepParams, deepTopic, gsSubject } from "@/lib/notes";
import { GsDeepView } from "@/views/notes/GsDeepView";

type Props = { params: Promise<{ subject: string; topic: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return deepParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject, topic } = await params;
  const s = gsSubject(subject);
  const t = s?.topics.find((x) => x.id === topic);
  const d = deepTopic(subject, topic);
  if (!s || !t || !d) return {};
  return {
    title: `${t.title}: in-depth notes`,
    description: `UPSC ${s.name} notes on ${t.title}: ${d.sections.length} sections with quick checks, exam traps, flashcards and a Mains frame.`,
    alternates: { canonical: `/notes/gs/${s.id}/${t.id}` },
  };
}

export default async function Page({ params }: Props) {
  const { subject, topic } = await params;
  if (!deepTopic(subject, topic)) notFound();
  return <GsDeepView subject={subject} topic={topic} />;
}
