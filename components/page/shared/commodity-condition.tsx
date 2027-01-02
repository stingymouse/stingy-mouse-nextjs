"use client";

import {
  CheckCircleOutlined,
  HistoryOutlined,
  InboxOutlined,
  SyncOutlined,
  TagOutlined,
} from "@ant-design/icons";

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

type ConditionBucket = "new" | "refurbished" | "openBox" | "used" | "other";

function resolveConditionBucket(condition: string | null): ConditionBucket {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return "other";
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return "refurbished";
  }
  if (normalized.includes("new") || normalized.includes("like new")) {
    return "new";
  }
  if (normalized.includes("open")) {
    return "openBox";
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return "used";
  }

  return "other";
}

export function getCommodityConditionPalette(condition: string | null): CommodityConditionPalette {
  switch (resolveConditionBucket(condition)) {
    case "new":
      return {
        border: "#bfe8d4",
        background: "#f1fbf5",
        text: "#1f7a4d",
      };
    case "refurbished":
      return {
        border: "#cfe3fb",
        background: "#f4f9ff",
        text: "#245f9d",
      };
    case "openBox":
      return {
        border: "#f4dfb3",
        background: "#fff9ed",
        text: "#996515",
      };
    case "used":
      return {
        border: "#d8dbe6",
        background: "#f7f8fb",
        text: "#4b5563",
      };
    default:
      return {
        border: "#cfeaea",
        background: "#ffffff",
        text: "#334155",
      };
  }
}

export function getCommodityConditionClassName(condition: string | null) {
  switch (resolveConditionBucket(condition)) {
    case "new":
      return "border-emerald-200/90 bg-emerald-50/90 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300";
    case "refurbished":
      return "border-sky-200/90 bg-sky-50/90 text-sky-700 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300";
    case "openBox":
      return "border-amber-200/90 bg-amber-50/90 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300";
    case "used":
      return "border-slate-200 bg-slate-100/80 text-slate-700 dark:border-slate-500/40 dark:bg-slate-500/15 dark:text-slate-200";
    default:
      return "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)]";
  }
}

export function getCommodityConditionEmoji(condition: string | null) {
  const normalized = condition?.trim().toLowerCase() ?? "";
  if (!normalized) {
    return "📦";
  }

  switch (resolveConditionBucket(condition)) {
    case "new":
      return "🆕";
    case "refurbished":
      return "♻️";
    case "openBox":
      return "📦";
    case "used":
      return "🔁";
    default:
      return "🏷️";
  }
}

function getCommodityConditionIcon(condition: string | null) {
  switch (resolveConditionBucket(condition)) {
    case "new":
      return <CheckCircleOutlined />;
    case "refurbished":
      return <SyncOutlined />;
    case "openBox":
      return <InboxOutlined />;
    case "used":
      return <HistoryOutlined />;
    default:
      return <TagOutlined />;
  }
}

export function getCommodityConditionDescription(
  condition: string | null,
  messages: ReturnType<typeof getNewsDetailMessages> = newsDetailEn,
) {
  const normalized = condition?.trim().toLowerCase() ?? "";
  if (!normalized) {
    return messages.conditions.noExplicitLabel;
  }

  switch (resolveConditionBucket(condition)) {
    case "new":
      return messages.conditions.factoryNew;
    case "refurbished":
      return messages.conditions.refurbished;
    case "openBox":
      return messages.conditions.openBox;
    case "used":
      return messages.conditions.used;
    default:
      return messages.conditions.labeledAs(condition);
  }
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
      icon={getCommodityConditionIcon(condition)}
      description={getCommodityConditionDescription(condition, messages)}
      className={getCommodityConditionClassName(condition)}
    />
  );
}
