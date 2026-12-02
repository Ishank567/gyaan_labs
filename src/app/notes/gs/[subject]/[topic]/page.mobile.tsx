import { notFound } from "next/navigation";
import { deepParams, deepTopic, gsSubject } from "@/lib/notes";
import { GsDeepView } from "@/views/notes/GsDeepView";

type Props = { params: Promise<{ subject: string; topic: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return deepParams();
}

export async function generateMetadata({ params }: Props) {
  const { subject, topic } = await params;
  const t = gsSubject(subject)?.topics.find((x) => x.id === topic);
  return { title: t ? `${t.title}: in-depth notes` : "Notes" };
}

export default async function Page({ params }: Props) {
  const { subject, topic } = await params;
  if (!deepTopic(subject, topic)) notFound();
  return <GsDeepView subject={subject} topic={topic} />;
}
