"use client";

import { usePathname } from "next/navigation";

/**
 * Renders the URL that triggered the 404 so visitors can spot typos
 * (e.g. /new-list instead of /news-list) instead of assuming the
 * route is broken. Renders nothing when no pathname is available,
 * such as during a static prerender of the not-found page.
 */
export function NotFoundPathname() {
  const pathname = usePathname();

  if (!pathname) {
    return null;
  }

  return (
    <p className="mt-4 max-w-xl">
      <code className="inline-block max-w-full break-all rounded-md border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--sm-text-secondary)]">
        {pathname}
      </code>
    </p>
  );
}