import type { NextConfig } from "next";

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
  images: {
    remotePatterns,
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
