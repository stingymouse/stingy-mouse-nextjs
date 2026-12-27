import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function readRepoFile(...segments: string[]) {
  return fs.readFileSync(path.join(ROOT, ...segments), "utf8");
}

describe("dark-mode contrast guards", () => {
  it("does not use broad substring selectors for bg-white or border-white in globals.css", () => {
    const css = readRepoFile("app", "globals.css");

    expect(css).not.toContain('[class*="bg-white"]');
    expect(css).not.toContain('[class*="border-white"]');
    expect(css).toContain('[class~="bg-white"]:not([data-preserve-light]):not([class*="dark:bg-"])');
    expect(css).toContain('[class~="border-white"]:not([class*="dark:border-"])');
  });

  it("uses explicit high-contrast styling on active search tab count badges", () => {
    const src = readRepoFile("components", "page", "search", "search-page.tsx");

    expect(src).toContain(
      "bg-[#0c2f31]/25 text-[var(--sm-primary-contrast)] dark:bg-white/30 dark:text-[var(--sm-primary-contrast)]",
    );
  });

  it("avoids unguarded light-only surfaces in DM bubbles, watchlist badges, and taxonomy labels", () => {
    const dm = readRepoFile("components", "page", "user", "user-direct-message-panel.tsx");
    const watchlist = readRepoFile("components", "page", "user", "watchlist-page-parts.tsx");
    const taxonomy = readRepoFile("components", "page", "taxonomy", "taxonomy-manager.tsx");

    expect(dm).not.toContain("bg-[#daf6f4]");
    expect(watchlist).not.toMatch(/\bbg-slate-100\b/);
    expect(watchlist).not.toMatch(/\bbg-emerald-50\b/);
    expect(taxonomy).not.toContain("text-neutral-700");
    expect(taxonomy).not.toContain("text-neutral-600");
  });

  it("declares light dark color-scheme meta tag in root layout", () => {
    const layout = readRepoFile("app", "layout.tsx");

    expect(layout).toContain('<meta name="color-scheme" content="light dark" />');
  });
});
