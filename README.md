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

- **Cloudflare Preview** runs after a PR merges into `master`, the repository's default branch. The Actions run summary links to that PR's preview, such as `https://pr-38.staging.stingymouse.com` and `https://pr-38-stingy-mouse-nextjs.jingcai86.workers.dev` when both hosts are enabled in Cloudflare.
- **Cloudflare Production** deploys to `https://stingymouse.com`. In GitHub, open **Actions → Cloudflare Production → Run workflow** and select `master`.

Set `CLOUDFLARE_ACCOUNT_ID` as a GitHub Actions repository variable or secret. If both are set, the variable takes precedence. Store `CLOUDFLARE_API_TOKEN` as an Actions repository secret. The token needs Workers Editor access to `stingy-mouse-nextjs` in that account. The preview workflow uses GitHub's built-in token to look up the merged PR. [Cloudflare Workers permissions](https://developers.cloudflare.com/workers/authorization/workers/)

Add the `NEXT_PUBLIC_` values from [Configure environment variables](#2-configure-environment-variables) to GitHub Actions repository variables. Next.js reads them during the build. For production, the backend origin and Firebase API key, auth domain, project ID, and app ID must be set.

For manual-only production releases, disconnect the Worker's Git integration under **Settings → Builds** in Cloudflare. The production and preview domains are managed in the Worker's **Domains** settings.
