"use server";
import { cookies } from "next/headers";
import { isExamId } from "@/lib/content/types";
import { EXAM_COOKIE } from "@/lib/exam-cookie";

export async function setExam(exam: string) {
  if (!isExamId(exam)) return;
  (await cookies()).set(EXAM_COOKIE, exam, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
