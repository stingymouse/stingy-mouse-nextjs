const positiveInteger = /^[1-9][0-9]*$/;
const fullSha = /^[a-f0-9]{40}$/;
const semver = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)$/;

export function selectPreviewArtifact(masterCommit, repository, { artifact, run, workflow }) {
  if (!fullSha.test(masterCommit ?? "")) {
    throw new Error("A valid master commit SHA is required.");
  }
  if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repository ?? "")) {
    throw new Error("A valid GitHub repository is required.");
  }

  const artifactId = String(artifact.id ?? "");
  const runId = String(artifact.workflow_run?.id ?? "");
  const name = /^worker-build-([1-9][0-9]*)-([1-9][0-9]*)$/.exec(artifact.name ?? "");
  if (!positiveInteger.test(artifactId) || artifact.expired !== false || !name || name[1] !== runId) {
    throw new Error("The selected artifact is expired or is not a saved Worker build.");
  }

  const runAttempt = name[2];
  if (
    String(run.id) !== runId ||
    run.workflow_id !== workflow.id ||
    run.event !== "push" ||
    run.head_branch !== "master" ||
    run.repository?.full_name?.toLowerCase() !== repository.toLowerCase() ||
    run.head_repository?.full_name?.toLowerCase() !== repository.toLowerCase() ||
    run.head_sha !== masterCommit ||
    run.head_sha !== artifact.workflow_run.head_sha ||
    String(run.run_attempt) !== runAttempt ||
    run.status !== "completed" ||
    run.conclusion !== "success"
  ) {
    throw new Error("Expected an artifact from a successful Cloudflare Preview run for the checked-out master commit.");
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
