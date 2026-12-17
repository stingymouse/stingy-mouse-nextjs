import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./deployment-version.mjs", import.meta.url));

function git(cwd, ...args) {
  return execFileSync("/usr/bin/git", args, { cwd, encoding: "utf8" }).trim();
}

function bump(cwd, number, type = "patch", env = process.env) {
  return execFileSync(process.execPath, [script], {
    cwd,
    encoding: "utf8",
    env: { ...env, DEPLOYMENT_KEY: `preview-pr:${number}`, VERSION_BUMP: type },
  }).trim();
}

function createRepository(t) {
  const directory = mkdtempSync(join(tmpdir(), "deployment-versions-"));
  t.after(() => rmSync(directory, { recursive: true }));
  const origin = join(directory, "origin.git");
  const seed = join(directory, "seed");
  git(directory, "init", "--bare", "--initial-branch=master", origin);
  git(directory, "init", "--initial-branch=master", seed);
  git(seed, "config", "user.name", "Test");
  git(seed, "config", "user.email", "test@example.com");
  const manifest = { name: "test", version: "0.1.10", private: true };
  writeFileSync(join(seed, "package.json"), JSON.stringify(manifest));
  writeFileSync(join(seed, "package-lock.json"), JSON.stringify({
    name: manifest.name,
    version: manifest.version,
    lockfileVersion: 3,
    packages: { "": manifest, "node_modules/example": { version: "1.2.3" } },
  }));
  git(seed, "add", "package.json", "package-lock.json");
  git(seed, "commit", "-m", "Seed package version");
  git(seed, "remote", "add", "origin", origin);
  git(seed, "push", "origin", "master");
  return { directory, origin, seed };
}

function addMerge(seed) {
  git(seed, "pull", "--ff-only", "origin", "master");
  git(seed, "commit", "--allow-empty", "-m", "Merge a PR");
  git(seed, "push", "origin", "master");
  return git(seed, "rev-parse", "HEAD");
}

function checkout({ directory, origin }, name, commit) {
  const cwd = join(directory, name);
  git(directory, "clone", "--no-tags", origin, cwd);
  git(cwd, "checkout", "--detach", commit);
  return cwd;
}

function masterVersion(origin) {
  const manifest = JSON.parse(git(origin, "show", "master:package.json"));
  const lock = JSON.parse(git(origin, "show", "master:package-lock.json"));
  assert.equal(lock.version, manifest.version);
  assert.equal(lock.packages[""].version, manifest.version);
  assert.equal(lock.packages["node_modules/example"].version, "1.2.3");
  return manifest.version;
}

test("commits patch, minor, and major bumps to master and reuses the recorded version on reruns", (t) => {
  const repository = createRepository(t);
  const { directory, origin, seed } = repository;
  const first = addMerge(seed);
  const second = addMerge(seed);
  const third = addMerge(seed);
  const firstCheckout = checkout(repository, "first", first);
  const secondCheckout = checkout(repository, "second", second);
  const thirdCheckout = checkout(repository, "third", third);

  writeFileSync(join(directory, "git"), "#!/bin/sh\nexit 99\n", { mode: 0o755 });
  const env = { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` };
  assert.equal(bump(secondCheckout, 102, "patch", env), "0.1.11");
  const firstBump = git(origin, "rev-parse", "master");
  assert.equal(git(origin, "rev-parse", "master^"), third);
  assert.match(git(origin, "log", "-1", "--format=%B", "master"), /^\[skip ci\]$/m);
  assert.equal(masterVersion(origin), "0.1.11");

  assert.equal(bump(firstCheckout, 101, "minor"), "0.2.0");
  assert.equal(masterVersion(origin), "0.2.0");
  assert.equal(bump(thirdCheckout, 103, "major"), "1.0.0");
  const lastBump = git(origin, "rev-parse", "master");
  assert.notEqual(firstBump, lastBump);
  assert.equal(bump(checkout(repository, "retry", second), 102), "0.1.11");
  assert.equal(git(origin, "rev-parse", "master"), lastBump);
  assert.equal(masterVersion(origin), "1.0.0");
  assert.equal(git(origin, "tag", "--list"), "");
});

test("retries the version commit when another merge advances master", (t) => {
  const repository = createRepository(t);
  const { directory, origin, seed } = repository;
  const source = addMerge(seed);
  const worktree = checkout(repository, "race", source);
  git(seed, "commit", "--allow-empty", "-m", "Another merge advances master");
  const latest = git(seed, "rev-parse", "HEAD");
  const marker = join(directory, "race-triggered");
  writeFileSync(join(worktree, ".git", "hooks", "pre-push"), `#!/bin/sh
set -e
if [ ! -f "$RACE_MARKER" ]; then
  touch "$RACE_MARKER"
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
  /usr/bin/git -C "$RACE_CLONE" push origin master
fi
`, { mode: 0o755 });

  assert.equal(bump(worktree, 101, "patch", { ...process.env, RACE_MARKER: marker, RACE_CLONE: seed }), "0.1.11");
  assert.equal(git(origin, "rev-parse", "master^"), latest);
  assert.equal(masterVersion(origin), "0.1.11");
});
