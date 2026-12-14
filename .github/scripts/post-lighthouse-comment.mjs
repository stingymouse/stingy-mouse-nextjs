#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { upsertPrComment } from "./upsert-pr-comment.mjs";

export const MARKER = "<!-- stingymouse-lighthouse-bot-report -->";

const ROUTE_LABELS = new Map([
  ["/", "Root (`/`)"],
  ["/home", "Home (`/home`)"],
  ["/news-list", "Deals (`/news-list`)"],
  ["/item-list", "Items (`/item-list`)"],
  ["/site-list", "Sites (`/site-list`)"],
  ["/brand-list", "Brands (`/brand-list`)"],
  ["/event-list", "Events (`/event-list`)"],
  ["/search", "Search (`/search`)"],
  ["/login", "Login (`/login`)"],
  ["/entity-create", "Create (`/entity-create`)"],
  ["/settings", "Settings (`/settings`)"],
  ["/watch", "Watchlist (`/watch`)"],
  ["/valuation", "Valuation (`/valuation`)"],
  ["/analytics", "Analytics (`/analytics`)"],
  ["/about-us", "About (`/about-us`)"],
  ["/mission", "Mission (`/mission`)"],
  ["/faq", "FAQ (`/faq`)"],
  ["/contact", "Contact (`/contact`)"],
  ["/privacy", "Privacy (`/privacy`)"],
  ["/terms", "Terms (`/terms`)"],
  ["/cookies", "Cookies (`/cookies`)"],
]);

function scoreBadge(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return "⚪ N/A";
  }
  const pct = Math.round(Number(score) * 100);
  const icon = pct >= 90 ? "🟢" : pct >= 75 ? "🟠" : "🔴";
  return `${icon} **${pct}**`;
}

function formatMetric(value, suffix = "") {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—";
  }
  if (suffix === "s") {
    return `${(value / 1000).toFixed(2)}s`;
  }
  if (suffix === "cls") {
    return value.toFixed(3);
  }
  return `${Math.round(value)}${suffix}`;
}

function extractMetrics(entry) {
  let summary = entry?.summary ?? null;
  let lcpMs = null;
  let cls = null;

  if (entry?.jsonPath && existsSync(entry.jsonPath)) {
    try {
      const lhr = JSON.parse(readFileSync(entry.jsonPath, "utf8"));
      summary = summary ?? {
        performance: lhr.categories?.performance?.score,
        accessibility: lhr.categories?.accessibility?.score,
        "best-practices": lhr.categories?.["best-practices"]?.score,
        seo: lhr.categories?.seo?.score,
      };
      lcpMs = lhr.audits?.["largest-contentful-paint"]?.numericValue ?? null;
      cls = lhr.audits?.["cumulative-layout-shift"]?.numericValue ?? null;
    } catch {
      // Ignore unreadable individual Lighthouse JSON reports.
    }
  }

  return { summary, lcpMs, cls };
}

export function formatRouteLabel(rawUrl) {
  if (!rawUrl) return "Home (`/home`)";
  try {
    let pathname = new URL(rawUrl).pathname;
    while (pathname.length > 1 && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }
    return ROUTE_LABELS.get(pathname || "/") ?? `\`${pathname || "/"}\``;
  } catch {
    return `\`${rawUrl}\``;
  }
}

function loadManifest(env) {
  const rawManifestEnv = (env.LHCI_MANIFEST_PATH || "").trim();
  const defaultManifestPath = ".lighthouseci/manifest.json";

  if (rawManifestEnv.startsWith("[")) {
    try {
      return JSON.parse(rawManifestEnv);
    } catch {
      return null;
    }
  }

  for (const candidate of [rawManifestEnv, defaultManifestPath]) {
    if (candidate && existsSync(candidate)) {
      try {
        return JSON.parse(readFileSync(candidate, "utf8"));
      } catch {
        return null;
      }
    }
  }

  return null;
}

function loadLinks(env) {
  const rawLinksEnv = (env.LHCI_LINKS || "").trim();
  const defaultLinksPath = ".lighthouseci/links.json";

  if (rawLinksEnv.startsWith("{")) {
    try {
      return JSON.parse(rawLinksEnv) || {};
    } catch {
      return {};
    }
  }

  for (const candidate of [rawLinksEnv, defaultLinksPath]) {
    if (candidate && existsSync(candidate)) {
      try {
        return JSON.parse(readFileSync(candidate, "utf8")) || {};
      } catch {
        return {};
      }
    }
  }

  return {};
}

export function buildLighthouseMarkdown(env = process.env) {
  const linksObj = loadLinks(env);

  const manifest = loadManifest(env);
  const entries = Array.isArray(manifest)
    ? manifest.filter((item) => item && item.isRepresentativeRun !== false)
    : [];

  if (entries.length === 0) {
    return [
      MARKER,
      "## 🔦 Lighthouse CI Performance & Quality Report",
      "",
      "No Lighthouse report entries were found for this run.",
    ].join("\n");
  }

  const lines = [
    MARKER,
    "## 🔦 Lighthouse CI Performance & Quality Report",
    "",
    "| Page | Performance (`>= 75 · warn`) | LCP | CLS | Accessibility (`>= 85 · error`) | Best Practices (`>= 85 · error`) | SEO (`>= 85 · warn`) | Report |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  for (const entry of entries) {
    const { summary, lcpMs, cls } = extractMetrics(entry);
    const reportUrl = (entry.url && linksObj[entry.url]) || "";
    const reportCell = reportUrl ? `[View](${reportUrl})` : "—";

    lines.push(
      `| ${formatRouteLabel(entry.url)} | ${scoreBadge(summary?.performance)} | ${formatMetric(lcpMs, "s")} | ${formatMetric(cls, "cls")} | ${scoreBadge(summary?.accessibility)} | ${scoreBadge(summary?.["best-practices"])} | ${scoreBadge(summary?.seo)} | ${reportCell} |`,
    );
  }

  return lines.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  upsertPrComment(MARKER, buildLighthouseMarkdown()).catch(() => {
    console.error("Failed to post Lighthouse comment.");
  });
}
