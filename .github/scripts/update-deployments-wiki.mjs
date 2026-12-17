import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { getPreviewLinks } from "./cloudflare-preview-links.mjs";
import { getDeploymentArtifactLink } from "./deployment-artifact-link.mjs";

const {
  DEPLOYMENT_KIND,
  PR_NUMBER,
  PREVIEW_URLS,
  DEPLOYED_SHA,
  DEPLOYED_AT,
  DEPLOYMENT_RUN_ID,
  ARTIFACT_RUN_ID,
  GITHUB_REPOSITORY,
} = process.env;

const positiveInteger = /^[1-9]\d*$/;
const utcTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

if (
  !["preview", "production"].includes(DEPLOYMENT_KIND) ||
  !positiveInteger.test(DEPLOYMENT_RUN_ID ?? "") ||
  !/^[a-f0-9]{40}$/.test(DEPLOYED_SHA ?? "") ||
  !/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(GITHUB_REPOSITORY ?? "")
) {
  throw new Error("Valid deployment metadata is required.");
}

const repository = `https://github.com/${GITHUB_REPOSITORY}`;
const commitLink = `[${DEPLOYED_SHA.slice(0, 7)}](${repository}/commit/${DEPLOYED_SHA})`;
const runLink = `[View run](${repository}/actions/runs/${DEPLOYMENT_RUN_ID})`;
const artifactLink = getDeploymentArtifactLink(
  process.env,
  ARTIFACT_RUN_ID || (DEPLOYMENT_KIND === "preview" ? DEPLOYMENT_RUN_ID : undefined),
);
const deployedBuild = artifactLink ? `${commitLink}<br>${artifactLink}` : commitLink;
const separator = "| --- | --- | --- | --- |";
const productionHeader = "| Site | Deployed commit | Actions run | Deployed at (UTC) |";
const previewHeader = "| Pull request | Preview | Deployed commit | Actions run |";
const deploymentPage = "Deployments.md";
const legacyPage = "Preview-Deployments.md";
const transitionNote = "During the workflow update, newer previews may appear in [Preview Deployments](Preview-Deployments).";
const initialPage = [
  "## Production",
  "",
  "Latest successful production deployment from GitHub Actions.",
  "",
  productionHeader,
  separator,
  "",
  "## PR previews",
  "",
  "One row per pull request. GitHub Actions updates this list after each successful preview deployment.",
  "",
  previewHeader,
  separator,
  "",
].join("\n");

function readPage(path) {
  const page = lstatSync(path, { throwIfNoEntry: false });
  if (page && !page.isFile()) {
    throw new Error(`${path} must be a regular file.`);
  }
  return page ? readFileSync(path, "utf8") : undefined;
}

function updateTable(lines, header, updateRows) {
  const start = lines.indexOf(header) + 2;
  if (start < 2 || lines[start - 1] !== separator) {
    throw new Error(`Missing Deployments table: ${header}`);
  }
  let end = start;
  while (lines[end]?.startsWith("| ")) {
    end += 1;
  }
  lines.splice(start, end - start, ...updateRows(lines.slice(start, end)));
}

function createPreviewRow() {
  const links = getPreviewLinks(PR_NUMBER, PREVIEW_URLS);
  return `| [#${PR_NUMBER}](${repository}/pull/${PR_NUMBER}) | ${links.join(" · ")} | ${deployedBuild} | ${runLink} |`;
}

function mergePreviewRows(rows, incomingRows) {
  const previews = new Map();
  const otherRows = [];
  for (const row of rows) {
    const pr = row.match(/^\| \[#([1-9]\d*)\]\(/)?.[1];
    const run = row.match(/\/actions\/runs\/([1-9]\d*)\) \|$/)?.[1];
    if (pr && run) {
      previews.set(pr, { row, run: Number(run) });
    } else {
      otherRows.push(row);
    }
  }
  for (const row of incomingRows) {
    const pr = row.match(/^\| \[#([1-9]\d*)\]\(/)?.[1];
    const run = row.match(/\/actions\/runs\/([1-9]\d*)\) \|$/)?.[1];
    if (pr && run && Number(run) >= (previews.get(pr)?.run ?? 0)) {
      previews.set(pr, { row, run: Number(run) });
    }
  }
  const latestRows = [...previews.values()].sort((a, b) => b.run - a.run).map(({ row }) => row);
  return [...latestRows, ...otherRows];
}

const legacy = readPage(legacyPage);
const lines = (readPage(deploymentPage) ?? initialPage)
  .split(/\r?\n/)
  .filter((line) => line !== transitionNote);

const incomingPreviews = legacy?.split(/\r?\n/) ?? [];
if (DEPLOYMENT_KIND === "preview") {
  incomingPreviews.push(createPreviewRow());
} else {
  if (!utcTimestamp.test(DEPLOYED_AT ?? "") || Number.isNaN(Date.parse(DEPLOYED_AT))) {
    throw new Error("A valid production deployment timestamp is required.");
  }
  const customDomain = "[stingymouse.com](https://stingymouse.com)";
  const workersDev = "[workers.dev](https://stingy-mouse-nextjs.jingcai86.workers.dev)";
  const productionRow = `| ${customDomain} · ${workersDev} | ${deployedBuild} | ${runLink} | ${DEPLOYED_AT} |`;
  updateTable(lines, productionHeader, (rows) => {
    const current = rows.find((row) => row.startsWith(`| ${customDomain}`));
    const currentTime = current?.match(/\| (\S+) \|$/)?.[1] ?? "";
    return currentTime > DEPLOYED_AT ? rows : [productionRow, ...rows.filter((row) => row !== current)];
  });
}

updateTable(lines, previewHeader, (rows) => mergePreviewRows(rows, incomingPreviews));
writeFileSync(deploymentPage, lines.join("\n"), "utf8");

// Keep the old table inside a comment so in-flight runs can finish with the old writer.
// A later run imports any rows those runs add to the old page.
writeFileSync(legacyPage, [
  "Cloudflare deployment links moved to [Deployments](Deployments).",
  "",
  "<!--",
  previewHeader,
  separator,
  "-->",
  "",
].join("\n"), "utf8");
