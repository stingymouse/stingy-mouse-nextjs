import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Regression guard for an SSR outage: NewsListPage/NewsDetailPage called
 * client hooks (useAuth, useUserTypeNames) while remaining server
 * components, so every request threw "Attempted to call useAuth() from the
 * server" and the pages streamed skeleton-only HTML with zero items.
 *
 * Any *page* component that calls a client-provider hook must carry the
 * "use client" directive.
 */
const CLIENT_HOOKS = [
  "useAuth(",
  "useUserTypeNames(",
  "useLocale(",
  "useTheme(",
];

function collectTsxFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];

  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...collectTsxFiles(full));
    } else if (full.endsWith("page.tsx") && !full.includes(".test.")) {
      files.push(full);
    }
  }

  return files;
}

describe("page component client-hook boundary", () => {
  it("every page component calling client hooks declares \"use client\"", () => {
    const root = join(process.cwd(), "components", "page");
    const offenders: string[] = [];

    for (const file of collectTsxFiles(root)) {
      const source = readFileSync(file, "utf8");
      const usesClientHook = CLIENT_HOOKS.some((hook) => source.includes(hook));
      if (usesClientHook && !source.startsWith('"use client";')) {
        offenders.push(file.replace(`${process.cwd()}/`, ""));
      }
    }

    expect(offenders).toEqual([]);
  });
});