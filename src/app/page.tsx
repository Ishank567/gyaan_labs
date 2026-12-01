import { getExamContent } from "@/lib/content";
import { currentExam } from "@/lib/exam-cookie";
import { HomeView } from "@/views/HomeView";

export default async function Home() {
  const c = await getExamContent(await currentExam());
  return <HomeView exam={c.exam} syllabus={c.syllabus} questions={c.questions.map(({ id, topic, answer }) => ({ id, topic, answer }))} />;
}
