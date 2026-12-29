"use client";

import React from "react";
import Image from "next/image";
import { Tooltip } from "antd";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";

type DetailHeroStat = {
  label: string;
  value: string;
  kind?: string;
  count?: number | null;
};

type DetailHeroStatsProps = {
  stats: DetailHeroStat[];
  className?: string;
  badgeClassName?: string;
  valueClassName?: string;
  entityId?: string;
  entityType?: string;
};

function joinClasses(...classes: Array<string | null | undefined | false>) {
  return classes.filter(Boolean).join(" ");
}

const statDisplayOrder = new Map<string, number>([
  ["views", 0],
  ["view", 0],
  ["rating", 1],
  ["likes", 2],
  ["like", 2],
  ["watching", 3],
  ["watch", 3],
  ["bookmarks", 3],
  ["interested", 3],
  ["comments", 4],
  ["comment", 4],
]);

function HeartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-[18px] w-[18px] shrink-0 text-[#74a4aa]"
      fill="currentColor"
    >
      <path d="M12 21.35 10.55 20C5.4 15.24 2 12.09 2 8.25 2 5.1 4.42 2.75 7.5 2.75c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.35 5.5 5.5 0 3.84-3.4 6.99-8.55 11.76L12 21.35Z" />
    </svg>
  );
}

function getStatEmoji(stat: DetailHeroStat) {
  const token = (stat.kind ?? stat.label).trim().toLowerCase();

  if (token.includes("bookmark")) return "🔖";
  if (token.includes("watch")) {
    return "👀";
  }
  if (token.includes("interest")) {
    return "🙋";
  }
  if (token.includes("rating")) {
    return "🐭";
  }
  if (token.includes("comment")) {
    return "💬";
  }
  if (token.includes("view")) {
    return "👁️";
  }
  if (token.includes("review")) {
    return "📝";
  }
  if (token.includes("news")) {
    return "📰";
  }

  return "•";
}

function getStatImagePath(stat: DetailHeroStat) {
  const token = (stat.kind ?? stat.label).trim().toLowerCase();

  if (token.includes("rating")) {
    return "/assets/theme-mouse/score/c3.svg";
  }

  return null;
}

function isLikeStat(stat: DetailHeroStat) {
  const token = (stat.kind ?? stat.label).trim().toLowerCase();
  return token.includes("like");
}

function isWatchingStat(stat: DetailHeroStat) {
  const token = (stat.kind ?? stat.label).trim().toLowerCase();
  return token.includes("watch") || token.includes("interest") || token.includes("bookmark");
}

function parseCountValue(value: string) {
  const parsed = Number(value.replace(/[^\d-]/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function DetailHeroStats({
  stats,
  className,
  badgeClassName,
  valueClassName,
  entityId,
  entityType,
}: DetailHeroStatsProps) {
  const locale = useLocaleOrDefault();
  const entityDetail = getEntityDetailMessages(locale);
  const [countOffsets, setCountOffsets] = React.useState({ watch: 0, like: 0 });

  React.useEffect(() => {
    if (!entityId || !entityType) {
      return;
    }

    const handleSocialCountChange = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          entityId?: string;
          entityType?: string;
          watchDelta?: number;
          likeDelta?: number;
        }>
      ).detail;

      if (!detail || detail.entityId !== entityId || detail.entityType !== entityType) {
        return;
      }

      setCountOffsets((current) => ({
        watch: current.watch + (detail.watchDelta ?? 0),
        like: current.like + (detail.likeDelta ?? 0),
      }));
    };

    window.addEventListener("entity-social-count-change", handleSocialCountChange);
    return () => window.removeEventListener("entity-social-count-change", handleSocialCountChange);
  }, [entityId, entityType]);

  const orderedStats = React.useMemo(
    () =>
      [...stats]
        .map((stat) => {
          if (isWatchingStat(stat)) {
            const baseValue = parseCountValue(stat.value);
            return baseValue === null
              ? stat
              : { ...stat, value: Math.max(0, baseValue + countOffsets.watch).toLocaleString() };
          }

          if (isLikeStat(stat)) {
            const baseValue = parseCountValue(stat.value);
            return baseValue === null
              ? stat
              : { ...stat, value: Math.max(0, baseValue + countOffsets.like).toLocaleString() };
          }

          return stat;
        })
        .sort((left, right) => {
        const leftToken = (left.kind ?? left.label).trim().toLowerCase();
        const rightToken = (right.kind ?? right.label).trim().toLowerCase();
        const leftRank = statDisplayOrder.get(leftToken) ?? Number.MAX_SAFE_INTEGER;
        const rightRank = statDisplayOrder.get(rightToken) ?? Number.MAX_SAFE_INTEGER;

        return leftRank - rightRank;
        }),
    [countOffsets.like, countOffsets.watch, stats],
  );

  if (!stats.length) {
    return null;
  }

  return (
    <div
      data-component="DetailHeroStats"
      className={joinClasses(
        "flex flex-wrap gap-2.5 text-sm leading-6 text-[#4a6d73]",
        className,
      )}
    >
      {orderedStats.map((stat) => {
        const displayValue =
          typeof stat.count === "number" && Number.isFinite(stat.count)
            ? `${stat.value} (${stat.count.toLocaleString()})`
            : stat.value;

        const badge = (
          <span
            className={joinClasses(
              "inline-flex cursor-default items-center gap-2 rounded-md border border-[#d2f0f0] bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(242,251,251,0.95))] px-3 py-1.5 shadow-[0_12px_24px_rgba(0,179,179,0.08)]",
              badgeClassName,
            )}
            aria-label={entityDetail.heroStats.tooltip(stat)}
          >
            {getStatImagePath(stat) ? (
              <Image
                src={getStatImagePath(stat) ?? ""}
                alt=""
                width={22}
                height={22}
                className="h-[22px] w-auto"
                aria-hidden="true"
              />
            ) : isLikeStat(stat) ? (
              <HeartIcon />
            ) : (
              <span aria-hidden="true" className="text-base leading-none">
                {getStatEmoji(stat)}
              </span>
            )}
            <span className={joinClasses("font-semibold text-[#0a3940]", valueClassName)}>
              {displayValue}
            </span>
          </span>
        );

        return (
          <Tooltip
            key={`${stat.kind ?? stat.label}-${stat.value}-${stat.count ?? "na"}`}
            title={entityDetail.heroStats.tooltip(stat)}
          >
            {badge}
          </Tooltip>
        );
      })}
    </div>
  );
}
