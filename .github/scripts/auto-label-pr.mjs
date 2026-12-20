#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";

const versionLabels = ["version:minor", "version:major"];

export const LABEL_DEFINITIONS = {
  "version:minor": {
    color: "1d76db",
    description: "Assign a minor version bump for this merged PR",
  },
  "version:major": {
    color: "b60205",
    description: "Assign a major version bump for this merged PR",
  },
  ui: {
    color: "00b3b3",
    description: "UI components, layouts, styles, and visual UX improvements",
  },
  theme: {
    color: "0b7285",
    description: "Color palette, dark mode, CSS tokens, and Ant Design theming",
  },
  i18n: {
    color: "2563eb",
    description: "Localization and translation catalogs (en, es, zh-Hant, zh-Hans, ja)",
  },
  pages: {
    color: "16a34a",
    description: "App Router pages, route handlers, and navigation",
  },
  auth: {
    color: "d97706",
    description: "Authentication, Firebase client, and account workflows",
  },
  charts: {
    color: "7c3aed",
    description: "ECharts visualizations and analytics dashboards",
  },
  api: {
    color: "0d9488",
    description: "Backend API client, data fetching, and route handlers",
  },
  tests: {
    color: "15803d",
    description: "Vitest unit, component, and page test suites",
  },
  ci: {
    color: "475569",
    description: "GitHub Actions workflows, Lighthouse CI, CodeQL, and SonarQube",
  },
  deps: {
    color: "6366f1",
    description: "Third-party package upgrades and dependency configuration",
  },
};

export function computeLabelsForFiles(files) {
  const matched = new Set();

  for (const file of files) {
    if (
      file.startsWith(".github/") ||
      file === "lighthouserc.json" ||
      file === "sonar-project.properties"
    ) {
      matched.add("ci");
    }
    if (
      file === "package.json" ||
      file === "package-lock.json"
    ) {
      matched.add("deps");
    }
    if (
      file.startsWith("tests/") ||
      file.endsWith(".test.ts") ||
      file.endsWith(".test.tsx") ||
      file.endsWith(".test.mjs") ||
      file === "vitest.config.ts" ||
      file === "vitest.config.mts"
    ) {
      matched.add("tests");
    }
    if (file.startsWith("i18n/")) {
      matched.add("i18n");
    }
    if (
      file === "app/globals.css" ||
      file.includes("theme-tokens") ||
      file.includes("theme-provider") ||
      file.includes("antd-provider") ||
      file.includes("get-request-theme")
    ) {
      matched.add("theme");
    }
    if (file.startsWith("components/charts/") || file.includes("analytics")) {
      matched.add("charts");
    }
    if (
      file.includes("auth") ||
      file.includes("firebase") ||
      file.startsWith("app/(app-shell)/login") ||
      file.startsWith("app/(app-shell)/logout") ||
      file.startsWith("app/(app-shell)/verify")
    ) {
      matched.add("auth");
    }
    if (
      file.startsWith("app/api/") ||
      file.startsWith("lib/stingy-mouse-api") ||
      file.startsWith("lib/auth-backend-client")
    ) {
      matched.add("api");
    }
    if (file.startsWith("app/") && !file.startsWith("app/api/")) {
      matched.add("pages");
    }
    if (file.startsWith("components/") || file === "app/globals.css") {
      matched.add("ui");
    }
  }

  return Array.from(matched).toSorted((a, b) => a.localeCompare(b, "en"));
}

async function runAutoLabeler() {
  const token = process.env.GITHUB_TOKEN;
  const repoFull = process.env.GITHUB_REPOSITORY;
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!token || !repoFull || !eventPath || !existsSync(eventPath)) return;

  const event = JSON.parse(readFileSync(eventPath, "utf8"));
  const prNumber = event.pull_request?.number;
  if (!Number.isSafeInteger(prNumber) || prNumber <= 0) return;

  const match = /^([a-z\d-]+)\/([a-z\d_.-]+)$/i.exec(repoFull);
  if (!match || match[2] === "." || match[2] === "..") return;

  const base = new URL(`/repos/${match[1]}/${match[2]}/`, "https://api.github.com");
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const filesUrl = new URL(`pulls/${prNumber}/files`, base);
  filesUrl.searchParams.set("per_page", "100");
  const filesRes = await fetch(filesUrl, { headers, redirect: "error" });
  if (!filesRes.ok) return;
  const filesData = await filesRes.json();
  const filenames = Array.isArray(filesData)
    ? filesData.map((file) => file.filename).filter(Boolean)
    : [];

  const labels = computeLabelsForFiles(filenames);

  const labelsEndpoint = new URL("labels", base);
  for (const label of [...labels, ...versionLabels]) {
    const def = LABEL_DEFINITIONS[label];
    if (!def) continue;
    await fetch(labelsEndpoint, {
      method: "POST",
      headers,
      redirect: "error",
      body: JSON.stringify({
        name: label,
        color: def.color,
        description: def.description,
      }),
    }).catch(() => {});
  }

  if (labels.length === 0) return;

  await fetch(new URL(`issues/${prNumber}/labels`, base), {
    method: "POST",
    headers,
    redirect: "error",
    body: JSON.stringify({ labels }),
  });
  console.log(`Applied labels [${labels.join(", ")}] to PR #${prNumber}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runAutoLabeler().catch((err) => {
    console.error("Failed to auto-label PR:", err);
  });
}
