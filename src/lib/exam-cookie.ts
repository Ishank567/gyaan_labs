import "server-only";
import { cookies } from "next/headers";
import { isExamId, type ExamId } from "./content/types";

export const EXAM_COOKIE = "gyaan-exam";
export async function currentExam(): Promise<ExamId> {
  const v = (await cookies()).get(EXAM_COOKIE)?.value;
  return isExamId(v) ? v : "ssc";
}
