import { z } from "zod";

export const questionSchema = z.object({
  id: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/i, "Use letters, numbers and dashes"),
  exam: z.enum(["ssc", "upsc"]),
  subject: z.string().min(1).max(80),
  topic: z.string().min(1).max(120),
  question: z.string().min(5).max(2000),
  options: z.array(z.string().min(1).max(400)).length(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().max(3000).default(""),
});
export type QuestionInput = z.infer<typeof questionSchema>;

export const affairSchema = z.object({
  id: z.string().min(1).max(64),
  category: z.string().min(1).max(40),
  title: z.string().min(5).max(200),
  body: z.string().min(20).max(3000),
  check: z.object({
    question: z.string().min(5).max(500),
    options: z.array(z.string().min(1).max(200)).min(2).max(4),
    answer: z.number().int().min(0).max(3),
  }),
  exams: z.array(z.enum(["ssc", "upsc"])).min(1),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.string().url().nullable(),
});

/** Parse a CSV of questions: id,exam,subject,topic,question,A,B,C,D,answer(A-D),explanation */
export function parseQuestionCsv(csv: string): { ok: QuestionInput[]; errors: string[] } {
  const rows = splitCsv(csv.trim());
  const ok: QuestionInput[] = [];
  const errors: string[] = [];
  const start = rows[0]?.[0]?.toLowerCase() === "id" ? 1 : 0;
  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    if (r.length === 1 && !r[0]) continue;
    const [id, exam, subject, topic, question, a, b, c, d, ans, explanation = ""] = r;
    const answer = "ABCD".indexOf((ans || "").trim().toUpperCase());
    const parsed = questionSchema.safeParse({ id, exam, subject, topic, question, options: [a, b, c, d], answer, explanation });
    if (parsed.success) ok.push(parsed.data);
    else errors.push(`Row ${i + 1}: ${parsed.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`);
  }
  return { ok, errors };
}

export function splitCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); out.push(row); row = []; cell = "";
    } else cell += ch;
  }
  row.push(cell);
  out.push(row);
  return out;
}
