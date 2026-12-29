"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightOutlined } from "@ant-design/icons";

import type {
  ModernChartScatterOption,
  ModernChartScatterSeries,
} from "@/components/charts/modern-chart-surface";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type AnalyticsAccent = "brand" | "emerald" | "ocean" | "amber" | "coral";

const ACCENT_DOT_STYLES: Record<AnalyticsAccent, string> = {
  brand: "bg-[var(--sm-brand-500)]",
  emerald: "bg-[var(--sm-accent-emerald)]",
  ocean: "bg-[var(--sm-accent-ocean)]",
  amber: "bg-[var(--sm-accent-amber)]",
  coral: "bg-[var(--sm-accent-coral)]",
};

const ACCENT_BAR_STYLES: Record<AnalyticsAccent, string> = {
  brand: "from-[var(--sm-brand-500)]/60 to-transparent",
  emerald: "from-[var(--sm-accent-emerald)]/60 to-transparent",
  ocean: "from-[var(--sm-accent-ocean)]/60 to-transparent",
  amber: "from-[var(--sm-accent-amber)]/60 to-transparent",
  coral: "from-[var(--sm-accent-coral)]/60 to-transparent",
};

export function formatAnalyticsUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function buildPricingScatterOption(params: {
  series: ModernChartScatterSeries[];
  showAverage: boolean;
  averageValue: number;
  averageLabel: string;
  averageStroke: string;
}): ModernChartScatterOption {
  const { series, showAverage, averageValue, averageLabel, averageStroke } = params;

  return {
    chart: "scatter",
    data: series,
    xTitle: "Days from first update",
    yTitle: "$",
    ...(showAverage
      ? {
          markers: [
            {
              id: "average",
              type: "line",
              axis: "y",
              value: Number(averageValue.toFixed(2)),
              label: averageLabel,
              stroke: averageStroke,
            },
          ],
        }
      : {}),
  };
}

function readEntityRecord(container: unknown): EntityRecord | null {
  if (typeof container !== "object" || !container || !("entity" in container)) {
    return null;
  }

  const candidate = (container as { entity?: unknown }).entity;
  return typeof candidate === "object" && candidate
    ? (candidate as EntityRecord)
    : null;
}

function extractEntityFromContainer(container: unknown): EntityRecord | null {
  if (typeof container !== "object" || !container) {
    return null;
  }

  const direct =
    readEntityRecord(container) ??
    readEntityRecord((container as { datum?: unknown }).datum) ??
    readEntityRecord((container as { raw?: unknown }).raw);
  if (direct) {
    return direct;
  }

  const points = (container as { points?: unknown }).points;
  if (Array.isArray(points)) {
    for (const point of points) {
      if (typeof point !== "object" || !point) {
        continue;
      }
      const entity =
        readEntityRecord(point) ??
        readEntityRecord((point as { datum?: unknown }).datum) ??
        readEntityRecord((point as { raw?: unknown }).raw);
      if (entity) {
        return entity;
      }
    }
  }

  const items = (container as { items?: unknown }).items;
  if (Array.isArray(items)) {
    for (const item of items) {
      const entity = extractEntityFromContainer(item);
      if (entity) {
        return entity;
      }
    }
  }

  return null;
}

export function extractChartPointEntity(params: unknown): EntityRecord | null {
  if (typeof params !== "object" || !params) {
    return null;
  }

  // Click payload shape ({ data: { entity | datum | raw | points } })
  if ("data" in params) {
    const fromData = extractEntityFromContainer(
      (params as { data?: unknown }).data,
    );
    if (fromData) {
      return fromData;
    }
  }

  // Tooltip payload shape ({ datum: { entity | points }, items: [{ datum: { entity } }] })
  const direct = extractEntityFromContainer(params);
  if (direct) {
    return direct;
  }

  if ("datum" in params) {
    return extractEntityFromContainer((params as { datum?: unknown }).datum);
  }

  return null;
}

type AnalyticsSectionHeaderProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  action?: ReactNode;
};

export function AnalyticsSectionHeader({
  eyebrow,
  title,
  description,
  action,
}: AnalyticsSectionHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-[var(--sm-text)] sm:text-2xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm leading-6 text-[var(--sm-text-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

type AnalyticsKpiCardProps = {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  accent?: AnalyticsAccent;
  href?: string;
};

export function AnalyticsKpiCard({
  label,
  value,
  detail,
  accent = "brand",
  href,
}: AnalyticsKpiCardProps) {
  const className = "relative min-w-0 overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-4 py-4 shadow-xs";
  const content = (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${ACCENT_BAR_STYLES[accent]}`}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sm-text-muted)]">
          {label}
        </p>
        {href ? (
          <ArrowRightOutlined aria-hidden="true" className="shrink-0 text-xs text-[var(--sm-link)]" />
        ) : (
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${ACCENT_DOT_STYLES[accent]}`}
          />
        )}
      </div>
      <p className="sm-numeral mt-2.5 truncate text-2xl font-bold tracking-[-0.03em] text-[var(--sm-text)] sm:text-[1.75rem]">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 text-xs font-medium wrap-anywhere text-[var(--sm-text-muted)]">
          {detail}
        </p>
      ) : null}
    </>
  );

  return href ? (
    <Link
      href={href}
      className={`${className} block transition-colors hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-link)]`}
    >
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

type AnalyticsChartCardProps = {
  eyebrow?: string;
  title?: ReactNode;
  description?: string;
  controls?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function AnalyticsChartCard({
  eyebrow,
  title,
  description,
  controls,
  children,
  className = "",
}: AnalyticsChartCardProps) {
  const hasHeader = Boolean(eyebrow || title || description || controls);

  return (
    <div
      className={[
        "sm-card flex flex-col overflow-hidden",
        className,
      ].join(" ")}
    >
      {hasHeader ? (
        <div className="flex flex-col gap-3 border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/65 px-5 py-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <div className="min-w-0">
            {eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                {eyebrow}
              </p>
            ) : null}
            {title ? (
              <h3 className="mt-1 text-base font-bold leading-snug tracking-[-0.015em] text-[var(--sm-text)] sm:text-[1.06rem]">
                {title}
              </h3>
            ) : null}
            {description ? (
              <p className="mt-1 max-w-[44rem] text-xs leading-5 text-[var(--sm-text-muted)] sm:text-sm sm:leading-6">
                {description}
              </p>
            ) : null}
          </div>
          {controls ? <div className="shrink-0">{controls}</div> : null}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col p-5">{children}</div>
    </div>
  );
}
