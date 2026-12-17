# StingyMouse Next.js Frontend

Next.js 16 + React 19 frontend for **StingyMouse** — deal tracking, historical price analytics, item watchlists, price alerts, and community ratings for deals, items, stores, brands, and shopping events.

- **Repository**: https://github.com/stingymouse/stingy-mouse-nextjs

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5
- **UI & Styling**: Ant Design 6, Tailwind CSS 4, Font Awesome
- **Data Visualization**: Apache ECharts 6
- **Auth**: Firebase Authentication (Email/Password + Google, Facebook, Twitter, GitHub)
- **Internationalization**: Bilingual `en` and `zh-Hant`
- **Testing**: Vitest 4 + Testing Library

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create `.env.local` in the project root with your backend API origin and Firebase web config:

```env
NEXT_PUBLIC_BACKEND_ORIGIN=http://localhost:8080
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=...
```

### 3. Run locally

```bash
npm run dev
```

Open http://localhost:3000 in your browser (with the NestJS backend running on port `8080`).

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npm test` — Run the Vitest test suite

## Cloudflare Workers deployments

- **Cloudflare Preview** assigns a semantic build version after each PR merges to `master`. Add `version:minor` for a backward-compatible feature or `version:major` for a breaking change in the PR sidebar before merging. With neither label, the bump is a patch. If both labels are present, the major bump wins.
- **Cloudflare Production** promotes the saved build to `https://stingymouse.com`. Open **Actions → Cloudflare Production → Run workflow**, and select `master`. The job uses the successful preview for the exact `master` commit it checks out.

Git deployment tags record the assigned versions, and a rerun reuses the PR's version. Each successful preview publishes a GitHub Actions artifact with its OpenNext Worker, static assets, and deployment configuration. Production uploads the selected artifact, so the preview and production footers show the same version. If that preview is still running, wait for it to finish. If its artifact expired, rerun the preview. The [Deployments wiki](https://github.com/stingymouse/stingy-mouse-nextjs/wiki/Deployments) records the versions and artifact IDs.

Set `CLOUDFLARE_ACCOUNT_ID` as a repository Actions variable or secret and store the Workers Editor token as the `CLOUDFLARE_API_TOKEN` secret. If both account ID settings exist, the variable takes precedence. [Cloudflare Workers permissions](https://developers.cloudflare.com/workers/authorization/workers/)

Add the app's [`NEXT_PUBLIC_` build settings](#2-configure-environment-variables) as GitHub Actions repository variables. OpenNext builds the preview and production bundle with the same backend origin and Firebase settings. Configure these public settings for both environments before promoting a build.

To use GitHub Actions for deployments, disconnect the Worker's Git integration in **Cloudflare → Worker → Settings → Builds** before merging. That integration runs its own deployments, and a dashboard build command of `npm run build` produces only the Next.js output. If testing the dashboard integration, use `npm run cf-build` as its build command. [Cloudflare Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
