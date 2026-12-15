import { readFileSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

function readAppVersion() {
  try {
    const raw = readFileSync(path.join(process.cwd(), "package.json"), "utf8");
    const parsed = JSON.parse(raw) as { version?: unknown };
    return typeof parsed.version === "string" && parsed.version.trim()
      ? parsed.version.trim()
      : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

const appVersion = readAppVersion();

function buildRemotePattern(origin?: string) {
  if (!origin) {
    return null;
  }

  try {
    const url = new URL(origin);

    return {
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/**",
    };
  } catch {
    return null;
  }
}

const remotePatterns = [
  buildRemotePattern(process.env.NEXT_PUBLIC_BACKEND_ORIGIN),
  buildRemotePattern(process.env.BACKEND_ORIGIN),
].filter((pattern): pattern is NonNullable<typeof pattern> => Boolean(pattern));

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  images: {
    remotePatterns,
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
