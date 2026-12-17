import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { DEPLOYMENT_KEY, VERSION_BUMP } = process.env;
const bumpIndex = ["major", "minor", "patch"].indexOf(VERSION_BUMP);
const versionPattern = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const tagPrefix = "deploy-v";
const tagPattern = `refs/tags/${tagPrefix}*`;
const remoteMaster = "refs/remotes/origin/master";

function git(...args) {
  return execFileSync("/usr/bin/git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trimEnd();
}

function fetchDeploymentTags() {
  git("fetch", "--no-tags", "origin", `refs/heads/master:${remoteMaster}`, `${tagPattern}:${tagPattern}`);
  return git(
    "for-each-ref",
    `--merged=${remoteMaster}`,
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

function nextVersion(taggedVersion) {
  const manifestVersion = JSON.parse(readFileSync("package.json", "utf8")).version;
  if (typeof manifestVersion !== "string" || !versionPattern.test(manifestVersion)) {
    throw new Error("The package version must be a major.minor.patch version.");
  }

  const manifestParts = manifestVersion.split(".").map(BigInt);
  const taggedParts = (taggedVersion ?? manifestVersion).split(".").map(BigInt);
  const firstDifference = taggedParts.findIndex((part, index) => part !== manifestParts[index]);
  const parts = firstDifference >= 0 && taggedParts[firstDifference] > manifestParts[firstDifference]
    ? taggedParts
    : manifestParts;
  parts[bumpIndex] += 1n;
  parts.fill(0n, bumpIndex + 1);
  return parts.join(".");
}

function reserveVersion() {
  if (!/^preview-pr:[1-9]\d*$/.test(DEPLOYMENT_KEY ?? "") || bumpIndex === -1) {
    throw new Error("A merged PR key and a patch, minor, or major bump are required.");
  }
  const commit = git("rev-parse", "HEAD");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const tags = fetchDeploymentTags();
    git("merge-base", "--is-ancestor", commit, remoteMaster);
    const existing = tags.find(({ key }) => key === DEPLOYMENT_KEY);
    if (existing) {
      if (existing.commit !== commit) {
        throw new Error("This PR already has a version assigned to a different commit.");
      }
      return existing.version;
    }

    const version = nextVersion(tags[0]?.version);
    const tag = `${tagPrefix}${version}`;
    git(
      "-c", "user.name=github-actions[bot]",
      "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
      "tag", "--annotate", "--message", DEPLOYMENT_KEY, tag, commit,
    );
    try {
      git("push", "origin", `refs/tags/${tag}`);
      return version;
    } catch {
      // Refresh the version ledger after a competing tag push.
      git("tag", "--delete", tag);
    }
  }
  throw new Error("Could not reserve the build version after three attempts.");
}

console.log(reserveVersion());
