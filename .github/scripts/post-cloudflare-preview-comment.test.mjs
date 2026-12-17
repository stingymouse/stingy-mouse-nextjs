import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { getPreviewLinks } from "./cloudflare-preview-links.mjs";
import { upsertPrComment } from "./upsert-pr-comment.mjs";

test("the preview comment contains both published links, the build artifact, the limits, and the Wiki", () => {
  const script = fileURLToPath(new URL("./post-cloudflare-preview-comment.mjs", import.meta.url));
  const body = execFileSync(process.execPath, [script], {
    encoding: "utf8",
    env: {
      PR_NUMBER: "43",
      GITHUB_REPOSITORY: "stingymouse/stingy-mouse-nextjs",
      GITHUB_RUN_ID: "130",
      DEPLOYMENT_VERSION: "0.2.0",
      ARTIFACT_ID: "234",
      PREVIEW_URLS: JSON.stringify([
        "https://pr-43.staging.stingymouse.com/",
        "https://pr-43-stingy-mouse-nextjs.jingcai86.workers.dev",
        "https://example.com/",
      ]),
    },
  });
  assert.match(body, /\[Staging\]\(https:\/\/pr-43\.staging\.stingymouse\.com\)/);
  assert.match(body, /\[workers\.dev\]\(https:\/\/pr-43-stingy-mouse-nextjs\.jingcai86\.workers\.dev\)/);
  assert.ok(body.includes(
    "v0.2.0 · [Artifact 234](https://github.com/stingymouse/stingy-mouse-nextjs/actions/runs/130/artifacts/234)",
  ));
  assert.match(body, /^100 previews max\.$/m);
  assert.match(body, /\/wiki\/Deployments\)/);
  assert.doesNotMatch(body, /developers\.cloudflare\.com/);
  assert.doesNotMatch(body, /example\.com/);
  assert.throws(() => getPreviewLinks("43", '["https://pr-42.staging.stingymouse.com"]'), /no recognized preview URLs/);
});

test("a push run posts to the resolved PR and reruns find the existing bot comment", async (t) => {
  const marker = "<!-- stingymouse-cloudflare-preview -->";
  const body = `${marker}\nPreview is ready.`;
  const repo = "stingymouse/stingy-mouse-nextjs";
  const endpoint = `https://api.github.com/repos/${repo}/issues`;
  const env = { GITHUB_TOKEN: "placeholder", GITHUB_REPOSITORY: repo };
  const existing = { id: 42, user: { login: "github-actions[bot]" }, body };
  const otherComments = Array.from({ length: 100 }, (_, index) => ({
    id: index + 100,
    user: { login: "person" },
    body,
  }));
  const replies = [[], null, otherComments, [existing], null];
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([url.toString(), options.method ?? "GET", options.body]);
    return Response.json(replies.shift());
  });

  await upsertPrComment(marker, body, env, 43);
  await upsertPrComment(marker, body, env, 43);

  assert.deepEqual(calls, [
    [`${endpoint}/43/comments?per_page=100&page=1`, "GET", undefined],
    [`${endpoint}/43/comments`, "POST", JSON.stringify({ body })],
    [`${endpoint}/43/comments?per_page=100&page=1`, "GET", undefined],
    [`${endpoint}/43/comments?per_page=100&page=2`, "GET", undefined],
    [`${endpoint}/comments/42`, "PATCH", JSON.stringify({ body })],
  ]);
});
