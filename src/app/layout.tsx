import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Intro } from "@/components/Intro";
import { PageEnter } from "@/components/PageEnter";
import { MotionEffects } from "@/components/MotionEffects";
import { ContinuePill } from "@/components/ContinuePill";
import { AppChrome } from "@/components/AppChrome";
import { ProgressProvider } from "@/lib/progress/provider";
import { WebExamProvider } from "@/lib/exam/web";
import { currentExam } from "@/lib/exam-cookie";
import { SITE_URL } from "@/lib/supabase/env";

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
const DESCRIPTION =
  "Free SSC CGL and UPSC Prelims preparation: syllabus tracker with revision notes, practice questions with solutions, timed mock tests with negative marking, and a daily current affairs digest.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Gyaan Labs: SSC CGL and UPSC Prelims preparation", template: "%s · Gyaan Labs" },
  description: DESCRIPTION,
  applicationName: "Gyaan Labs",
  keywords: ["SSC CGL", "UPSC Prelims", "mock test", "current affairs", "syllabus", "PYQ", "competitive exams", "India"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Gyaan Labs", title: "Gyaan Labs", description: DESCRIPTION, images: [{ url: "/og.png", width: 1200, height: 630, alt: "Gyaan Labs: Padho, samjho, selection pao" }], locale: "en_IN" },
  twitter: { card: "summary_large_image", title: "Gyaan Labs", description: DESCRIPTION, images: ["/og.png"] },
  icons: { icon: [{ url: "/icons/gyaan-icon-32.png", sizes: "32x32" }, { url: "/icons/icon-192.png", sizes: "192x192" }], apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Gyaan Labs", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F4F5" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0B" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "Gyaan Labs",
  url: SITE_URL,
  logo: `${SITE_URL}/icons/icon-512.png`,
  slogan: "Padho · Samjho · Selection pao",
  description: DESCRIPTION,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const exam = await currentExam();
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Outfit:wght@500;600;700;800&family=Poppins:wght@500;600;700&family=Noto+Serif:wght@400;600&family=Doto:wght@700;800&family=Noto+Serif+Devanagari:wght@500;600&display=swap"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <ProgressProvider>
          <WebExamProvider exam={exam}>
          <Header />
          <main className="wrap" id="main" tabIndex={-1}>
            <PageEnter>{children}</PageEnter>
          </main>
          <footer className="site-foot">
            <div className="wrap">
              <nav aria-label="Footer">
                <Link href="/about">About</Link>
                <Link href="/privacy">Privacy</Link>
                <Link href="/terms">Terms</Link>
                {CONTACT && <a href={`mailto:${CONTACT}`}>Contact</a>}
              </nav>
              <p style={{ margin: "var(--s2) 0 0" }}>© {new Date().getFullYear()} Gyaan Labs. Padho · Samjho · Selection pao.</p>
            </div>
          </footer>
          <Intro />
          <MotionEffects />
          <ContinuePill />
          <AppChrome />
          </WebExamProvider>
        </ProgressProvider>
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
