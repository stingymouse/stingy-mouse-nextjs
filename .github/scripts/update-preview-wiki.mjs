import { lstatSync, readFileSync, writeFileSync } from "node:fs";

const { PR_NUMBER, PREVIEW_URLS, DEPLOYED_SHA, DEPLOYMENT_RUN_ID, GITHUB_REPOSITORY } = process.env;

if (
  !/^[1-9]\d*$/.test(PR_NUMBER ?? "") ||
  !/^[1-9]\d*$/.test(DEPLOYMENT_RUN_ID ?? "") ||
  !/^[a-f0-9]{40}$/.test(DEPLOYED_SHA ?? "") ||
  !/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(GITHUB_REPOSITORY ?? "")
) {
  throw new Error("Valid deployment metadata is required.");
}

const reportedUrls = JSON.parse(PREVIEW_URLS ?? "[]");
const knownPreviews = [
  ["Staging", `https://pr-${PR_NUMBER}.staging.stingymouse.com`],
  ["workers.dev", `https://pr-${PR_NUMBER}-stingy-mouse-nextjs.jingcai86.workers.dev`],
];
if (!Array.isArray(reportedUrls)) {
  throw new Error("Expected an array of Cloudflare preview URLs.");
}

const links = knownPreviews
  .filter(([, url]) => reportedUrls.includes(url) || reportedUrls.includes(`${url}/`))
  .map(([label, url]) => `[${label}](${url})`);
if (links.length === 0) {
  throw new Error("Cloudflare returned no recognized preview URLs for this PR.");
}

const separator = "| --- | --- | --- | --- |";
const initialPage = [
  "One row per pull request. GitHub Actions updates this list after a successful preview deployment.",
  "",
  "| Pull request | Preview | Deployed commit | Actions run |",
  separator,
  "",
].join("\n");

const pagePath = "Preview-Deployments.md";
const page = lstatSync(pagePath, { throwIfNoEntry: false });
if (page && !page.isFile()) {
  throw new Error("The Preview Deployments page must be a regular file.");
}
const repository = `https://github.com/${GITHUB_REPOSITORY}`;
const rowStart = `| [#${PR_NUMBER}](${repository}/pull/${PR_NUMBER}) |`;
const row = [
  rowStart,
  `${links.join(" · ")} |`,
  `[${DEPLOYED_SHA.slice(0, 7)}](${repository}/commit/${DEPLOYED_SHA}) |`,
  `[View run](${repository}/actions/runs/${DEPLOYMENT_RUN_ID}) |`,
].join(" ");

const existingPage = page ? readFileSync(pagePath, "utf8") : initialPage;
const lines = existingPage.split("\n").filter((line) => !line.startsWith(rowStart));
const tableStart = lines.indexOf(separator);
if (tableStart === -1) {
  throw new Error("The Preview Deployments table header is missing.");
}

lines.splice(tableStart + 1, 0, row);
writeFileSync(pagePath, lines.join("\n"), "utf8");
