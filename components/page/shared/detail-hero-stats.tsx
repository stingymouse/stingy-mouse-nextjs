"use client";

import React from "react";
import Image from "next/image";
import { Tooltip } from "antd";
import { entityDetailEn } from "@/i18n/en/entity-detail";

type DetailHeroStat = {
  label: string;
  value: string;
  kind?: string;
};

type DetailHeroStatsProps = {
  stats: DetailHeroStat[];
};

const statDisplayOrder = new Map<string, number>([
  ["views", 0],
  ["view", 0],
  ["rating", 1],
  ["likes", 2],
  ["like", 2],
  ["watching", 3],
  ["watch", 3],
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

  if (token.includes("watch")) {
    return "👀";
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

export function DetailHeroStats({ stats }: DetailHeroStatsProps) {
  const [mounted, setMounted] = React.useState(false);
  const orderedStats = React.useMemo(
    () =>
      [...stats].sort((left, right) => {
        const leftToken = (left.kind ?? left.label).trim().toLowerCase();
        const rightToken = (right.kind ?? right.label).trim().toLowerCase();
        const leftRank = statDisplayOrder.get(leftToken) ?? Number.MAX_SAFE_INTEGER;
        const rightRank = statDisplayOrder.get(rightToken) ?? Number.MAX_SAFE_INTEGER;

        return leftRank - rightRank;
      }),
    [stats],
  );

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!stats.length) {
    return null;
  }

  return (
    <div
      data-component="DetailHeroStats"
      className="flex flex-wrap gap-2.5 text-sm leading-6 text-[#4a6d73]"
    >
      {orderedStats.map((stat) => {
        const badge = (
          <span
            className="inline-flex cursor-default items-center gap-2 rounded-full border border-[#d2f0f0] bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(242,251,251,0.95))] px-3 py-1.5 shadow-[0_12px_24px_rgba(0,179,179,0.08)]"
            aria-label={entityDetailEn.heroStats.tooltip(stat)}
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
            <span className="font-semibold text-[#0a3940]">{stat.value}</span>
          </span>
        );

        return mounted ? (
          <Tooltip
            key={`${stat.kind ?? stat.label}-${stat.value}`}
            title={entityDetailEn.heroStats.tooltip(stat)}
          >
            {badge}
          </Tooltip>
        ) : (
          <React.Fragment key={`${stat.kind ?? stat.label}-${stat.value}`}>
            {badge}
          </React.Fragment>
        );
      })}
    </div>
  );
}
