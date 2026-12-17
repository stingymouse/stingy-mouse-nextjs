import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./deployment-version.mjs", import.meta.url));
const minorChangeset = ".changeset/00000000-0000-0000-0000-000000000001.minor.md";
const majorChangeset = ".changeset/00000000-0000-0000-0000-000000000002.major.md";
const patchChangeset = ".changeset/00000000-0000-0000-0000-000000000003.patch.md";

function git(cwd, ...args) {
  return execFileSync("/usr/bin/git", args, { cwd, encoding: "utf8" }).trim();
}

function reserve(cwd, number, files = [], env = process.env) {
  return execFileSync(process.execPath, [script], {
    cwd,
    encoding: "utf8",
    env: { ...env, DEPLOYMENT_KEY: `preview-pr:${number}`, CHANGESET_FILES: JSON.stringify(files) },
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
  const manifest = { name: "test", version: "0.1.0", private: true };
  writeFileSync(join(seed, "package.json"), JSON.stringify(manifest));
  writeFileSync(join(seed, "package-lock.json"), JSON.stringify({
    name: manifest.name,
    version: manifest.version,
    lockfileVersion: 3,
    packages: { "": { name: manifest.name, version: manifest.version }, "node_modules/example": { version: "1.2.3" } },
  }));
  git(seed, "add", "package.json", "package-lock.json");
  git(seed, "commit", "-m", "Seed version");
  git(seed, "remote", "add", "origin", origin);
  git(seed, "push", "origin", "master");
  return { directory, origin, seed };
}

function checkout({ directory, origin }, name, commit) {
  const cwd = join(directory, name);
  git(directory, "clone", "--no-tags", origin, cwd);
  git(cwd, "checkout", "--detach", commit);
  return cwd;
}

function addMergedChangesets(seed, files, message) {
  mkdirSync(join(seed, ".changeset"), { recursive: true });
  for (const file of files) {
    writeFileSync(join(seed, file), `${file}\n`);
    git(seed, "add", "--", file);
  }
  git(seed, "commit", "--allow-empty", "-m", message);
  git(seed, "push", "origin", "master");
  return git(seed, "rev-parse", "HEAD");
}

function masterFiles(origin) {
  const manifest = JSON.parse(git(origin, "show", "master:package.json"));
  const lock = JSON.parse(git(origin, "show", "master:package-lock.json"));
  assert.equal(lock.version, manifest.version);
  assert.equal(lock.packages[""].version, manifest.version);
  assert.equal(lock.packages["node_modules/example"].version, "1.2.3");
  return {
    version: manifest.version,
    changesets: git(origin, "ls-tree", "-r", "--name-only", "master", "--", ".changeset/"),
    commit: git(origin, "rev-parse", "master"),
  };
}

test("defaults to a patch from a legacy deployment tag and does not bump again on rerun", (t) => {
  const repository = createRepository(t);
  const { directory, origin, seed } = repository;
  git(seed, "tag", "-a", "deploy-v0.1.7", "-m", "preview-pr:100");
  git(seed, "push", "origin", "refs/tags/deploy-v0.1.7");
  const source = addMergedChangesets(seed, [], "Merge PR without changesets");
  const worktree = checkout(repository, "patch", source);

  writeFileSync(join(directory, "git"), "#!/bin/sh\nexit 99\n", { mode: 0o755 });
  const env = { ...process.env, PATH: `${directory}${delimiter}${process.env.PATH}` };
  assert.equal(reserve(worktree, 101, [], env), "0.1.8");
  const bumped = masterFiles(origin);
  assert.equal(bumped.version, "0.1.8");
  assert.equal(git(origin, "rev-parse", "master^"), source);
  assert.match(git(origin, "log", "-1", "--format=%B", "master"), /^\[skip ci\]$/m);
  assert.equal(git(origin, "rev-parse", "deploy-v0.1.8^{}"), source);

  const rerun = checkout(repository, "rerun", source);
  assert.equal(reserve(rerun, 101), "0.1.8");
  assert.deepEqual(masterFiles(origin), bumped);
});

test("applies the largest declared bump and consumes only that PR's changesets on latest master", (t) => {
  const repository = createRepository(t);
  const { origin, seed } = repository;
  const first = addMergedChangesets(seed, [patchChangeset, minorChangeset], "Merge PR with patch and minor changesets");
  const second = addMergedChangesets(seed, [majorChangeset], "Merge a later PR with a major changeset");

  assert.equal(reserve(checkout(repository, "minor", first), 101, [patchChangeset, minorChangeset]), "0.2.0");
  assert.equal(git(origin, "rev-parse", "master^"), second);
  assert.equal(git(origin, "rev-parse", "deploy-v0.2.0^{}"), first);
  assert.equal(masterFiles(origin).changesets, majorChangeset);

  assert.equal(reserve(checkout(repository, "major", second), 102, [majorChangeset]), "1.0.0");
  assert.equal(masterFiles(origin).version, "1.0.0");
  assert.equal(masterFiles(origin).changesets, "");
});

test("rejecting the master write also leaves the deployment tag uncreated", (t) => {
  const repository = createRepository(t);
  const { origin, seed } = repository;
  const source = addMergedChangesets(seed, [patchChangeset], "Merge PR with a patch changeset");
  const worktree = checkout(repository, "denied", source);
  writeFileSync(join(origin, "hooks", "update"), '#!/bin/sh\n[ "$1" != refs/heads/master ]\n', { mode: 0o755 });

  assert.throws(() => reserve(worktree, 101, [patchChangeset]), /Could not commit the deployment version/);
  assert.deepEqual(masterFiles(origin), { version: "0.1.0", changesets: patchChangeset, commit: source });
  assert.equal(git(origin, "tag", "--list", "deploy-v*"), "");
});

test("retries against master when another merge wins the push race", (t) => {
  const repository = createRepository(t);
  const { directory, origin, seed } = repository;
  const source = addMergedChangesets(seed, [], "Merge PR before race");
  const worktree = checkout(repository, "race", source);
  git(seed, "commit", "--allow-empty", "-m", "Prepare another merge");
  const nextMerge = git(seed, "rev-parse", "HEAD");
  const marker = join(directory, "race-triggered");
  writeFileSync(join(worktree, ".git", "hooks", "pre-push"), `#!/bin/sh
set -e
if [ ! -f "$RACE_MARKER" ]; then
  touch "$RACE_MARKER"
  unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE
  /usr/bin/git -C "$RACE_CLONE" push origin master
fi
`, { mode: 0o755 });

  assert.equal(reserve(worktree, 101, [], { ...process.env, RACE_MARKER: marker, RACE_CLONE: seed }), "0.1.1");
  assert.equal(git(origin, "rev-parse", "master^"), nextMerge);
  assert.equal(git(origin, "rev-parse", "deploy-v0.1.1^{}"), source);
  assert.equal(masterFiles(origin).version, "0.1.1");
});
