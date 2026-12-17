import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const { DEPLOYMENT_KEY, VERSION_BUMP } = process.env;
const bumpIndex = ["major", "minor", "patch"].indexOf(VERSION_BUMP);
const versionPattern = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const masterRef = "refs/heads/master";
const remoteMaster = "refs/remotes/origin/master";

function git(...args) {
  return execFileSync("/usr/bin/git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trimEnd();
}

function readPackageVersion(manifest) {
  const version = manifest.version;
  if (typeof version !== "string" || !versionPattern.test(version)) {
    throw new Error("The package version must be a major.minor.patch version.");
  }
  return version;
}

function recordManifestVersion() {
  const manifest = JSON.parse(readFileSync("package.json", "utf8"));
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  const currentVersion = readPackageVersion(manifest);
  const rootPackage = lock.packages?.[""];
  if (lock.version !== currentVersion || rootPackage?.version !== currentVersion) {
    throw new Error("The root package-lock.json version must match package.json.");
  }

  const parts = currentVersion.split(".").map(BigInt);
  parts[bumpIndex] += 1n;
  parts.fill(0n, bumpIndex + 1);
  const version = parts.join(".");
  manifest.version = version;
  lock.version = version;
  rootPackage.version = version;
  writeFileSync("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
  return version;
}

function commitVersion() {
  const pr = /^preview-pr:([1-9]\d*)$/.exec(DEPLOYMENT_KEY ?? "")?.[1];
  if (!pr || bumpIndex === -1) {
    throw new Error("A merged PR key and a patch, minor, or major bump are required.");
  }
  if (git("status", "--porcelain")) {
    throw new Error("Versioning requires a clean checkout of the PR merge commit.");
  }

  const sourceCommit = git("rev-parse", "HEAD");
  const prTrailer = `Versioned-PR: ${pr}`;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    git("fetch", "--no-tags", "origin", `${masterRef}:${remoteMaster}`);
    git("merge-base", "--is-ancestor", sourceCommit, remoteMaster);
    const recorded = git("log", "--first-parent", "-1", "--format=%H", `--grep=^${prTrailer}$`, remoteMaster);
    if (recorded) {
      const recordedMerge = git("show", "-s", "--format=%(trailers:key=Versioned-Merge,valueonly)", recorded).trim();
      if (recordedMerge !== sourceCommit) {
        throw new Error("This PR already has a version assigned to a different merge commit.");
      }
      return readPackageVersion(JSON.parse(git("show", `${recorded}:package.json`)));
    }

    git("checkout", "--detach", remoteMaster);
    const version = recordManifestVersion();
    git("add", "--", "package.json", "package-lock.json");
    git(
      "-c", "user.name=github-actions[bot]",
      "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
      "commit", "-m", `chore(version): bump frontend to ${version}`,
      "-m", "[skip ci]", "-m", `${prTrailer}\nVersioned-Merge: ${sourceCommit}`,
    );
    try {
      git("push", "origin", `HEAD:${masterRef}`);
      return version;
    } catch {
      // Retry on top of current master if another merge or version commit landed first.
    }
  }
  throw new Error("Could not commit the frontend version after three attempts. Check the version job's master write permissions.");
}

console.log(commitVersion());
