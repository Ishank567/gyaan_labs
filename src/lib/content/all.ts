import { bundledContent } from "./bundled";
import type { ExamContent, ExamId } from "./types";

/** Both exams' bundled content, for the static Android build. */
export const allContent = (): Record<ExamId, ExamContent> => ({ ssc: bundledContent("ssc"), upsc: bundledContent("upsc") });
