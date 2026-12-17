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

function reserve(cwd, number, bump = "patch", env = process.env) {
  return execFileSync(process.execPath, [script], {
    cwd,
    encoding: "utf8",
    env: { ...env, DEPLOYMENT_KEY: `preview-pr:${number}`, VERSION_BUMP: bump },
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
  writeFileSync(join(seed, "package.json"), '{"version":"0.1.0"}\n');
  git(seed, "add", "package.json");
  git(seed, "commit", "-m", "Seed version");
  git(seed, "remote", "add", "origin", origin);
  git(seed, "push", "origin", "master");
  return { directory, origin, seed };
}

function addMerge(seed, message) {
  git(seed, "commit", "--allow-empty", "-m", message);
  git(seed, "push", "origin", "master");
  return git(seed, "rev-parse", "HEAD");
}

function checkout({ directory, origin }, name, commit) {
  const cwd = join(directory, name);
  git(directory, "clone", "--no-tags", origin, cwd);
  git(cwd, "checkout", "--detach", commit);
  return cwd;
}

test("assigns semantic versions from existing Git tags without committing a version bump to master", (t) => {
  const repository = createRepository(t);
  const { directory, origin, seed } = repository;
  git(seed, "tag", "-a", "deploy-v0.1.9", "-m", "preview-pr:100");
  git(seed, "push", "origin", "refs/tags/deploy-v0.1.9");
  const first = addMerge(seed, "Merge first PR");
  const second = addMerge(seed, "Merge second PR");
  const third = addMerge(seed, "Merge third PR");
  const firstCheckout = checkout(repository, "first", first);
  const secondCheckout = checkout(repository, "second", second);
  const thirdCheckout = checkout(repository, "third", third);

  writeFileSync(join(directory, "git"), "#!/bin/sh\nexit 99\n", { mode: 0o755 });
  const env = { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` };
  assert.equal(reserve(secondCheckout, 102, "patch", env), "0.1.10");
  assert.equal(reserve(firstCheckout, 101, "minor"), "0.2.0");
  assert.equal(reserve(thirdCheckout, 103, "major"), "1.0.0");
  assert.equal(reserve(firstCheckout, 101, "major"), "0.2.0");
  assert.throws(() => reserve(secondCheckout, 101), /already has a version assigned to a different commit/);

  assert.equal(git(origin, "rev-parse", "master"), third);
  assert.equal(git(origin, "show", "master:package.json"), '{"version":"0.1.0"}');
  assert.equal(git(origin, "rev-parse", "deploy-v0.1.10^{}"), second);
  assert.equal(git(origin, "rev-parse", "deploy-v0.2.0^{}"), first);
  assert.equal(git(origin, "rev-parse", "deploy-v1.0.0^{}"), third);
});

test("retries with the next version when a competing job pushes first", (t) => {
  const repository = createRepository(t);
  const { directory, origin, seed } = repository;
  const source = addMerge(seed, "Merge PR before race");
  const worktree = checkout(repository, "race", source);
  git(seed, "tag", "-a", "deploy-v0.1.1", "-m", "preview-pr:102");
  const marker = join(directory, "race-triggered");
  writeFileSync(join(worktree, ".git", "hooks", "pre-push"), `#!/bin/sh
set -e
if [ ! -f "$RACE_MARKER" ]; then
  touch "$RACE_MARKER"
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
  /usr/bin/git -C "$RACE_CLONE" push origin refs/tags/deploy-v0.1.1
fi
`, { mode: 0o755 });

  assert.equal(reserve(worktree, 101, "patch", { ...process.env, RACE_MARKER: marker, RACE_CLONE: seed }), "0.1.2");
  assert.equal(git(origin, "rev-parse", "master"), source);
  assert.equal(git(origin, "rev-parse", "deploy-v0.1.2^{}"), source);
});
