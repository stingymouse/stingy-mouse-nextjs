# StingyMouse Next.js Frontend

Next.js 16 + React 19 frontend for **StingyMouse** — deal tracking, historical price analytics, item watchlists, price alerts, and community ratings for deals, items, stores, brands, and shopping events.

- **Repository**: https://github.com/stingymouse/stingy-mouse-nextjs
- **Backend API**: https://github.com/stingymouse/stingy-mouse-backend (private)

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
