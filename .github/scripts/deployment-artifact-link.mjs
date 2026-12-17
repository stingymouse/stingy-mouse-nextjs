const positiveInteger = /^[1-9]\d*$/;
const versionNumber = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const repositoryName = /^[a-z0-9-]+\/[a-z0-9_.-]+$/i;

export function getDeploymentArtifactLink(env, runId) {
  const { DEPLOYMENT_VERSION, ARTIFACT_ID, GITHUB_REPOSITORY } = env;
  if (!DEPLOYMENT_VERSION && !ARTIFACT_ID) return undefined;

  if (!versionNumber.test(DEPLOYMENT_VERSION ?? "")) {
    throw new Error("A valid deployment version is required.");
  }
  if (!ARTIFACT_ID) return `v${DEPLOYMENT_VERSION}`;

  if (
    !positiveInteger.test(ARTIFACT_ID) ||
    !positiveInteger.test(runId ?? "") ||
    !repositoryName.test(GITHUB_REPOSITORY ?? "")
  ) {
    throw new Error("Valid artifact metadata is required.");
  }

  const artifactUrl =
    `https://github.com/${GITHUB_REPOSITORY}/actions/runs/${runId}/artifacts/${ARTIFACT_ID}`;
  return `v${DEPLOYMENT_VERSION} · [Artifact ${ARTIFACT_ID}](${artifactUrl})`;
}
