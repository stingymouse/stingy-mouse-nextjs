import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  buildLighthouseMarkdown,
  formatRouteLabel,
  MARKER,
} from "./post-lighthouse-comment.mjs";

test("formatRouteLabel maps known StingyMouse routes to readable labels", () => {
  assert.equal(formatRouteLabel("http://localhost:3000/home"), "Home (`/home`)");
  assert.equal(formatRouteLabel("http://localhost:3000/news-list/"), "Deals (`/news-list`)");
  assert.equal(formatRouteLabel("http://localhost:3000/settings"), "Settings (`/settings`)");
  assert.equal(formatRouteLabel("http://localhost:3000/custom-route"), "`/custom-route`");
});

test("buildLighthouseMarkdown formats multi-page score table with Core Web Vitals", () => {
  const dir = mkdtempSync(join(tmpdir(), "sm-lhci-"));
  try {
    const lhrPath = join(dir, "home.json");
    writeFileSync(
      lhrPath,
      JSON.stringify({
        categories: {
          performance: { score: 0.94 },
          accessibility: { score: 0.98 },
          "best-practices": { score: 0.96 },
          seo: { score: 0.91 },
        },
        audits: {
          "largest-contentful-paint": { numericValue: 1840 },
          "cumulative-layout-shift": { numericValue: 0.012 },
        },
      }),
    );

    const manifest = [
      {
        url: "http://localhost:3000/home",
        isRepresentativeRun: true,
        jsonPath: lhrPath,
      },
      {
        url: "http://localhost:3000/search",
        isRepresentativeRun: true,
        summary: {
          performance: 0.78,
          accessibility: 0.95,
          "best-practices": 0.92,
          seo: 0.88,
        },
      },
      {
        url: "http://localhost:3000/home",
        isRepresentativeRun: false,
        summary: { performance: 0.1 },
      },
    ];

    const markdown = buildLighthouseMarkdown({
      LHCI_MANIFEST_PATH: JSON.stringify(manifest),
      LHCI_LINKS: JSON.stringify({
        "http://localhost:3000/home": "https://storage.example.com/home-report",
      }),
    });

    assert.ok(markdown.startsWith(MARKER));
    assert.match(markdown, /Home \(`\/home`\)/);
    assert.match(markdown, /🟢 \*\*94\*\*/);
    assert.match(markdown, /1\.84s/);
    assert.match(markdown, /0\.012/);
    assert.match(markdown, /\[View\]\(https:\/\/storage\.example\.com\/home-report\)/);
    assert.match(markdown, /Search \(`\/search`\)/);
    assert.match(markdown, /🟠 \*\*78\*\*/);
    assert.doesNotMatch(markdown, /\*\*10\*\*/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildLighthouseMarkdown reads manifest and links from file paths", () => {
  const dir = mkdtempSync(join(tmpdir(), "sm-lhci-files-"));
  try {
    const manifestPath = join(dir, "manifest.json");
    const linksPath = join(dir, "links.json");
    writeFileSync(
      manifestPath,
      JSON.stringify([
        {
          url: "http://localhost:3000/home",
          isRepresentativeRun: true,
          summary: {
            performance: 0.91,
            accessibility: 1,
            "best-practices": 1,
            seo: 1,
          },
        },
      ]),
    );
    writeFileSync(
      linksPath,
      JSON.stringify({
        "http://localhost:3000/home": "https://storage.example.com/file-link-report",
      }),
    );

    const markdown = buildLighthouseMarkdown({
      LHCI_MANIFEST_PATH: manifestPath,
      LHCI_LINKS: linksPath,
    });

    assert.match(markdown, /\[View\]\(https:\/\/storage\.example\.com\/file-link-report\)/);
    assert.match(markdown, /🟢 \*\*100\*\*/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildLighthouseMarkdown handles missing manifest gracefully", () => {
  const markdown = buildLighthouseMarkdown({
    LHCI_MANIFEST_PATH: "/nonexistent/lhci-manifest.json",
  });
  assert.ok(markdown.startsWith(MARKER));
  assert.match(markdown, /No Lighthouse report entries were found/);
});
