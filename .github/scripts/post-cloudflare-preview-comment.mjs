import { getPreviewLinks } from "./cloudflare-preview-links.mjs";
import { upsertPrComment } from "./upsert-pr-comment.mjs";

const marker = "<!-- stingymouse-cloudflare-preview -->";
const { PR_NUMBER, PREVIEW_URLS } = process.env;
const links = getPreviewLinks(PR_NUMBER, PREVIEW_URLS);
const body = [
  marker,
  "This PR has been deployed to a Cloudflare preview.",
  "",
  ...links.map((link) => `- ${link}`),
  "",
  "100 previews max.",
  "",
  "[Deployments Wiki](https://github.com/stingymouse/stingy-mouse-nextjs/wiki/Deployments)",
].join("\n");

await upsertPrComment(marker, body, process.env, Number(PR_NUMBER));
