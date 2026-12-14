<!-- Use a scoped Conventional Commit title such as feat(ux): refine dark mode surfaces, fix(i18n): update Japanese labels, or ci(lighthouse): audit catalog routes. -->

## Summary & Motivation

<!-- Brief summary of what this PR changes and why -->

Closes # <!-- Link related issue, e.g. Fixes #12 -->

---

## Type of Change

- [ ] 🐛 Bug fix (non-breaking fix for an observed issue)
- [ ] ✨ New feature (non-breaking enhancement)
- [ ] 💥 Breaking change (change requiring config, API, or route updates)
- [ ] 🎨 UX / Theme / Styling / Performance improvement
- [ ] 🌐 Localization (`en`, `es`, `zh-Hant`, `zh-Hans`, `ja`)
- [ ] ⚙️ CI/CD / Build tooling / Dependencies

---

## Areas Affected

<!-- Check all that apply -->
- [ ] Theme, Dark Mode & Design Tokens (`app/globals.css`, `lib/theme-tokens.ts`, AntD provider)
- [ ] Navigation, Header & Footer
- [ ] Catalog & Search Pages (`/home`, `/news-list`, `/item-list`, `/site-list`, `/brand-list`, `/event-list`, `/search`)
- [ ] Entity Detail & Management Pages (`/news-detail`, `/item-detail`, `/site-detail`, `/brand-detail`, `/entity-create`)
- [ ] Auth & Account Pages (`/login`, `/settings`, `/verify`, `/admin`)
- [ ] Static & Editorial Pages (`/watch`, `/valuation`, `/analytics`, `/about-us`, `/mission`, `/faq`, `/contact`, policies)
- [ ] Charts & Data Visualizations (`components/charts/`)
- [ ] Translations (`i18n/`)
- [ ] Tests & CI/CD (`tests/`, `.github/`)

---

## Visual Comparison (Before vs. After)

<!-- Attach Light & Dark mode screenshots if this PR changes visual UI -->

| Before | After |
| :---: | :---: |
| *(attach screenshot)* | *(attach screenshot)* |

---

## Verification & Quality Checklist

- [ ] `npm run lint` passes with zero errors.
- [ ] `npm run typecheck` passes (`tsc --noEmit`).
- [ ] `npm run test:coverage` passes with all page and unit tests green.
- [ ] `npm run build` succeeds without a running backend.
- [ ] Verified in both **Light Mode** and **Dark Mode**.
- [ ] Checked locale parity across `en`, `es`, `zh-Hant`, `zh-Hans`, and `ja` (if user-facing copy changed).
- [ ] Checked unified border-radius variables (`--sm-radius-*`) and keyboard/screen-reader accessibility.
