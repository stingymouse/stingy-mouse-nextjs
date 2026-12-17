import assert from "node:assert/strict";
import test from "node:test";
import { selectPreviewArtifact, validateBuildManifest } from "./select-cloudflare-build.mjs";

const repository = "stingymouse/stingy-mouse-nextjs";
const prefix = `repos/${repository}/actions`;
const commit = "a".repeat(40);
const artifact = {
  id: 43,
  name: "worker-build-987-2",
  expired: false,
  workflow_run: { id: 987, head_sha: commit },
};
const run = {
  id: 987,
  workflow_id: 62,
  event: "push",
  head_branch: "master",
  repository: { full_name: repository },
  head_repository: { full_name: repository },
  head_sha: commit,
  run_attempt: 2,
  status: "completed",
  conclusion: "success",
};

function select({ artifactOverrides = {}, runOverrides = {}, id = "43" } = {}) {
  const replies = new Map([
    [`${prefix}/artifacts/43`, { ...artifact, ...artifactOverrides }],
    [`${prefix}/runs/987/attempts/2`, { ...run, ...runOverrides }],
    [`${prefix}/workflows/deploy-cloudflare-preview.yml`, { id: 62 }],
  ]);
  return selectPreviewArtifact(id, repository, async (path) => {
    assert.ok(replies.has(path), `Unexpected GitHub API endpoint: ${path}`);
    return replies.get(path);
  });
}

test("selects the exact build artifact from the trusted merged PR run", async () => {
  assert.deepEqual(await select(), { artifactId: "43", runId: "987", runAttempt: "2", commit });
});

test("rejects invalid IDs, expired artifacts, and artifacts that name another run", async () => {
  await assert.rejects(select({ id: "987/../../43" }), /numeric artifact ID/);
  await assert.rejects(select({ artifactOverrides: { expired: true } }), /expired or is not/);
  await assert.rejects(select({ artifactOverrides: { name: "worker-build-123-2" } }), /expired or is not/);
});

test("only accepts completed successful push runs from the master preview workflow", async () => {
  for (const runOverrides of [
    { workflow_id: 63 },
    { event: "pull_request" },
    { head_branch: "feature" },
    { head_repository: { full_name: `fork/${repository.split("/")[1]}` } },
    { head_sha: "b".repeat(40) },
    { run_attempt: 1 },
    { status: "in_progress", conclusion: null },
    { conclusion: "failure" },
  ]) {
    await assert.rejects(select({ runOverrides }), /successful Cloudflare Preview run on master/);
  }
});

test("checks manifest version, PR number, source commit, and run attempt", () => {
  const selected = { runId: "987", runAttempt: "2", commit };
  const manifest = { ...selected, version: "0.2.0", pullRequest: 74 };
  assert.deepEqual(validateBuildManifest(manifest, selected), { version: "0.2.0", commit, pullRequest: 74 });
  for (const edited of [
    { version: "0.2.0\ncommit=mismatch" },
    { pullRequest: "74" },
    { commit: "b".repeat(40) },
    { runId: "988" },
    { runAttempt: "3" },
  ]) {
    assert.throws(() => validateBuildManifest({ ...manifest, ...edited }, selected), /does not match/);
  }
});
