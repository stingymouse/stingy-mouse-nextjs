import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const script = fileURLToPath(new URL("./deployment-version.mjs", import.meta.url));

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

function current(cwd) {
  return execFileSync(process.execPath, [script, "--current"], { cwd, encoding: "utf8" }).trim();
}

test("previews reserve versions and production reads versions reachable from its checkout", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "deployment-versions-"));
  t.after(() => rmSync(directory, { recursive: true }));
  const origin = join(directory, "origin.git");
  const seed = join(directory, "seed");
  git(directory, "init", "--bare", "--initial-branch=master", origin);
  git(directory, "init", "--initial-branch=master", seed);
  git(seed, "config", "user.name", "Test");
  git(seed, "config", "user.email", "test@example.com");
  writeFileSync(join(seed, "package.json"), '{"version":"0.1.0"}\n');
  git(seed, "add", "package.json");
  git(seed, "commit", "-m", "Seed version");
  const seedCommit = git(seed, "rev-parse", "HEAD");
  git(seed, "push", origin, "master");

  const preview = join(directory, "preview");
  const production = join(directory, "production");
  const originUrl = pathToFileURL(origin).href;
  git(directory, "clone", "--depth=1", "--no-tags", originUrl, preview);
  git(directory, "clone", "--no-tags", originUrl, production);

  assert.equal(current(production), "0.1.0");

  writeFileSync(join(directory, "git"), "#!/bin/sh\nexit 99\n", { mode: 0o755 });
  const shadowedPath = { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` };
  assert.equal(reserve(preview, "preview-pr:101", "patch", shadowedPath), "0.1.1");
  assert.equal(reserve(preview, "preview-pr:102", "minor"), "0.2.0");
  assert.equal(current(production), "0.2.0");

  git(seed, "commit", "--allow-empty", "-m", "New merge");
  git(seed, "push", origin, "master");
  const latest = join(directory, "latest");
  git(directory, "clone", "--depth=1", "--no-tags", originUrl, latest);
  assert.equal(reserve(latest, "preview-pr:103", "major"), "1.0.0");
  assert.equal(current(production), "0.2.0");
  assert.equal(git(production, "rev-parse", "HEAD"), seedCommit);
  assert.equal(reserve(latest, "preview-pr:104", "patch"), "1.0.1");
  assert.equal(reserve(preview, "preview-pr:101", "patch"), "0.1.1");

  const latestProduction = join(directory, "latest-production");
  git(directory, "clone", "--no-tags", originUrl, latestProduction);
  assert.equal(current(latestProduction), "1.0.1");
  assert.equal(git(origin, "rev-parse", "deploy-v0.1.1^{}"), seedCommit);
  assert.equal(git(origin, "rev-parse", "master"), git(seed, "rev-parse", "HEAD"));
  assert.equal(git(origin, "tag", "--list", "deploy-v*").split("\n").length, 4);
});
