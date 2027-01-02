"use client";

import {
  ModernChartSurface,
  type ModernChartOption,
} from "@/components/charts/modern-chart-surface";
import { AnalyticsChartCard } from "@/components/page/shared/analytics-primitives";
import type { EntityExperienceBundle, EntityRecord } from "@/lib/stingy-mouse-api";

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function readExperienceKeywordCount(entry: EntityRecord) {
  const countValue = entry._count;
  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
    if ("_all" in countValue) {
      return readNumber((countValue as { _all?: unknown })._all) ?? 0;
    }
  }

  return 0;
}

export function buildExperienceThemesRadarOption(params: {
  keywords: EntityRecord[];
  chartTitle: string;
  fallbackLabel: string;
  maxItems?: number;
}): ModernChartOption | null {
  const items = params.keywords.slice(0, params.maxItems ?? 8);
  if (!items.length) {
    return null;
  }

  return {
    chart: "radar",
    title: params.chartTitle,
    indexBy: "metric",
    keys: ["count"],
    data: items.map((entry) => ({
      metric: typeof entry.name === "string" ? entry.name : params.fallbackLabel,
      count: readExperienceKeywordCount(entry),
    })),
  };
}

type ExperienceThemesCardProps = {
  eyebrow: string;
  title: string;
  description?: string;
  chartTitle: string;
  fallbackLabel: string;
  emptyMessage: string;
  experiences?: EntityExperienceBundle | null;
  fallbackKeywords?: EntityRecord[];
  height?: number;
  className?: string;
};

export function ExperienceThemesCard({
  eyebrow,
  title,
  description,
  chartTitle,
  fallbackLabel,
  emptyMessage,
  experiences,
  fallbackKeywords = [],
  height = 270,
  className,
}: ExperienceThemesCardProps) {
  const primaryKeywords = Array.isArray(experiences?.all) ? experiences.all : [];
  const keywords = primaryKeywords.length > 0 ? primaryKeywords : fallbackKeywords;
  const option = buildExperienceThemesRadarOption({
    keywords,
    chartTitle,
    fallbackLabel,
  });

  return (
    <AnalyticsChartCard
      eyebrow={eyebrow}
      title={title}
      description={description}
      className={className}
    >
      <ModernChartSurface
        option={option}
        height={height}
        emptyMessage={emptyMessage}
      />
    </AnalyticsChartCard>
  );
}
