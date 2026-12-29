"use client";

import Image from "next/image";

import { AnalyticsChartCard } from "@/components/page/shared/analytics-primitives";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";

export type ScoreBreakdownRow = {
  value: number;
  count: number;
};

type ScoreBreakdownCardProps = {
  eyebrow: string;
  title: string;
  rating: number | null;
  ratingCount: number;
  scoreRows: ScoreBreakdownRow[];
  viewsLabel: string;
  scoredCountLabel?: string | null;
  className?: string;
};

function getScoreIcon(value: number) {
  if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
  if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
  if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
  if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
  return "/assets/theme-mouse/score/c5.svg";
}

export function ScoreBreakdownCard({
  eyebrow,
  title,
  rating,
  ratingCount,
  scoreRows,
  viewsLabel,
  scoredCountLabel,
  className,
}: ScoreBreakdownCardProps) {
  const totalScoreVotes = scoreRows.reduce((sum, row) => sum + row.count, 0);

  return (
    <AnalyticsChartCard
      eyebrow={eyebrow}
      title={title}
      className={className}
    >
      <div className="flex flex-1 flex-col justify-between gap-5">
        <div>
          <MouseRatingDisplay value={rating} count={ratingCount} simple />
          <div className="mt-5 space-y-3">
            {scoreRows.map((row) => {
              const share =
                totalScoreVotes > 0
                  ? Math.round((row.count / totalScoreVotes) * 100)
                  : 0;

              return (
                <div
                  key={row.value}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-sm"
                >
                  <div className="flex items-center gap-2 text-[var(--sm-text)]">
                    <Image
                      src={getScoreIcon(row.value)}
                      alt=""
                      width={24}
                      height={24}
                      unoptimized
                      className="h-6 w-auto"
                    />
                    <span className="sm-numeral font-semibold">{row.value}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--sm-surface-subtle)] ring-1 ring-inset ring-[var(--sm-border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--sm-primary)] transition-all"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <span className="sm-numeral min-w-[3.5rem] text-right text-xs font-semibold text-[var(--sm-text-secondary)]">
                    {row.count}
                    {totalScoreVotes > 0 ? (
                      <span className="ml-1 text-[var(--sm-text-muted)]">
                        ({share}%)
                      </span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--sm-border-subtle)] pt-3.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
          <span>{viewsLabel}</span>
          {totalScoreVotes > 0 && scoredCountLabel ? (
            <span className="sm-numeral text-[var(--sm-text-muted)]">
              {scoredCountLabel}
            </span>
          ) : null}
        </div>
      </div>
    </AnalyticsChartCard>
  );
}
