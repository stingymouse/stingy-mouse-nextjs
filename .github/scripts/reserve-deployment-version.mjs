import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { DEPLOYMENT_KEY, VERSION_BUMP } = process.env;
const bumpIndex = ["major", "minor", "patch"].indexOf(VERSION_BUMP);
const versionPattern = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const tagPrefix = "deploy-v";
const tagPattern = `refs/tags/${tagPrefix}*`;

if (!/^(?:preview-pr|production-run):[1-9]\d*$/.test(DEPLOYMENT_KEY ?? "") || bumpIndex === -1) {
  throw new Error("A deployment key and a patch, minor, or major version bump are required.");
}

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trimEnd();
}

function listDeploymentTags() {
  // Fetch the default branch as well, so the first run works before any tags exist.
  git("fetch", "--depth=1", "--no-tags", "origin", "HEAD", `${tagPattern}:${tagPattern}`);
  return git(
    "for-each-ref",
    "--sort=-version:refname",
    "--format=%(refname:lstrip=2)%09%(subject)%09%(*objectname)",
    tagPattern,
  )
    .split("\n")
    .map((line) => {
      const [tag, key, commit] = line.split("\t");
      return { version: tag.slice(tagPrefix.length), key, commit };
    })
    .filter(({ version }) => versionPattern.test(version));
}

function nextVersion(currentVersion) {
  if (typeof currentVersion !== "string" || !versionPattern.test(currentVersion)) {
    throw new Error("The deployment version must be a major.minor.patch version.");
  }
  const parts = currentVersion.split(".").map((part) => BigInt(part));
  parts[bumpIndex] += 1n;
  parts.fill(0n, bumpIndex + 1);
  return parts.join(".");
}

function reserveVersion() {
  const commit = git("rev-parse", "HEAD");
  const baseVersion = JSON.parse(readFileSync("package.json", "utf8")).version;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const tags = listDeploymentTags();
    const existing = tags.find(({ key }) => key === DEPLOYMENT_KEY);
    if (existing) {
      if (existing.commit !== commit) {
        throw new Error("This deployment already has a version assigned to a different commit.");
      }
      return existing.version;
    }

    const version = nextVersion(tags[0]?.version ?? baseVersion);
    const tag = `${tagPrefix}${version}`;
    const tagRef = `refs/tags/${tag}`;
    git(
      "-c", "user.name=github-actions[bot]",
      "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
      "tag", "--annotate", "--message", DEPLOYMENT_KEY, tag, commit,
    );
    const push = spawnSync("git", ["push", "origin", tagRef], { stdio: ["ignore", "ignore", "inherit"] });
    if (push.status === 0) {
      return version;
    }
    // Another writer may have reserved the same version. Refresh from origin before retrying.
    git("tag", "--delete", tag);
  }
  throw new Error("Could not reserve a deployment version after three attempts.");
}

console.log(reserveVersion());
