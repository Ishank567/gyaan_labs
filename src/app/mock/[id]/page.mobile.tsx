import { ByExam } from "@/views/ByExam";
import { allContent } from "@/lib/content/all";
import { MOCKS } from "@/lib/content/bundled";

export const metadata = { title: "Test" };
export const dynamicParams = false;
export function generateStaticParams() {
  return [...MOCKS.map((m) => ({ id: m.id })), { id: "drill" }];
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ByExam view="test" data={allContent()} mockId={id} />;
}
