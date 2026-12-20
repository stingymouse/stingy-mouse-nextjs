import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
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

// The picker ESM locale repeats shared defaults that Next.js inlines as duplicate keys.
// Use the equivalent CommonJS locale so Next.js preserves the shared defaults spread.
const pickerLocale = "@rc-component/picker/locale/en_US";
const requireFromApp = createRequire(path.join(process.cwd(), "package.json"));
const requireFromAntd = createRequire(requireFromApp.resolve("antd"));
const pickerLocalePath = requireFromAntd.resolve(pickerLocale);
const pickerLocaleRelativePath = path
  .relative(process.cwd(), pickerLocalePath)
  .split(path.sep)
  .join("/");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // /admin -> /admin-panel and /settings -> /user-panel renames.
      // Permanent (308) so bookmarks and cached links follow along.
      {
        source: "/admin",
        destination: "/admin-panel",
        permanent: true,
      },
      {
        source: "/admin/:path*",
        destination: "/admin-panel/:path*",
        permanent: true,
      },
      {
        source: "/settings",
        destination: "/user-panel",
        permanent: true,
      },
      {
        source: "/settings/:path*",
        destination: "/user-panel/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns,
    formats: ["image/avif", "image/webp"],
  },
  turbopack: {
    resolveAlias: {
      [pickerLocale]: `./${pickerLocaleRelativePath}`,
    },
  },
  webpack(config) {
    config.resolve.alias[`${pickerLocale}$`] = pickerLocalePath;
    return config;
  },
};

export default nextConfig;
