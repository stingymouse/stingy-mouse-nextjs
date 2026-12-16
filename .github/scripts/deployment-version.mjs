import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { DEPLOYMENT_KEY, VERSION_BUMP } = process.env;
const currentOnly = process.argv[2] === "--current";
const bumpIndex = ["major", "minor", "patch"].indexOf(VERSION_BUMP);
const versionPattern = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const tagPrefix = "deploy-v";
const tagPattern = `refs/tags/${tagPrefix}*`;

function git(...args) {
  return execFileSync("/usr/bin/git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trimEnd();
}

function listDeploymentTags() {
  // Fetch the default branch as well, so the first run works before any tags exist.
  const depth = currentOnly ? [] : ["--depth=1"];
  git("fetch", ...depth, "--no-tags", "origin", "HEAD", `${tagPattern}:${tagPattern}`);
  const reachable = currentOnly ? ["--merged=HEAD"] : [];
  return git(
    "for-each-ref",
    ...reachable,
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

function readBaseVersion() {
  const version = JSON.parse(readFileSync("package.json", "utf8")).version;
  if (typeof version !== "string" || !versionPattern.test(version)) {
    throw new Error("The deployment version must be a major.minor.patch version.");
  }
  return version;
}

function nextVersion(currentVersion) {
  const parts = currentVersion.split(".").map((part) => BigInt(part));
  parts[bumpIndex] += 1n;
  parts.fill(0n, bumpIndex + 1);
  return parts.join(".");
}

function reserveVersion() {
  if (!/^preview-pr:[1-9]\d*$/.test(DEPLOYMENT_KEY ?? "") || bumpIndex === -1) {
    throw new Error("A preview PR key and a patch, minor, or major version bump are required.");
  }
  const commit = git("rev-parse", "HEAD");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const tags = listDeploymentTags();
    const existing = tags.find(({ key }) => key === DEPLOYMENT_KEY);
    if (existing) {
      if (existing.commit !== commit) {
        throw new Error("This deployment already has a version assigned to a different commit.");
      }
      return existing.version;
    }

    const version = nextVersion(tags[0]?.version ?? readBaseVersion());
    const tag = `${tagPrefix}${version}`;
    const tagRef = `refs/tags/${tag}`;
    git(
      "-c", "user.name=github-actions[bot]",
      "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
      "tag", "--annotate", "--message", DEPLOYMENT_KEY, tag, commit,
    );
    try {
      git("push", "origin", tagRef);
      return version;
    } catch {
      // Another writer may have reserved the same version. Refresh from origin before retrying.
      git("tag", "--delete", tag);
    }
  }
  throw new Error("Could not reserve a deployment version after three attempts.");
}

const version = currentOnly
  ? (listDeploymentTags()[0]?.version ?? readBaseVersion())
  : reserveVersion();
console.log(version);
