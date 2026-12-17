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

- **Cloudflare Preview** commits the version bump to `package.json` and `package-lock.json` on `master` after each PR merge. It then deploys the original PR merge commit with the assigned version. The version bumps by patch unless the PR adds a changeset.
- **Cloudflare Production** deploys to `https://stingymouse.com`. In GitHub, open **Actions → Cloudflare Production → Run workflow** and select `master`. The job checks out the current `master` and builds with the version already in `package.json`.

For a larger bump, generate and commit a changeset as part of the PR.

```sh
npm run changeset -- minor "Add a saved-search page"
npm run changeset -- major "Replace the legacy search route"
```

The command creates a file under `.changeset/` with the bump type in its name. Only files added by that PR count. If it adds several changesets, the highest bump wins. The version commit removes those files when they still match the merge. A rerun reuses the PR’s existing deployment tag. The app displays the committed version locally and the assigned version in Cloudflare previews.

The preview version commit uses the `GH_TOKEN` Actions secret. Its owner must be allowed to bypass the `master` ruleset and the token must have Contents write access. The token is used for the version commit and its tag. The generated commit carries `[skip ci]` so CI, SonarQube, and Lighthouse finish on the PR merge commit without starting a duplicate run.

The [Deployments wiki](https://github.com/stingymouse/stingy-mouse-nextjs/wiki/Deployments) lists the latest successful production deployment and the preview for each PR, with links to their commits and Actions runs.

Both workflows run `npm run cf-build` to create `.open-next/worker.js` before running Wrangler. Set `CLOUDFLARE_ACCOUNT_ID` as a repository Actions variable or secret and store the Workers Editor token as the `CLOUDFLARE_API_TOKEN` secret. If both account ID settings exist, the variable takes precedence. [Cloudflare Workers permissions](https://developers.cloudflare.com/workers/authorization/workers/)

Add the app's [`NEXT_PUBLIC_` build settings](#2-configure-environment-variables) as GitHub Actions repository variables. The production workflow requires the backend origin and the Firebase API key, auth domain, project ID, and app ID.

To use GitHub Actions for deployments, disconnect the Worker's Git integration in **Cloudflare → Worker → Settings → Builds** before merging. That integration runs its own deployments, and a dashboard build command of `npm run build` produces only the Next.js output. If testing the dashboard integration, use `npm run cf-build` as its build command. [Cloudflare Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
