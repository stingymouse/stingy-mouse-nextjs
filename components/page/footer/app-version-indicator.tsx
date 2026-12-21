"use client";

import { useEffect, useState } from "react";

function readAppVersion() {
  const raw =
    typeof process.env.NEXT_PUBLIC_APP_VERSION === "string"
      ? process.env.NEXT_PUBLIC_APP_VERSION.trim()
      : "";
  return raw || "0.0.0";
}

function resolveBackendOrigin() {
  return (
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN ??
    process.env.BACKEND_ORIGIN ??
    ""
  )
    .trim()
    .replace(/\/$/, "");
}

export function AppVersionIndicator() {
  const [backendVersion, setBackendVersion] = useState<string | null>(null);
  const appVersion = readAppVersion();

  useEffect(() => {
    const backendOrigin = resolveBackendOrigin();
    if (!backendOrigin) {
      return;
    }

    let cancelled = false;

    void fetch(`${backendOrigin}/version`)
      .then(async (response) => {
        if (!response.ok) {
          return null;
        }
        const payload = (await response.json()) as {
          data?: { version?: unknown };
        };
        const version = payload?.data?.version;
        return typeof version === "string" && version.trim()
          ? version.trim()
          : null;
      })
      .then((version) => {
        if (!cancelled && version) {
          setBackendVersion(version);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <p
      data-testid="app-version-indicator"
      className="text-xs text-[var(--sm-footer-text-muted)]"
    >
      <span data-testid="app-version">v{appVersion}</span>
      {backendVersion ? (
        <span>
          {" "}
          · <span data-testid="backend-version">Backend v{backendVersion}</span>
        </span>
      ) : null}
    </p>
  );
}