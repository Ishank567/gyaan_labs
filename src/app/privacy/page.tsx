import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function Page() {
  return (
    <>
      <section className="hero"><p className="eyebrow">Legal</p><h1>Privacy policy</h1><p className="muted">Last updated 1 December 2026. Draft: have it reviewed before launch.</p></section>
      <div className="card prose">
        <h2>What we collect</h2>
        <p>Without an account, your progress (ticked topics, saved questions, mock results and study days) is stored only in your browser. If you sign in, we store your email address and that same progress in our database so it syncs across devices.</p>
        <p>We use privacy-friendly, cookie-less page analytics to count visits and page views. We do not sell personal data or show third-party ads.</p>
        <h2>Cookies</h2>
        <p>We set a cookie to remember which exam you chose and, if you sign in, cookies that keep you signed in. No advertising cookies.</p>
        <h2>Your choices</h2>
        <p>You can delete your progress at any time from the Account page, which removes it from your device and our database. To delete your account entirely, contact us and we will do it within 30 days.</p>
        <h2>Where data is stored</h2>
        <p>Data is stored with our hosting and database providers under the Digital Personal Data Protection Act, 2023. We keep it only as long as you have an account.</p>
      </div>
    </>
  );
}
