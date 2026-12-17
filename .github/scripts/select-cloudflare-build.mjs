import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const positiveInteger = /^[1-9][0-9]*$/;
const fullSha = /^[a-f0-9]{40}$/;
const semver = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)$/;
const previewWorkflow = "deploy-cloudflare-preview.yml";

export async function selectPreviewArtifact(artifactId, repository, request) {
  if (!positiveInteger.test(artifactId ?? "")) {
    throw new Error("Enter the numeric artifact ID from the approved PR preview.");
  }
  if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repository ?? "")) {
    throw new Error("A valid GitHub repository is required.");
  }

  const actions = `repos/${repository}/actions`;
  const artifact = await request(`${actions}/artifacts/${artifactId}`);
  const runId = String(artifact.workflow_run?.id ?? "");
  const name = /^worker-build-([1-9][0-9]*)-([1-9][0-9]*)$/.exec(artifact.name ?? "");
  if (String(artifact.id) !== artifactId || artifact.expired !== false || !name || name[1] !== runId) {
    throw new Error("The selected artifact is expired or is not a saved Worker build.");
  }

  const runAttempt = name[2];
  const [run, workflow] = await Promise.all([
    request(`${actions}/runs/${runId}/attempts/${runAttempt}`),
    request(`${actions}/workflows/${previewWorkflow}`),
  ]);
  if (
    String(run.id) !== runId ||
    run.workflow_id !== workflow.id ||
    run.event !== "push" ||
    run.head_branch !== "master" ||
    run.repository?.full_name?.toLowerCase() !== repository.toLowerCase() ||
    run.head_repository?.full_name?.toLowerCase() !== repository.toLowerCase() ||
    !fullSha.test(run.head_sha ?? "") ||
    run.head_sha !== artifact.workflow_run.head_sha ||
    String(run.run_attempt) !== runAttempt ||
    run.status !== "completed" ||
    run.conclusion !== "success"
  ) {
    throw new Error("Select an artifact from a successful Cloudflare Preview run on master.");
  }

  return { artifactId, runId, runAttempt, commit: run.head_sha };
}

export function validateBuildManifest(manifest, { runId, runAttempt, commit }) {
  if (
    !manifest ||
    !positiveInteger.test(runId ?? "") ||
    !positiveInteger.test(runAttempt ?? "") ||
    !fullSha.test(commit ?? "") ||
    manifest.runId !== runId ||
    manifest.runAttempt !== runAttempt ||
    manifest.commit !== commit ||
    typeof manifest.version !== "string" ||
    !semver.test(manifest.version) ||
    !Number.isSafeInteger(manifest.pullRequest) ||
    manifest.pullRequest < 1
  ) {
    throw new Error("The Worker build manifest does not match the selected preview artifact.");
  }

  return { version: manifest.version, commit: manifest.commit, pullRequest: manifest.pullRequest };
}

async function githubRequest(path) {
  const { GITHUB_API_URL, GH_TOKEN } = process.env;
  if (!GITHUB_API_URL || !GH_TOKEN) {
    throw new Error("GitHub API credentials are required to verify the selected build.");
  }
  const response = await fetch(`${GITHUB_API_URL}/${path}`, {
    headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${GH_TOKEN}` },
  });
  if (!response.ok) {
    throw new Error(`GitHub could not verify the selected build (HTTP ${response.status}).`);
  }
  return response.json();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , command, manifestPath] = process.argv;
  const { ARTIFACT_ID, GITHUB_REPOSITORY, PREVIEW_RUN_ID, PREVIEW_RUN_ATTEMPT, PREVIEW_COMMIT } = process.env;

  if (command === "select") {
    const selection = await selectPreviewArtifact(ARTIFACT_ID, GITHUB_REPOSITORY, githubRequest);
    console.log(`artifact-id=${selection.artifactId}\nrun-id=${selection.runId}\nrun-attempt=${selection.runAttempt}\ncommit=${selection.commit}`);
  } else if (command === "manifest" && manifestPath) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const build = validateBuildManifest(manifest, {
      runId: PREVIEW_RUN_ID, runAttempt: PREVIEW_RUN_ATTEMPT, commit: PREVIEW_COMMIT,
    });
    console.log(`version=${build.version}\ncommit=${build.commit}\npr-number=${build.pullRequest}`);
  } else {
    throw new Error("Expected select or manifest <path>.");
  }
}
