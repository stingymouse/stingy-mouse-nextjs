import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const publisher = fileURLToPath(new URL("./update-deployments-wiki.mjs", import.meta.url));
const oldPublisher = "Preview-Deployments.md";
const repo = "https://github.com/stingymouse/stingy-mouse-nextjs";
const productionWorkersDev = "[workers.dev](https://stingy-mouse-nextjs.jingcai86.workers.dev)";

function previewFixture(pr, run) {
  return `| [#${pr}](${repo}/pull/${pr}) | [Staging](https://pr-${pr}.staging.stingymouse.com) | [aaaaaaa](${repo}/commit/${"a".repeat(40)}) | [View run](${repo}/actions/runs/${run}) |`;
}

test("migrates legacy previews and updates the two tables independently", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "deployments-wiki-"));
  t.after(() => rmSync(directory, { recursive: true }));
  const legacy = join(directory, oldPublisher);
  writeFileSync(legacy, [
    "| Pull request | Preview | Deployed commit | Actions run |",
    "| --- | --- | --- | --- |",
    previewFixture(40, 110),
    previewFixture(39, 100),
    "",
  ].join("\n"));

  function publish(env) {
    execFileSync(process.execPath, [publisher], {
      cwd: directory,
      env: {
        GITHUB_REPOSITORY: "stingymouse/stingy-mouse-nextjs",
        DEPLOYED_SHA: "b".repeat(40),
        ...env,
      },
    });
    return readFileSync(join(directory, "Deployments.md"), "utf8");
  }

  const production = {
    DEPLOYMENT_KIND: "production",
    DEPLOYMENT_RUN_ID: "120",
    DEPLOYED_AT: "2026-12-16T06:27:18Z",
  };
  const migrated = publish(production);
  assert.match(migrated, /## Production[\s\S]*\/actions\/runs\/120\)/);
  assert.ok(migrated.includes(productionWorkersDev));
  assert.ok(migrated.includes(previewFixture(39, 100)));
  assert.ok(migrated.includes(previewFixture(40, 110)));
  assert.match(readFileSync(legacy, "utf8"), /\[Deployments\]\(Deployments\)/);
  assert.equal(publish(production), migrated);

  // An older workflow can still add a preview while the wiki upgrade rolls out.
  writeFileSync(legacy, readFileSync(legacy, "utf8").replace("-->", `${previewFixture(40, 125)}\n-->`));
  const preview = {
    DEPLOYMENT_KIND: "preview",
    PR_NUMBER: "41",
    PREVIEW_URLS: JSON.stringify(["https://pr-41.staging.stingymouse.com/"]),
    DEPLOYMENT_RUN_ID: "130",
    DEPLOYMENT_VERSION: "0.2.0",
    ARTIFACT_ID: "234",
  };
  const updated = publish(preview);
  assert.match(updated, /\/actions\/runs\/120\)/);
  assert.match(updated, /## PR previews[\s\S]*\[#41\][\s\S]*\[#40\][\s\S]*\[#39\]/);
  const artifact = "[Artifact 234](" + repo + "/actions/runs/130/artifacts/234)";
  assert.ok(updated.includes("v0.2.0 · " + artifact));
  assert.ok(updated.includes(previewFixture(40, 125)));
  assert.ok(!updated.includes(previewFixture(40, 110)));
  assert.equal(publish(preview), updated);

  writeFileSync(join(directory, "Deployments.md"), updated.replace(` · ${productionWorkersDev}`, ""));
  const newer = publish({
    ...production,
    DEPLOYMENT_RUN_ID: "140",
    DEPLOYED_AT: "2026-12-16T07:00:00Z",
    DEPLOYMENT_VERSION: "0.2.0",
    ARTIFACT_ID: "234",
    ARTIFACT_RUN_ID: "130",
  });
  assert.ok(newer.split("## PR previews")[0].includes("v0.2.0 · " + artifact));
  assert.match(newer, /\/actions\/runs\/140\)/);
  assert.doesNotMatch(newer, /\/actions\/runs\/120\)/);
  assert.ok(newer.includes(productionWorkersDev));
  assert.equal(newer.split("## PR previews")[1], updated.split("## PR previews")[1]);
  const directBuild = publish({
    ...production,
    DEPLOYMENT_RUN_ID: "150",
    DEPLOYED_AT: "2026-12-16T07:30:00Z",
    DEPLOYMENT_VERSION: "0.2.1",
  });
  assert.match(directBuild.split("## PR previews")[0], /v0\.2\.1/);
  assert.ok(directBuild.split("## PR previews")[1].includes(artifact));
  assert.equal(publish(production), directBuild);
});
