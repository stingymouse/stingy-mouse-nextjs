"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input } from "antd";
import Image from "next/image";
import Link from "next/link";

import { ModernChartSurface } from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
} from "@/components/page/shared/analytics-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  EntityRecord,
  StatsRecord,
  formatDateLabel,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import {
  buildCatalogReleaseYearOption,
  buildComparisonOption,
  buildExperienceOption,
  buildRatingDistributionOption,
  buildScoreRows,
  readAggregateCount,
  readAverageRating,
  readNestedName,
  readNumber,
  readScoreGroupAverage,
  readScoreGroupCount,
} from "./brand-analytics-section.helpers";

type BrandAnalyticsSectionProps = {
  title: string;
  stats: StatsRecord | null;
  countData: EntityRecord | null;
  latestRatedItems: EntityRecord[];
  scoreGroup?: StatsRecord | null;
};

function getScoreIcon(value: number) {
  if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
  if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
  if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
  if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
  return "/assets/theme-mouse/score/c5.svg";
}

export function BrandAnalyticsSection({
  title,
  stats,
  countData,
  latestRatedItems,
  scoreGroup = null,
}: BrandAnalyticsSectionProps) {
  const [tableFilter, setTableFilter] = useState("");
  const brandRating = readAverageRating(stats, "brand_avg_rating");
  const itemRating = readAverageRating(stats, "brand_item_aggr_avg_rating");
  const brandRatingCount = readAggregateCount(stats, "brand_avg_rating");
  const itemRatingCount = readAggregateCount(stats, "brand_item_aggr_avg_rating");
  const scoreGroupRating = readScoreGroupAverage(scoreGroup);
  const scoreGroupCount = readScoreGroupCount(scoreGroup);
  const scoreRows = buildScoreRows(scoreGroup);
  const totalScoreVotes = scoreRows.reduce((sum, row) => sum + row.count, 0);
  const positiveVotes = scoreRows
    .filter((row) => row.value >= 4)
    .reduce((sum, row) => sum + row.count, 0);
  const positiveShare =
    totalScoreVotes > 0 ? Math.round((positiveVotes / totalScoreVotes) * 100) : null;
  const ratingDelta =
    brandRating !== null && itemRating !== null ? itemRating - brandRating : null;
  const views = readNumber(countData?.count) ?? 0;

  const comparisonOption = buildComparisonOption(title, stats);
  const experienceOption = buildExperienceOption(stats);
  const distributionOption = buildRatingDistributionOption(scoreGroup, title);
  const releaseYearOption = buildCatalogReleaseYearOption(latestRatedItems);

  const filteredRatedItems = useMemo(() => {
    const term = tableFilter.trim().toLowerCase();
    if (!term) {
      return latestRatedItems;
    }

    return latestRatedItems.filter((entry) => {
      const itemNode =
        typeof entry.Entity === "object" && entry.Entity && "Item" in entry.Entity
          ? ((entry.Entity as { Item?: EntityRecord }).Item ?? null)
          : null;
      const itemName = itemNode ? (readNestedName(itemNode) ?? "").toLowerCase() : "";
      const familyName = itemNode
        ? (readNestedName(itemNode.Item_family) ?? "").toLowerCase()
        : "";
      const year =
        itemNode &&
        "year" in itemNode &&
        (typeof itemNode.year === "number" || typeof itemNode.year === "string")
          ? String(itemNode.year)
          : "";
      return itemName.includes(term) || familyName.includes(term) || year.includes(term);
    });
  }, [latestRatedItems, tableFilter]);

  return (
    <section className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow="Brand Insights"
        title={`${title} performance overview`}
        description="Ratings, score breakdown, community experience signals, and recent catalog feedback."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnalyticsKpiCard
          label="Brand Rating"
          value={brandRating !== null ? brandRating.toFixed(2) : "N/A"}
          detail={
            brandRatingCount !== null
              ? `${brandRatingCount.toLocaleString()} direct ratings`
              : "Direct brand average"
          }
          accent="brand"
        />
        <AnalyticsKpiCard
          label="Related Item Rating"
          value={itemRating !== null ? itemRating.toFixed(2) : "N/A"}
          detail={
            itemRatingCount !== null
              ? `${itemRatingCount.toLocaleString()} item ratings`
              : "Across catalog items"
          }
          accent="emerald"
        />
        <AnalyticsKpiCard
          label="Catalog vs. Brand Gap"
          value={
            ratingDelta !== null
              ? `${ratingDelta >= 0 ? "+" : ""}${ratingDelta.toFixed(2)}`
              : "N/A"
          }
          detail={
            ratingDelta === null
              ? "Needs brand & item scores"
              : ratingDelta >= 0
                ? "Items rate above brand avg"
                : "Brand rates above item avg"
          }
          accent={ratingDelta !== null && ratingDelta < 0 ? "amber" : "emerald"}
        />
        <AnalyticsKpiCard
          label="Positive Share"
          value={positiveShare !== null ? `${positiveShare}%` : "N/A"}
          detail={
            totalScoreVotes > 0
              ? `${positiveVotes.toLocaleString()} of ${totalScoreVotes.toLocaleString()} rated 4–5★`
              : "Awaiting scored reviews"
          }
          accent="brand"
        />
        <AnalyticsKpiCard
          label="Page Views"
          value={views.toLocaleString()}
          detail="Total brand traffic"
          accent="ocean"
        />
        <AnalyticsKpiCard
          label="Rated Items"
          value={latestRatedItems.length.toLocaleString()}
          detail="Recently reviewed"
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <AnalyticsChartCard
          eyebrow="Rating Comparison"
          title="Brand vs. related item rating"
          description="Compare the brand's rating with ratings across related items."
        >
          <ModernChartSurface
            option={comparisonOption}
            height={300}
            emptyMessage="Brand comparison data is not available yet for this record."
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="Experience Signals"
          title="Top experience themes"
          description="Comparing direct brand tags with experience tags from related items."
        >
          <ModernChartSurface
            option={experienceOption}
            height={300}
            emptyMessage="No experience trend data is available for this brand yet."
          />
        </AnalyticsChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow="Score Breakdown"
          title={`${title} Rating Detail`}
          className="h-full"
        >
          <div className="flex flex-1 flex-col justify-between gap-5">
            <div>
              <MouseRatingDisplay
                value={scoreGroupRating ?? brandRating}
                count={scoreGroupCount}
                simple
              />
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
              <span>Views: {views.toLocaleString()}</span>
              {totalScoreVotes > 0 ? (
                <span className="sm-numeral text-[var(--sm-text-muted)]">
                  {totalScoreVotes.toLocaleString()} scored
                </span>
              ) : null}
            </div>
          </div>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow="Distribution"
          title="Brand Rating Share"
          description="Breakdown of direct brand scores from 1 to 5."
          className="h-full"
        >
          <ModernChartSurface
            option={distributionOption}
            height={280}
            emptyMessage="Brand rating distribution is not available yet."
          />
        </AnalyticsChartCard>
      </div>

      {releaseYearOption ? (
        <AnalyticsChartCard
          eyebrow="Release Cadence"
          title="Rated Catalog Activity by Release Year"
          description="Shows which release years are generating the most recent community ratings."
        >
          <ModernChartSurface
            option={releaseYearOption}
            height={260}
            emptyMessage="Release year distribution is not available yet."
          />
        </AnalyticsChartCard>
      ) : null}

      <AnalyticsChartCard
        eyebrow="Catalog Activity"
        title="Recently rated items"
        description="See which items under this brand were rated most recently."
        controls={
          latestRatedItems.length > 3 ? (
            <Input
              aria-label="Filter recently rated items"
              placeholder="Filter items or families..."
              prefix={<SearchOutlined aria-hidden="true" />}
              allowClear
              value={tableFilter}
              onChange={(event) => setTableFilter(event.target.value)}
              className="w-52"
            />
          ) : null
        }
      >
        {latestRatedItems.length > 0 ? (
          filteredRatedItems.length > 0 ? (
            <div
              role="region"
              aria-label="Recently rated brand items"
              tabIndex={0}
              className="overflow-x-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]"
            >
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    <th scope="col" className="px-4 py-3">
                      Item
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Family
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Year
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Score
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Rated At
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sm-border-subtle)] bg-[var(--sm-surface)]">
                  {filteredRatedItems.map((entry, index) => {
                    const itemNode =
                      typeof entry.Entity === "object" &&
                      entry.Entity &&
                      "Item" in entry.Entity
                        ? ((entry.Entity as { Item?: EntityRecord }).Item ?? null)
                        : null;
                    const itemId = itemNode
                      ? resolveEntityId(itemNode, `item-${index + 1}`)
                      : null;
                    const itemName = itemNode ? readNestedName(itemNode) : null;
                    const familyName = itemNode
                      ? readNestedName(itemNode.Item_family)
                      : null;
                    const year =
                      itemNode &&
                      "year" in itemNode &&
                      (typeof itemNode.year === "number" ||
                        typeof itemNode.year === "string")
                        ? String(itemNode.year)
                        : null;
                    const rawScore = readNumber(entry.rating);
                    const score = rawScore !== null ? rawScore / 2 : null;
                    const ratedAt = formatDateLabel(
                      typeof entry.updated_at === "string" ? entry.updated_at : null,
                    );

                    return (
                      <tr
                        key={typeof entry.pkey === "string" ? entry.pkey : `rated-${index}`}
                        className="transition hover:bg-[var(--sm-surface-subtle)]"
                      >
                        <td className="px-4 py-3 font-medium text-[var(--sm-text)]">
                          {itemId && itemName ? (
                            <Link
                              href={`/item-detail/${encodeURIComponent(itemId)}`}
                              className="font-semibold text-[var(--sm-link)] transition hover:underline"
                            >
                              {itemName}
                            </Link>
                          ) : (
                            itemName ?? "Unknown"
                          )}
                        </td>
                        <td className="px-4 py-3 text-[var(--sm-text-secondary)]">
                          {familyName ?? "N/A"}
                        </td>
                        <td className="sm-numeral px-4 py-3 text-[var(--sm-text-secondary)]">
                          {year ?? "N/A"}
                        </td>
                        <td className="sm-numeral px-4 py-3 font-semibold text-[var(--sm-link)]">
                          {score !== null ? `${score.toFixed(1)} / 5` : "—"}
                        </td>
                        <td className="sm-numeral px-4 py-3 text-[var(--sm-text-muted)]">
                          {ratedAt ?? "Unknown"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyStateCard>
              No recently rated items match &ldquo;{tableFilter.trim()}&rdquo;.
            </EmptyStateCard>
          )
        ) : (
          <EmptyStateCard>
            No recently rated items are available for this brand yet.
          </EmptyStateCard>
        )}
      </AnalyticsChartCard>
    </section>
  );
}
