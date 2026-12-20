"use client";

import type { ReactNode } from "react";

import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type HomeAccent = "brand" | "emerald" | "ocean" | "amber" | "coral";

const ACCENT_DOT_STYLES: Record<HomeAccent, string> = {
  brand: "bg-[var(--sm-brand-500)]",
  emerald: "bg-[var(--sm-accent-emerald)]",
  ocean: "bg-[var(--sm-accent-ocean)]",
  amber: "bg-[var(--sm-accent-amber)]",
  coral: "bg-[var(--sm-accent-coral)]",
};

const ACCENT_BAR_STYLES: Record<HomeAccent, string> = {
  brand: "from-[var(--sm-brand-500)]/60 to-transparent",
  emerald: "from-[var(--sm-accent-emerald)]/60 to-transparent",
  ocean: "from-[var(--sm-accent-ocean)]/60 to-transparent",
  amber: "from-[var(--sm-accent-amber)]/60 to-transparent",
  coral: "from-[var(--sm-accent-coral)]/60 to-transparent",
};

export function extractHomeChartEntity(params: unknown): EntityRecord | null {
  if (
    typeof params === "object" &&
    params &&
    "data" in params &&
    typeof params.data === "object" &&
    params.data &&
    "entity" in params.data
  ) {
    const candidate = (params.data as { entity?: unknown }).entity;
    return typeof candidate === "object" && candidate
      ? (candidate as EntityRecord)
      : null;
  }

  return null;
}

export function computeHomeSavingsPercent(
  price: unknown,
  formalPrice: unknown,
): number | null {
  const numericPrice = typeof price === "number" ? price : Number(price);
  const numericFormal =
    typeof formalPrice === "number" ? formalPrice : Number(formalPrice);

  if (
    !Number.isFinite(numericPrice) ||
    !Number.isFinite(numericFormal) ||
    numericFormal <= 0 ||
    numericPrice < 0 ||
    numericPrice >= numericFormal
  ) {
    return null;
  }

  const pct = Math.round(((numericFormal - numericPrice) / numericFormal) * 100);
  return pct >= 5 ? pct : null;
}

export function HomeSectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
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

export function HomeKpiTile({
  label,
  value,
  detail,
  accent = "brand",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  accent?: HomeAccent;
}) {
  return (
    <div className="relative overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-4 py-4 shadow-xs">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${ACCENT_BAR_STYLES[accent]}`}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sm-text-muted)]">
          {label}
        </p>
        <span
          aria-hidden="true"
          className={`h-2 w-2 shrink-0 rounded-full ${ACCENT_DOT_STYLES[accent]}`}
        />
      </div>
      <p className="sm-numeral mt-2.5 truncate text-2xl font-bold tracking-[-0.03em] text-[var(--sm-text)] sm:text-[1.75rem]">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 text-xs font-medium text-[var(--sm-text-muted)]">
          {detail}
        </p>
      ) : null}
    </div>
  );
}

export function HomePanelCard({
  eyebrow,
  title,
  description,
  controls,
  children,
  className = "",
}: {
  eyebrow?: string;
  title?: ReactNode;
  description?: string;
  controls?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={["sm-card flex flex-col overflow-hidden", className].join(" ")}>
      <div className="flex flex-col gap-3 border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/65 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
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

      <div className="flex flex-1 flex-col p-5">{children}</div>
    </div>
  );
}
