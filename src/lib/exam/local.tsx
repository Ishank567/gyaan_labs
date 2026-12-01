"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { isExamId, type ExamId } from "@/lib/content/types";
import { ExamContext } from "./context";

const KEY = "gyaan-exam";

/** Android app (static build): the chosen exam is kept on the device. */
export function LocalExamProvider({ children }: { children: ReactNode }) {
  const [exam, setState] = useState<ExamId>("ssc");
  useEffect(() => {
    try {
      const v = localStorage.getItem(KEY);
      // localStorage is only readable after hydration, so this state is set in an effect on purpose.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (isExamId(v)) setState(v);
    } catch {
      /* storage blocked */
    }
  }, []);
  const setExam = useCallback((id: ExamId) => {
    setState(id);
    try { localStorage.setItem(KEY, id); } catch { /* ignore */ }
  }, []);
  const value = useMemo(() => ({ exam, setExam, pending: false }), [exam, setExam]);
  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>;
}
