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
  "Cloudflare allows 100 previews per Worker on Free or 500 on Paid, with 100 deployments per preview. At the preview limit, Cloudflare removes the preview that was deployed to least recently. [Cloudflare preview limits](https://developers.cloudflare.com/workers/previews/#limits)",
  "",
  "[Deployments Wiki](https://github.com/stingymouse/stingy-mouse-nextjs/wiki/Deployments)",
].join("\n");

await upsertPrComment(marker, body, process.env, Number(PR_NUMBER));
