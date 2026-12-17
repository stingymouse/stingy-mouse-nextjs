import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const { DEPLOYMENT_KEY, CHANGESET_FILES = "[]" } = process.env;
const versionPattern = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const changesetPattern = /^\.changeset\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(major|minor|patch)\.md$/;
const bumpTypes = ["major", "minor", "patch"];
const tagPrefix = "deploy-v";
const tagPattern = `refs/tags/${tagPrefix}*`;
const masterRef = "refs/heads/master";
const remoteMaster = "refs/remotes/origin/master";

function git(...args) {
  return execFileSync("/usr/bin/git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trimEnd();
}

function fetchDeploymentState() {
  git("fetch", "--no-tags", "origin", `${masterRef}:${remoteMaster}`, `${tagPattern}:${tagPattern}`);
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

function readChangesets(mergedCommit) {
  const files = JSON.parse(CHANGESET_FILES);
  if (!Array.isArray(files) || files.some((file) => typeof file !== "string" || !changesetPattern.test(file))) {
    throw new Error("Expected files created by npm run changeset.");
  }

  return [...new Set(files)]
    .map((file) => ({
      file,
      entry: git("ls-tree", mergedCommit, "--", file),
      bumpIndex: bumpTypes.indexOf(file.match(changesetPattern)[1]),
    }))
    .filter(({ entry }) => /^100(?:644|755) blob /.test(entry));
}

function bumpVersion(manifestVersion, taggedVersion, bumpIndex) {
  if (typeof manifestVersion !== "string" || !versionPattern.test(manifestVersion)) {
    throw new Error("The package version must be a major.minor.patch version.");
  }

  const manifestParts = manifestVersion.split(".").map(BigInt);
  const taggedParts = taggedVersion?.split(".").map(BigInt);
  const firstDifference = taggedParts?.findIndex((part, index) => part !== manifestParts[index]) ?? -1;
  const parts = firstDifference >= 0 && taggedParts[firstDifference] > manifestParts[firstDifference]
    ? taggedParts
    : manifestParts;
  parts[bumpIndex] += 1n;
  parts.fill(0n, bumpIndex + 1);
  return parts.join(".");
}

function updateManifests(taggedVersion, bumpIndex) {
  const manifest = JSON.parse(readFileSync("package.json", "utf8"));
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  const rootPackage = lock.packages?.[""];
  if (!rootPackage || lock.version !== manifest.version || rootPackage.version !== manifest.version) {
    throw new Error("The root package-lock.json version must match package.json.");
  }

  const version = bumpVersion(manifest.version, taggedVersion, bumpIndex);
  manifest.version = version;
  lock.version = version;
  rootPackage.version = version;
  writeFileSync("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
  git("add", "--", "package.json", "package-lock.json");
  return version;
}

function consumeChangesets(changesets) {
  const unchangedFiles = changesets
    .filter(({ file, entry }) => entry === git("ls-tree", "HEAD", "--", file))
    .map(({ file }) => file);
  if (unchangedFiles.length) {
    git("rm", "--", ...unchangedFiles);
  }
}

function commitVersion() {
  if (!/^preview-pr:[1-9]\d*$/.test(DEPLOYMENT_KEY ?? "")) {
    throw new Error("A merged preview PR key is required.");
  }
  if (git("status", "--porcelain")) {
    throw new Error("Versioning requires a clean checkout of the PR merge commit.");
  }

  const mergedCommit = git("rev-parse", "HEAD");
  const changesets = readChangesets(mergedCommit);
  const bumpIndex = Math.min(2, ...changesets.map((changeset) => changeset.bumpIndex));

  git("config", "user.name", "github-actions[bot]");
  git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com");
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const tags = fetchDeploymentState();
    git("merge-base", "--is-ancestor", mergedCommit, remoteMaster);
    const existing = tags.find(({ key }) => key === DEPLOYMENT_KEY);
    if (existing) {
      if (existing.commit !== mergedCommit) {
        throw new Error("This deployment already has a version assigned to a different commit.");
      }
      return existing.version;
    }

    git("checkout", "--detach", remoteMaster);
    const version = updateManifests(tags[0]?.version, bumpIndex);
    consumeChangesets(changesets);
    git(
      "commit", "-m", `chore(version): bump frontend to ${version}`,
      "-m", `Deployment: ${DEPLOYMENT_KEY}`, "-m", "[skip ci]",
    );
    const tag = `${tagPrefix}${version}`;
    const tagRef = `refs/tags/${tag}`;
    git("tag", "--annotate", "--message", DEPLOYMENT_KEY, tag, mergedCommit);
    try {
      git("push", "--atomic", "origin", `HEAD:${masterRef}`, tagRef);
      return version;
    } catch {
      // Refresh master and candidate tags if another merge or bump won the race.
      git("tag", "--delete", tag);
    }
  }
  throw new Error("Could not commit the deployment version after three attempts. Check that GH_TOKEN can write contents and bypass the master ruleset.");
}

console.log(commitVersion());
