import { getPreviewLinks } from "./cloudflare-preview-links.mjs";
import { getDeploymentArtifactLink } from "./deployment-artifact-link.mjs";
import { upsertPrComment } from "./upsert-pr-comment.mjs";

const marker = "<!-- stingymouse-cloudflare-preview -->";
const { PR_NUMBER, PREVIEW_URLS, GITHUB_RUN_ID } = process.env;
const links = getPreviewLinks(PR_NUMBER, PREVIEW_URLS);
const artifactLink = getDeploymentArtifactLink(process.env, GITHUB_RUN_ID);
const body = [
  marker,
  "This PR has been deployed to a Cloudflare preview.",
  "",
  ...(artifactLink ? [artifactLink, ""] : []),
  ...links.map((link) => `- ${link}`),
  "",
  "100 previews max.",
  "",
  "[Deployments Wiki](https://github.com/stingymouse/stingy-mouse-nextjs/wiki/Deployments)",
].join("\n");

await upsertPrComment(marker, body, process.env, Number(PR_NUMBER));
