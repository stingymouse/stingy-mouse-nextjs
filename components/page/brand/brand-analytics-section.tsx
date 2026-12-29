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
import { RatingSignalChart } from "@/components/page/shared/rating-signal-chart";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  EntityRecord,
  StatsRecord,
  formatDateLabel,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import {
  buildCatalogReleaseYearOption,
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
  const locale = useLocaleOrDefault();
  const copy = getEntityDetailMessages(locale).brandAnalytics;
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

  const hasComparisonRating = brandRating !== null || itemRating !== null;
  const comparisonRows = [
    {
      label: copy.kpiBrandRating,
      name: title,
      value: brandRating,
      includeInChart: hasComparisonRating,
      color: "var(--sm-accent-ocean)",
    },
    {
      label: copy.kpiRelatedItemRating,
      name: copy.relatedItemsLabel,
      value: itemRating,
      includeInChart: hasComparisonRating,
      color: "var(--sm-accent-amber)",
    },
  ];
  const experienceOption = buildExperienceOption(stats, {
    brandKey: copy.experienceBrandKey,
    itemsKey: copy.experienceItemsKey,
  });
  const distributionOption = buildRatingDistributionOption(
    scoreGroup,
    title,
    formatMessage(copy.distributionChartTitle, { title }),
  );
  const releaseYearOption = buildCatalogReleaseYearOption(
    latestRatedItems,
    copy.releaseCadenceAxis,
  );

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
        eyebrow={copy.eyebrow}
        title={formatMessage(copy.title, { title })}
        description={copy.description}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnalyticsKpiCard
          label={copy.kpiBrandRating}
          value={brandRating !== null ? brandRating.toFixed(2) : copy.notAvailable}
          detail={
            brandRatingCount !== null
              ? formatMessage(copy.kpiDirectRatings, {
                  count: brandRatingCount.toLocaleString(),
                })
              : copy.kpiDirectAverage
          }
          accent="brand"
        />
        <AnalyticsKpiCard
          label={copy.kpiRelatedItemRating}
          value={itemRating !== null ? itemRating.toFixed(2) : copy.notAvailable}
          detail={
            itemRatingCount !== null
              ? formatMessage(copy.kpiItemRatings, {
                  count: itemRatingCount.toLocaleString(),
                })
              : copy.kpiAcrossCatalog
          }
          accent="emerald"
        />
        <AnalyticsKpiCard
          label={copy.kpiGap}
          value={
            ratingDelta !== null
              ? `${ratingDelta >= 0 ? "+" : ""}${ratingDelta.toFixed(2)}`
              : copy.notAvailable
          }
          detail={
            ratingDelta === null
              ? copy.kpiGapNeedsScores
              : ratingDelta >= 0
                ? copy.kpiGapItemsAbove
                : copy.kpiGapBrandAbove
          }
          accent={ratingDelta !== null && ratingDelta < 0 ? "amber" : "emerald"}
        />
        <AnalyticsKpiCard
          label={copy.kpiPositiveShare}
          value={positiveShare !== null ? `${positiveShare}%` : copy.notAvailable}
          detail={
            totalScoreVotes > 0
              ? formatMessage(copy.kpiPositiveDetail, {
                  positive: positiveVotes.toLocaleString(),
                  total: totalScoreVotes.toLocaleString(),
                })
              : copy.kpiAwaitingReviews
          }
          accent="brand"
        />
        <AnalyticsKpiCard
          label={copy.kpiPageViews}
          value={views.toLocaleString()}
          detail={copy.kpiTotalTraffic}
          accent="ocean"
        />
        <AnalyticsKpiCard
          label={copy.kpiRatedItems}
          value={latestRatedItems.length.toLocaleString()}
          detail={copy.kpiRecentlyReviewed}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <AnalyticsChartCard
          eyebrow={copy.ratingComparisonEyebrow}
          title={copy.ratingComparisonTitle}
          description={copy.ratingComparisonDescription}
        >
          <RatingSignalChart
            rows={comparisonRows}
            emptyMessage={copy.ratingComparisonEmpty}
            noValueLabel={copy.notAvailable}
            showRowsWhenEmpty={false}
          />
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.experienceEyebrow}
          title={copy.experienceTitle}
          description={copy.experienceDescription}
        >
          <ModernChartSurface
            option={experienceOption}
            height={300}
            emptyMessage={copy.experienceEmpty}
          />
        </AnalyticsChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={copy.scoreBreakdownEyebrow}
          title={formatMessage(copy.scoreBreakdownTitle, { title })}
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
              <span>{formatMessage(copy.viewsLabel, { views: views.toLocaleString() })}</span>
              {totalScoreVotes > 0 ? (
                <span className="sm-numeral text-[var(--sm-text-muted)]">
                  {formatMessage(copy.scoredCount, { count: totalScoreVotes.toLocaleString() })}
                </span>
              ) : null}
            </div>
          </div>
        </AnalyticsChartCard>

        <AnalyticsChartCard
          eyebrow={copy.distributionEyebrow}
          title={copy.distributionTitle}
          description={copy.distributionDescription}
          className="h-full"
        >
          <ModernChartSurface
            option={distributionOption}
            height={280}
            emptyMessage={copy.distributionEmpty}
          />
        </AnalyticsChartCard>
      </div>

      {releaseYearOption ? (
        <AnalyticsChartCard
          eyebrow={copy.releaseCadenceEyebrow}
          title={copy.releaseCadenceTitle}
          description={copy.releaseCadenceDescription}
        >
          <ModernChartSurface
            option={releaseYearOption}
            height={260}
            emptyMessage={copy.releaseCadenceEmpty}
          />
        </AnalyticsChartCard>
      ) : null}

      <AnalyticsChartCard
        eyebrow={copy.catalogActivityEyebrow}
        title={copy.catalogActivityTitle}
        description={copy.catalogActivityDescription}
        controls={
          latestRatedItems.length > 3 ? (
            <Input
              aria-label={copy.filterAria}
              placeholder={copy.filterPlaceholder}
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
              aria-label={copy.tableRegionAria}
              className="overflow-x-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]"
            >
              <table className="min-w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    <th scope="col" className="px-4 py-3">
                      {copy.colItem}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {copy.colFamily}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {copy.colYear}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {copy.colScore}
                    </th>
                    <th scope="col" className="px-4 py-3">
                      {copy.colRatedAt}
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
                            itemName ?? copy.unknown
                          )}
                        </td>
                        <td className="px-4 py-3 text-[var(--sm-text-secondary)]">
                          {familyName ?? copy.notAvailable}
                        </td>
                        <td className="sm-numeral px-4 py-3 text-[var(--sm-text-secondary)]">
                          {year ?? copy.notAvailable}
                        </td>
                        <td className="sm-numeral px-4 py-3 font-semibold text-[var(--sm-link)]">
                          {score !== null ? `${score.toFixed(1)} / 5` : "—"}
                        </td>
                        <td className="sm-numeral px-4 py-3 text-[var(--sm-text-muted)]">
                          {ratedAt ?? copy.unknown}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyStateCard>
              {formatMessage(copy.noFilterMatch, { query: tableFilter.trim() })}
            </EmptyStateCard>
          )
        ) : (
          <EmptyStateCard>
            {copy.noRatedItems}
          </EmptyStateCard>
        )}
      </AnalyticsChartCard>
    </section>
  );
}
