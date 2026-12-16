import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./create-changeset.mjs", import.meta.url));

test("generates a unique declaration for the requested bump and accepts an optional summary", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "changeset-"));
  t.after(() => rmSync(cwd, { recursive: true }));

  execFileSync(process.execPath, [script, "minor", "Add", "a page"], { cwd });
  execFileSync(process.execPath, [script, "major"], { cwd });
  const directory = join(cwd, ".changeset");
  const files = readdirSync(directory);
  assert.equal(files.length, 2);
  const major = files.find((file) => file.endsWith(".major.md"));
  const minor = files.find((file) => file.endsWith(".minor.md"));
  assert.match(major, /^[0-9a-f-]{36}\.major\.md$/);
  assert.match(minor, /^[0-9a-f-]{36}\.minor\.md$/);
  assert.equal(readFileSync(join(directory, major), "utf8"), "# Major version bump\n");
  assert.equal(readFileSync(join(directory, minor), "utf8"), "# Minor version bump\n\nAdd a page\n");

  const badCommand = spawnSync(process.execPath, [script, "unknown"], { cwd, encoding: "utf8" });
  assert.equal(badCommand.status, 1);
  assert.match(badCommand.stderr, /Usage:/);
  assert.deepEqual(readdirSync(directory), files);
});
