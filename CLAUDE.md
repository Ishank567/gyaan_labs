# Gyaan Labs

SSC CGL and UPSC Prelims prep app. Next.js 16 (App Router, Turbopack) + Supabase, deployed on Vercel.

- Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API. Middleware is `src/proxy.ts`.
- Commands: `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test` (Vitest, includes RLS tests on PGlite), `npm run build`, `npm run test:e2e` (Playwright + axe, needs a build).
- Content lives in `content/*.json` (bundled fallback) and in Supabase. After editing JSON, run `npm run seed:sql` to regenerate `supabase/seed.sql`.
- Without Supabase env vars the app runs in device-only mode (bundled content, progress in localStorage). Keep that path working.
- Brand: Gyaan Labs. Colours and tokens are CSS variables in `src/app/globals.css`. Keep the 44px touch targets, focus styles, reduced-motion fallbacks and axe-clean pages.
- Questions and notes must be original writing, fact-checked, with a source recorded. Never paste copyrighted book or PYQ text.
- Study notes are bundled only: `content/notes/*.json` (HTML bodies, every class prefixed `n-`), images in `public/media/notes/`, pages under `src/app/notes/`. Each set's CSS is scoped under `.nb-gs`, `.nb-epw` or `.nb-sci`; client "enhancer" components add the animations and 3D after render. Keep `links.json` in sync with `gs.json` (a unit test checks it).
- In-depth GS notes: `content/notes/deep/<subject>.json` (one long page per topic at `/notes/gs/<subject>/<topic>`, rendered by `GsDeepView`). Every section needs a quick check; section ids must not clash with the page's own ids. A new subject must be added to `GS_DEEP` in `src/lib/notes/index.ts` and to the deep-notes tests in `tests/unit/notes.test.ts`.
- Android: Capacitor in `android/` wraps the static build from `npm run build:mobile` (`MOBILE=1`, routes are `*.mobile.tsx`, exam choice via `LocalExamProvider`). Any new screen needs a `page.mobile.tsx` too. Releases: bump `versionName`/`versionCode` in `android/app/build.gradle`; when that reaches main, the Android workflow publishes release `v<versionName>` with the APK.
