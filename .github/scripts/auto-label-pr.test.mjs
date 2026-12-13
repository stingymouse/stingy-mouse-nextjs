import assert from "node:assert/strict";
import test from "node:test";
import { computeLabelsForFiles, LABEL_DEFINITIONS } from "./auto-label-pr.mjs";

test("computeLabelsForFiles classifies StingyMouse paths accurately", () => {
  const labels = computeLabelsForFiles([
    ".github/workflows/ci.yml",
    "package.json",
    "i18n/ja/common.ts",
    "lib/theme-tokens.ts",
    "components/charts/echarts-surface.tsx",
    "app/(app-shell)/login/page.tsx",
    "app/api/entity/[id]/published/route.ts",
    "tests/pages/catalog-pages.test.tsx",
  ]);

  assert.deepEqual(labels, [
    "api",
    "auth",
    "charts",
    "ci",
    "deps",
    "i18n",
    "pages",
    "tests",
    "theme",
    "ui",
  ]);

  for (const label of labels) {
    assert.ok(LABEL_DEFINITIONS[label], `Missing definition for label ${label}`);
  }
});

test("computeLabelsForFiles returns sorted unique labels for mixed CSS and CI config changes", () => {
  const labels = computeLabelsForFiles([
    "app/globals.css",
    "lighthouserc.json",
    "sonar-project.properties",
  ]);

  assert.deepEqual(labels, ["ci", "pages", "theme", "ui"]);
});

test("computeLabelsForFiles returns empty array for unrecognized root docs", () => {
  assert.deepEqual(computeLabelsForFiles(["README.md"]), []);
});
