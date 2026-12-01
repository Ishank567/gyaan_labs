import { notFound } from "next/navigation";
import { GS, gsSubject } from "@/lib/notes";
import { GsSubjectView } from "@/views/notes/GsViews";

type Props = { params: Promise<{ subject: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return GS.subjects.map((s) => ({ subject: s.id }));
}

export async function generateMetadata({ params }: Props) {
  const s = gsSubject((await params).subject);
  return { title: s ? `${s.name} notes` : "Notes" };
}

export default async function Page({ params }: Props) {
  const { subject } = await params;
  if (!gsSubject(subject)) notFound();
  return <GsSubjectView slug={subject} />;
}
