"use client";

import { newsDetailEn } from "@/i18n/en/news-detail";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";

import { StatusChip } from "@/components/page/shared/status-chip";

type CommodityConditionProps = {
  condition: string | null;
  fallbackLabel?: string;
};

type CommodityConditionPalette = {
  border: string;
  background: string;
  text: string;
};

export function getCommodityConditionPalette(condition: string | null): CommodityConditionPalette {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (normalized.includes("new") || normalized.includes("like new")) {
    return {
      border: "#bfe8d4",
      background: "#f1fbf5",
      text: "#1f7a4d",
    };
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return {
      border: "#cfe3fb",
      background: "#f4f9ff",
      text: "#245f9d",
    };
  }
  if (normalized.includes("open")) {
    return {
      border: "#f4dfb3",
      background: "#fff9ed",
      text: "#996515",
    };
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return {
      border: "#d8dbe6",
      background: "#f7f8fb",
      text: "#4b5563",
    };
  }

  return {
    border: "#cfeaea",
    background: "#ffffff",
    text: "#334155",
  };
}

export function getCommodityConditionClassName(condition: string | null) {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (normalized.includes("new") || normalized.includes("like new")) {
    return "border-[#bfe8d4] bg-[#f1fbf5] text-[#1f7a4d] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300";
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return "border-[#cfe3fb] bg-[#f4f9ff] text-[#245f9d] dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300";
  }
  if (normalized.includes("open")) {
    return "border-[#f4dfb3] bg-[#fff9ed] text-[#996515] dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300";
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return "border-[#d8dbe6] bg-[#f7f8fb] text-[#4b5563] dark:border-slate-500/40 dark:bg-slate-500/15 dark:text-slate-200";
  }

  return "border-[#cfeaea] bg-white text-slate-700 dark:border-[var(--sm-border)] dark:bg-[var(--sm-surface-subtle)] dark:text-[var(--sm-text-secondary)]";
}

export function getCommodityConditionEmoji(condition: string | null) {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return "📦";
  }
  if (normalized.includes("new") || normalized.includes("like new")) {
    return "🆕";
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return "♻️";
  }
  if (normalized.includes("open")) {
    return "📦";
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return "🔁";
  }

  return "🏷️";
}

export function getCommodityConditionDescription(
  condition: string | null,
  messages: ReturnType<typeof getNewsDetailMessages> = newsDetailEn,
) {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return messages.conditions.noExplicitLabel;
  }
  if (normalized.includes("new") || normalized.includes("like new")) {
    return messages.conditions.factoryNew;
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return messages.conditions.refurbished;
  }
  if (normalized.includes("open")) {
    return messages.conditions.openBox;
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return messages.conditions.used;
  }

  return messages.conditions.labeledAs(condition);
}

export function CommodityCondition({
  condition,
  fallbackLabel,
}: CommodityConditionProps) {
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);
  const label = condition?.trim() || fallbackLabel || messages.page.meta.unknown;

  return (
    <StatusChip
      label={label}
      emoji={getCommodityConditionEmoji(condition)}
      description={getCommodityConditionDescription(condition, messages)}
      className={getCommodityConditionClassName(condition)}
    />
  );
}
