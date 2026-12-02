import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/Header";
import { Intro } from "@/components/Intro";
import { PageEnter } from "@/components/PageEnter";
import { MotionEffects } from "@/components/MotionEffects";
import { ContinuePill } from "@/components/ContinuePill";
import { NativeShell } from "@/components/NativeShell";
import { ProgressProvider } from "@/lib/progress/provider";
import { LocalExamProvider } from "@/lib/exam/local";

/* Root layout for the Android app (static export, see `npm run build:mobile`). Works fully offline. */
export const metadata: Metadata = {
  title: { default: "Gyaan Labs", template: "%s · Gyaan Labs" },
  description: "SSC CGL and UPSC Prelims preparation.",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Outfit:wght@500;600;700;800&family=Poppins:wght@500;600;700&family=Noto+Serif:wght@400;600&family=Doto:wght@700;800&family=Noto+Serif+Devanagari:wght@500;600&display=swap" />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <ProgressProvider>
          <LocalExamProvider>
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
                </nav>
                <p style={{ margin: "var(--s2) 0 0" }}>Gyaan Labs · Padho · Samjho · Selection pao.</p>
              </div>
            </footer>
            <Intro />
            <MotionEffects />
          <ContinuePill />
            <NativeShell />
          </LocalExamProvider>
        </ProgressProvider>
      </body>
    </html>
  );
}
