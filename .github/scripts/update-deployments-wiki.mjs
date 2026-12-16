import { lstatSync, readFileSync, writeFileSync } from "node:fs";

const {
  DEPLOYMENT_KIND,
  PR_NUMBER,
  PREVIEW_URLS,
  DEPLOYED_SHA,
  DEPLOYED_AT,
  DEPLOYMENT_RUN_ID,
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
  if (!positiveInteger.test(PR_NUMBER ?? "")) {
    throw new Error("A valid preview pull request number is required.");
  }
  const reportedUrls = JSON.parse(PREVIEW_URLS ?? "[]");
  if (!Array.isArray(reportedUrls)) {
    throw new Error("Expected an array of Cloudflare preview URLs.");
  }
  const knownPreviews = [
    ["Staging", `https://pr-${PR_NUMBER}.staging.stingymouse.com`],
    ["workers.dev", `https://pr-${PR_NUMBER}-stingy-mouse-nextjs.jingcai86.workers.dev`],
  ];
  const links = knownPreviews
    .filter(([, url]) => reportedUrls.includes(url) || reportedUrls.includes(`${url}/`))
    .map(([label, url]) => `[${label}](${url})`);
  if (links.length === 0) {
    throw new Error("Cloudflare returned no recognized preview URLs for this PR.");
  }

  return `| [#${PR_NUMBER}](${repository}/pull/${PR_NUMBER}) | ${links.join(" · ")} | ${commitLink} | ${runLink} |`;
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
  const site = "[stingymouse.com](https://stingymouse.com)";
  const productionRow = `| ${site} | ${commitLink} | ${runLink} | ${DEPLOYED_AT} |`;
  updateTable(lines, productionHeader, (rows) => {
    const current = rows.find((row) => row.startsWith(`| ${site} |`));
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
