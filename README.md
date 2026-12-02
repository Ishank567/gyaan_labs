# Gyaan Labs

**Padho · Samjho · Selection pao.** A mobile-first web app (PWA) for SSC CGL and UPSC Prelims: syllabus tracker with revision notes, full study notes (UPSC GS, EPW current affairs, science and tech), practice questions with solutions, timed mock tests with negative marking and an OMR answer sheet, a daily current affairs digest, and saved questions for revision.

Built with Next.js 16, React 19, TypeScript and Supabase. Animation uses Motion, anime.js and three.js (a 3D study desk on the home screen), with reduced-motion fallbacks throughout.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
```

With no environment variables the app runs in **device-only mode**: content comes from `content/*.json` and progress is stored in the browser. Add Supabase to turn on accounts, cloud sync and the content admin.

## Go live (about 20 minutes)

### 1. Supabase (database and sign-in)

1. Create a project at [supabase.com](https://supabase.com) (region: Mumbai, `ap-south-1`).
2. In **SQL Editor**, run `supabase/migrations/20261201000000_init.sql`, then `supabase/seed.sql`. Or with the CLI: `supabase link` then `supabase db push` and `psql < supabase/seed.sql`.
3. In **Authentication → Providers**, keep Email on. To offer Google sign-in, enable Google and paste a Google OAuth client ID and secret.
4. In **Authentication → URL Configuration**, set Site URL to your domain and add `https://YOUR-DOMAIN/auth/callback` to Redirect URLs (also `http://localhost:3000/auth/callback` for local work).
5. Copy the project URL and the `anon` public key from **Project settings → API**.

### 2. Vercel (hosting)

1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new). The defaults are correct.
2. Add the environment variables from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your final domain, used for SEO and sign-in links)
   - `NEXT_PUBLIC_CONTACT_EMAIL` (optional, shown in the footer)
3. Deploy, then add your domain under **Settings → Domains**.
4. Turn on **Analytics** in the Vercel project (cookie-less page analytics, already wired in).

### 3. Make yourself an admin

Sign in once on the live site, then run in the Supabase SQL Editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Use `'editor'` for people who should add and review content but nothing else. The admin lives at `/admin`.

## Content workflow

- Add questions one at a time or paste CSV at `/admin` (`id,exam,subject,topic,question,A,B,C,D,answer,explanation`).
- New questions land in **Needs review**. A second person checks the facts and the answer, then publishes. Record a source for each question.
- Current affairs explainers are written in our own words from official sources (PIB, ministries, RBI) and link to the source.
- Write original material only. Books, coaching notes and PYQ papers are references for facts, not text to copy.
- Study notes live in `content/notes/` (`gs.json`, `epw.json`, `science.json`) with images under `public/media/notes/`. They ship with the app (web and Android) and are not stored in Supabase. `links.json` maps each syllabus topic to its notes; `npm test` checks it stays in sync, that every image exists and that the notes HTML only uses `n-` classes. Each notes page has its own scoped stylesheet in `src/styles/`.
- Published changes appear on the site within seconds (the content cache is revalidated on every admin save).

## Quality checks

```bash
npm run lint
npm run typecheck
npm test           # unit tests, content integrity, and row-level security tests on an in-memory Postgres
npm run build
npm run test:e2e   # Playwright on a phone and a dark-mode desktop, with axe accessibility scans
```

GitHub Actions runs all of these on every pull request.

## Project layout

```
content/            bundled exam data (fallback and seed source); content/notes/ holds the study notes
public/             icons, Open Graph image, service worker
scripts/            seed generator
src/app/            routes (Today, syllabus, notes, practice, mock, affairs, saved, login, account, admin, legal pages)
src/components/     header, intro tour, 3D hero, charts, question card, illustrations
src/lib/            content loading, scoring, stats, progress sync, Supabase clients
src/views/          client screens
supabase/           migration and generated seed
tests/, e2e/        Vitest and Playwright suites
```

## Android app

`android/` is a Capacitor project that wraps an **offline build** of the app: all screens, bundled questions and notes, and progress stored on the phone, no server needed.

- `npm run build:mobile` makes the static bundle in `out/` (only `*.mobile.tsx` route files are used in that build).
- `npx cap sync android` copies it into the Android project; open `android/` in Android Studio to run it on a device.
- GitHub Actions (`.github/workflows/android.yml`) builds the APK on pull requests that touch the app and, when a change reaches `main`, publishes a GitHub release named after `versionName` (once per version) with the APK attached. Publishing a release or pushing a `v*` tag by hand also works.
- Bump `versionCode` and `versionName` in `android/app/build.gradle` for each release.

Release APKs are signed with one permanent key held in GitHub secrets, so updates install over the previous version; see [docs/android-signing.md](docs/android-signing.md). Without the secrets the workflow falls back to a debug key. For Google Play you also need a Play Console account and an `.aab` from `./gradlew bundleRelease` (the same key can be the upload key). Choose the final `appId` in `capacitor.config.ts` before the first Play upload; it cannot change afterwards.

## Before launch

- Have the privacy policy and terms reviewed (they are drafts).
- Expand the question bank: the seed has 317 original questions (27 SSC, 290 UPSC) and 8 mocks, including three full-length UPSC GS mocks.
- Payments (Razorpay) are not built yet.
