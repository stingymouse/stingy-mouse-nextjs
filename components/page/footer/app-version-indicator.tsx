"use client";

import { useEffect, useState } from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getCommonMessages } from "@/i18n/get-common-messages";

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
  const locale = useLocaleOrDefault();
  const common = getCommonMessages(locale);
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
      className="text-xs text-[#7fa8ab]"
    >
      <span data-testid="app-version">v{appVersion}</span>
      {backendVersion ? (
        <span>
          {" "}
          ·{" "}
          <span data-testid="backend-version">
            {formatMessage(common.footer.backendVersion, {
              version: backendVersion,
            })}
          </span>
        </span>
      ) : null}
    </p>
  );
}