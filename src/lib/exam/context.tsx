"use client";
import { createContext, useContext } from "react";
import type { ExamId } from "@/lib/content/types";

export interface ExamCtx {
  exam: ExamId;
  setExam: (id: ExamId) => void;
  pending: boolean;
}
export const ExamContext = createContext<ExamCtx | null>(null);

export function useExam(): ExamCtx {
  const c = useContext(ExamContext);
  if (!c) throw new Error("useExam must be used inside an exam provider");
  return c;
}
