export function getPreviewLinks(prNumber, previewUrls) {
  if (!/^[1-9]\d*$/.test(prNumber ?? "") || !Number.isSafeInteger(Number(prNumber))) {
    throw new Error("A valid preview pull request number is required.");
  }

  const reportedUrls = JSON.parse(previewUrls ?? "[]");
  if (!Array.isArray(reportedUrls)) {
    throw new Error("Expected an array of Cloudflare preview URLs.");
  }

  const knownPreviews = [
    ["Staging", `https://pr-${prNumber}.staging.stingymouse.com`],
    ["workers.dev", `https://pr-${prNumber}-stingy-mouse-nextjs.jingcai86.workers.dev`],
  ];
  const links = knownPreviews
    .filter(([, url]) => reportedUrls.includes(url) || reportedUrls.includes(`${url}/`))
    .map(([label, url]) => `[${label}](${url})`);
  if (links.length === 0) {
    throw new Error("Cloudflare returned no recognized preview URLs for this PR.");
  }
  return links;
}
