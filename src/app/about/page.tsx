import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About", description: "What Gyaan Labs is, who writes the content, and how questions are checked.", alternates: { canonical: "/about" } };

export default function Page() {
  return (
    <>
      <section className="hero"><p className="eyebrow">About</p><h1>Padho, samjho, selection pao</h1></section>
      <div className="card prose">
        <p>Gyaan Labs helps aspirants prepare for SSC CGL and UPSC Prelims in one place: a syllabus tracker with short revision notes, practice questions with explanations, timed mock tests with real negative marking, and a daily current affairs digest.</p>
        <h2>How content is made</h2>
        <p>Every question and note is written by our team in our own words. Facts are checked against official sources such as NCERT textbooks, the Constitution of India, PIB releases and RBI publications, and each question is reviewed by a second person before it goes live. If you spot a mistake, tell us and we will fix it quickly.</p>
        <h2>Your data</h2>
        <p>You can use Gyaan Labs without an account; progress then stays on your device. Signing in only syncs your progress across devices. Read the <Link href="/privacy">privacy policy</Link>.</p>
        <p>Gyaan Labs is not affiliated with the Staff Selection Commission or the Union Public Service Commission.</p>
      </div>
    </>
  );
}
