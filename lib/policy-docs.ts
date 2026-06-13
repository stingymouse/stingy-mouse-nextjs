import { readFile } from "node:fs/promises";
import path from "node:path";

function getStaticPagePath(fileName: string) {
  return path.join(process.cwd(), "public", "static-pages", fileName);
}

function localizedFileName(fileName: string, locale: string): string {
  const ext = path.extname(fileName);
  const base = fileName.slice(0, fileName.length - ext.length);
  return `${base}.${locale}${ext}`;
}

export async function loadStaticPolicyHtml(
  fileName: string,
  locale?: string,
): Promise<string> {
  if (locale && locale !== "en") {
    const candidate = localizedFileName(fileName, locale);
    try {
      const localeHtml = await readFile(getStaticPagePath(candidate), "utf8");
      return localeHtml;
    } catch {
      // locale-specific file not found — fall through to default
    }
  }

  const html = await readFile(getStaticPagePath(fileName), "utf8");

  return html
    .replace(/<h1>Privacy Policy<\/h1>/, "")
    .replace(/<p>Last updated: June 17, 2021<\/p>/, "");
}

