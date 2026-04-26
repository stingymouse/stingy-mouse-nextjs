"use client";

import { newsDetailEn } from "@/i18n/en/news-detail";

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
    return "border-[#bfe8d4] bg-[#f1fbf5] text-[#1f7a4d]";
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return "border-[#cfe3fb] bg-[#f4f9ff] text-[#245f9d]";
  }
  if (normalized.includes("open")) {
    return "border-[#f4dfb3] bg-[#fff9ed] text-[#996515]";
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return "border-[#d8dbe6] bg-[#f7f8fb] text-[#4b5563]";
  }

  return "border-[#cfeaea] bg-white text-slate-700";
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

export function getCommodityConditionDescription(condition: string | null) {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return newsDetailEn.conditions.noExplicitLabel;
  }
  if (normalized.includes("new") || normalized.includes("like new")) {
    return newsDetailEn.conditions.factoryNew;
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return newsDetailEn.conditions.refurbished;
  }
  if (normalized.includes("open")) {
    return newsDetailEn.conditions.openBox;
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return newsDetailEn.conditions.used;
  }

  return newsDetailEn.conditions.labeledAs(condition);
}

export function CommodityCondition({
  condition,
  fallbackLabel = newsDetailEn.page.meta.unknown,
}: CommodityConditionProps) {
  const label = condition?.trim() || fallbackLabel;

  return (
    <StatusChip
      label={label}
      emoji={getCommodityConditionEmoji(condition)}
      description={getCommodityConditionDescription(condition)}
      className={getCommodityConditionClassName(condition)}
    />
  );
}
