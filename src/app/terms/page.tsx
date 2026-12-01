import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of use", alternates: { canonical: "/terms" } };

export default function Page() {
  return (
    <>
      <section className="hero"><p className="eyebrow">Legal</p><h1>Terms of use</h1><p className="muted">Last updated 1 December 2026. Draft: have it reviewed before launch.</p></section>
      <div className="card prose">
        <p>Gyaan Labs provides study material for personal, non-commercial use. We work hard to keep it accurate, but exam patterns and facts change: always confirm against the official notification from the conducting body.</p>
        <p>You may not copy, resell or republish our questions, notes or explainers without written permission.</p>
        <p>Gyaan Labs is not affiliated with SSC, UPSC or any government body. Scores in our mock tests are estimates for practice and do not predict results.</p>
      </div>
    </>
  );
}
