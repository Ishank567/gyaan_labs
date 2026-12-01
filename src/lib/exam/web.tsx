"use client";
import { useCallback, useMemo, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { setExam as saveExamCookie } from "@/app/actions/exam";
import type { ExamId } from "@/lib/content/types";
import { ExamContext } from "./context";

/** Website: the chosen exam lives in a cookie so pages render the right content on the server. */
export function WebExamProvider({ exam, children }: { exam: ExamId; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const setExam = useCallback(
    (id: ExamId) =>
      start(async () => {
        await saveExamCookie(id);
        router.refresh();
      }),
    [router],
  );
  const value = useMemo(() => ({ exam, setExam, pending }), [exam, setExam, pending]);
  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>;
}
