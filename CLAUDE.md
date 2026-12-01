# Gyaan Labs

SSC CGL and UPSC Prelims prep app. Next.js 16 (App Router, Turbopack) + Supabase, deployed on Vercel.

- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API. Middleware is `src/proxy.ts`.
- Commands: `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test` (Vitest, includes RLS tests on PGlite), `npm run build`, `npm run test:e2e` (Playwright + axe, needs a build).
- Content lives in `content/*.json` (bundled fallback) and in Supabase. After editing JSON, run `npm run seed:sql` to regenerate `supabase/seed.sql`.
- Without Supabase env vars the app runs in device-only mode (bundled content, progress in localStorage). Keep that path working.
- Brand: Gyaan Labs. Colours and tokens are CSS variables in `src/app/globals.css`. Keep the 44px touch targets, focus styles, reduced-motion fallbacks and axe-clean pages.
- Questions and notes must be original writing, fact-checked, with a source recorded. Never paste copyrighted book or PYQ text.
- Android: Capacitor in `android/` wraps the static build from `npm run build:mobile` (`MOBILE=1`, routes are `*.mobile.tsx`, exam choice via `LocalExamProvider`). Any new screen needs a `page.mobile.tsx` too. Releases: bump `versionName`/`versionCode` in `android/app/build.gradle`; when that reaches main, the Android workflow publishes release `v<versionName>` with the APK.
