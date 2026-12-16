import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const script = fileURLToPath(new URL("./reserve-deployment-version.mjs", import.meta.url));

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function reserve(cwd, key, bump, env = process.env) {
  return execFileSync(process.execPath, [script], {
    cwd,
    encoding: "utf8",
    env: { ...env, DEPLOYMENT_KEY: key, VERSION_BUMP: bump },
  }).trim();
}

test("preview and production share a persistent version sequence and reruns reuse their version", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "deployment-versions-"));
  t.after(() => rmSync(directory, { recursive: true }));
  const origin = join(directory, "origin.git");
  const seed = join(directory, "seed");
  git(directory, "init", "--bare", "--initial-branch=master", origin);
  git(directory, "init", "--initial-branch=master", seed);
  writeFileSync(join(seed, "package.json"), '{"version":"0.1.0"}\n');
  git(seed, "add", "package.json");
  git(seed, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-m", "Seed version");
  const seedCommit = git(seed, "rev-parse", "HEAD");
  git(seed, "push", origin, "master");

  const preview = join(directory, "preview");
  const production = join(directory, "production");
  const originUrl = pathToFileURL(origin).href;
  git(directory, "clone", "--depth=1", "--no-tags", originUrl, preview);
  git(directory, "clone", "--depth=1", "--no-tags", originUrl, production);

  writeFileSync(join(directory, "git"), "#!/bin/sh\nexit 99\n", { mode: 0o755 });
  const shadowedPath = { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` };
  assert.equal(reserve(preview, "preview-pr:101", "patch", shadowedPath), "0.1.1");
  assert.equal(reserve(production, "production-run:201", "minor"), "0.2.0");
  assert.equal(reserve(production, "production-run:202", "patch"), "0.2.1");
  assert.equal(reserve(preview, "preview-pr:102", "patch"), "0.2.2");
  assert.equal(reserve(production, "production-run:203", "major"), "1.0.0");
  assert.equal(reserve(preview, "preview-pr:103", "patch"), "1.0.1");
  assert.equal(reserve(production, "production-run:201", "minor"), "0.2.0");
  assert.equal(reserve(preview, "preview-pr:101", "patch"), "0.1.1");

  assert.equal(git(origin, "rev-parse", "deploy-v0.1.1^{}"), seedCommit);
  assert.equal(git(origin, "rev-parse", "master"), seedCommit);
  assert.equal(git(origin, "tag", "--list", "deploy-v*").split("\n").length, 6);
});
