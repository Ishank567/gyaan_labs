"use server";
import { revalidateTag } from "next/cache";
import { currentUser, serverClient } from "@/lib/supabase/server";
import { CONTENT_TAG } from "@/lib/content";
import { affairSchema, parseQuestionCsv, questionSchema } from "@/lib/content/schema";

export interface ActionState { ok: boolean; message: string }

async function guard() {
  const { user, isAdmin } = await currentUser();
  const sb = await serverClient();
  if (!sb || !user || !isAdmin) throw new Error("Not allowed");
  return { sb, user };
}
const refresh = () => revalidateTag(CONTENT_TAG, { expire: 0 });

export async function saveQuestion(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const { sb, user } = await guard();
    const parsed = questionSchema.safeParse({
      id: String(form.get("id") ?? "").trim(),
      exam: form.get("exam"),
      subject: String(form.get("subject") ?? "").trim(),
      topic: String(form.get("topic") ?? "").trim(),
      question: String(form.get("question") ?? "").trim(),
      options: [0, 1, 2, 3].map((i) => String(form.get(`o${i}`) ?? "").trim()),
      answer: Number(form.get("answer")),
      explanation: String(form.get("explanation") ?? "").trim(),
    });
    if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
    const status = form.get("status") === "published" ? "published" : "review";
    const source = String(form.get("source") ?? "").trim() || null;
    const { error } = await sb.from("questions").upsert({ ...parsed.data, status, source, created_by: user.id });
    if (error) return { ok: false, message: error.message };
    refresh();
    return { ok: true, message: `Saved ${parsed.data.id} as ${status}.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function importQuestions(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const { sb, user } = await guard();
    const { ok, errors } = parseQuestionCsv(String(form.get("csv") ?? ""));
    if (errors.length) return { ok: false, message: `Nothing imported. Fix these rows first: ${errors.slice(0, 5).join(" | ")}${errors.length > 5 ? ` (+${errors.length - 5} more)` : ""}` };
    if (!ok.length) return { ok: false, message: "No rows found." };
    const status = form.get("status") === "published" ? "published" : "review";
    const { error } = await sb.from("questions").upsert(ok.map((q) => ({ ...q, status, created_by: user.id })));
    if (error) return { ok: false, message: error.message };
    refresh();
    return { ok: true, message: `Imported ${ok.length} question${ok.length > 1 ? "s" : ""} as ${status}.` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}

export async function setQuestionStatus(id: string, status: "published" | "review" | "draft") {
  const { sb } = await guard();
  await sb.from("questions").update({ status }).eq("id", id);
  refresh();
}

export async function deleteQuestion(id: string) {
  const { sb } = await guard();
  await sb.from("questions").delete().eq("id", id);
  refresh();
}

export async function saveAffair(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const { sb } = await guard();
    const exams = form.getAll("exams").map(String);
    const parsed = affairSchema.safeParse({
      id: String(form.get("id") ?? "").trim() || `ca-${Date.now()}`,
      category: String(form.get("category") ?? "").trim(),
      title: String(form.get("title") ?? "").trim(),
      body: String(form.get("body") ?? "").trim(),
      check: {
        question: String(form.get("cq") ?? "").trim(),
        options: [0, 1, 2, 3].map((i) => String(form.get(`co${i}`) ?? "").trim()).filter(Boolean),
        answer: Number(form.get("ca")),
      },
      exams,
      publishedOn: String(form.get("publishedOn") ?? ""),
      source: String(form.get("source") ?? "").trim() || null,
    });
    if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
    const a = parsed.data;
    if (a.check.answer >= a.check.options.length) return { ok: false, message: "The correct option must be one of the filled options." };
    const { error } = await sb.from("affairs").upsert({
      id: a.id, category: a.category, title: a.title, body: a.body, check_question: a.check, exams: a.exams,
      published_on: a.publishedOn, source: a.source, published: form.get("published") === "on",
    });
    if (error) return { ok: false, message: error.message };
    refresh();
    return { ok: true, message: `Saved "${a.title}".` };
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
}
