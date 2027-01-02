"use client";

import Link from "next/link";
import { ArrowRightOutlined, StarFilled } from "@ant-design/icons";

import {
  ModernChartSurface,
  type ModernChartRadialBarOption,
} from "@/components/charts/modern-chart-surface";

export const RATING_SIGNAL_COLORS = [
  "var(--sm-accent-ocean)",
  "#6366f1",
  "#38bdf8",
] as const;

export type RatingSignalRow = {
  label: string;
  name?: string | null;
  value: number | null;
  includeInChart?: boolean;
  color?: string;
  href?: string | null;
};

type RatingSignalChartProps = {
  rows: RatingSignalRow[];
  emptyMessage: string;
  listAriaLabel?: string;
  noValueLabel?: string;
  maxRating?: number;
  height?: number;
  emptyHeight?: number;
  showRowsWhenEmpty?: boolean;
};

export function RatingSignalChart({
  rows,
  emptyMessage,
  listAriaLabel,
  noValueLabel = "—",
  maxRating = 5,
  height = 232,
  emptyHeight = 180,
  showRowsWhenEmpty = true,
}: RatingSignalChartProps) {
  const resolvedRows = rows.map((row, index) => ({
    ...row,
    color: row.color ?? RATING_SIGNAL_COLORS[index % RATING_SIGNAL_COLORS.length],
  }));

  const chartRatings = resolvedRows.flatMap(({ label, value, includeInChart, color }) =>
    value === null && !includeInChart
      ? []
      : [
          {
            id: label,
            data: [{ x: label, y: Number((value ?? 0).toFixed(2)), color }],
          },
        ],
  );

  const option: ModernChartRadialBarOption | null =
    chartRatings.length > 0
      ? {
          chart: "radial-bar",
          data: chartRatings,
          minValue: 0,
          maxValue: maxRating,
          startAngle: 0,
          endAngle: 270,
        }
      : null;

  return (
    <div className="flex flex-1 flex-col justify-center gap-3">
      {option ? (
        <div aria-hidden="true">
          <ModernChartSurface
            option={option}
            height={height}
            emptyMessage={emptyMessage}
          />
        </div>
      ) : (
        <ModernChartSurface
          option={null}
          height={emptyHeight}
          emptyMessage={emptyMessage}
        />
      )}

      {option || showRowsWhenEmpty ? (
        <ul className="space-y-2" aria-label={listAriaLabel}>
          {resolvedRows.map(({ label, name, value, color, href }) => {
            const rowClassName =
              "flex min-w-0 items-center gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5";
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-[var(--sm-text-muted)]">
                    {label}
                  </span>
                  {name ? (
                    <span className="block text-sm font-semibold wrap-anywhere text-[var(--sm-text)]">
                      {name}
                    </span>
                  ) : null}
                </span>
                <span className="sm-numeral shrink-0 text-sm font-semibold text-[var(--sm-text)]">
                  {value === null
                    ? noValueLabel
                    : `${value === 0 ? "0" : value.toFixed(2)} / ${maxRating}`}
                </span>
                {value !== null ? (
                  <StarFilled
                    aria-hidden="true"
                    className="text-xs text-[var(--sm-accent-amber)]"
                  />
                ) : null}
                {href ? (
                  <ArrowRightOutlined
                    aria-hidden="true"
                    className="shrink-0 text-xs text-[var(--sm-link)]"
                  />
                ) : null}
              </>
            );

            return (
              <li key={label}>
                {href ? (
                  <Link
                    href={href}
                    className={`${rowClassName} transition-colors hover:border-[var(--sm-brand-500)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-link)]`}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className={rowClassName}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
