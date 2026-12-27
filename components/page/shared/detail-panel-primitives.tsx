"use client";

import { useEffect, useRef, useState } from "react";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";

export type PanelState<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "loaded"; data: T };

/**
 * Loads a lazy tab panel's data once per unique `load` callback when no initial
 * server payload was provided, deduping concurrent mounts for the same loader.
 */
export function usePanelData<T>(
  initialData: T | null,
  load: () => Promise<T>,
): PanelState<T> {
  const requestRef = useRef<{ load: () => Promise<T>; promise: Promise<T> } | null>(
    null,
  );
  const [result, setResult] = useState<{
    load: () => Promise<T>;
    state: PanelState<T>;
  } | null>(null);

  useEffect(() => {
    if (initialData !== null) return;

    const previous = requestRef.current;
    const request =
      previous?.load === load ? previous : { load, promise: load() };
    requestRef.current = request;

    let cancelled = false;
    void request.promise.then(
      (data) => {
        if (!cancelled) setResult({ load, state: { status: "loaded", data } });
      },
      () => {
        if (!cancelled) setResult({ load, state: { status: "error" } });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [initialData, load]);

  if (initialData !== null) return { status: "loaded", data: initialData };
  return result?.load === load ? result.state : { status: "loading" };
}

type AnalyticsPanelSkeletonProps = {
  cards?: 3 | 6;
};

export function AnalyticsPanelSkeleton({
  cards = 6,
}: AnalyticsPanelSkeletonProps) {
  const locale = useLocaleOrDefault();
  const analyticsAria = getCommonMessages(locale).ui.analyticsAria;
  const gridClass =
    cards === 3
      ? "grid gap-4 sm:grid-cols-3"
      : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";
  const spacingClass = cards === 3 ? "space-y-6" : "space-y-5";
  const chartHeightClass = cards === 3 ? "h-80" : "h-72";

  return (
    <div
      aria-busy="true"
      aria-label={analyticsAria}
      role="status"
      className={`${spacingClass} motion-safe:animate-pulse`}
    >
      <div className={gridClass} aria-hidden="true">
        {Array.from({ length: cards }, (_, index) => (
          <div
            key={index}
            className="h-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className={`${chartHeightClass} rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]`}
      />
    </div>
  );
}
