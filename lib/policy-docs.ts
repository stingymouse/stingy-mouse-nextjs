import { readFile } from "node:fs/promises";
import path from "node:path";

function getStaticPagePath(fileName: string) {
  return path.join(process.cwd(), "public", "static-pages", fileName);
}

export async function loadStaticPolicyHtml(fileName: string) {
  const html = await readFile(getStaticPagePath(fileName), "utf8");

  return html
    .replace(/<h1>Privacy Policy<\/h1>/, "")
    .replace(/<p>Last updated: June 17, 2021<\/p>/, "");
}
