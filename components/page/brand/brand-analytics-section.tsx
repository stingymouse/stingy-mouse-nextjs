"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input } from "antd";
import Link from "next/link";

import { ModernChartSurface } from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
} from "@/components/page/shared/analytics-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  ExperienceThemesCard,
  readExperienceKeywordCount,
} from "@/components/page/shared/experience-themes-card";
import { RatingSignalChart } from "@/components/page/shared/rating-signal-chart";
import { ScoreBreakdownCard } from "@/components/page/shared/score-breakdown-card";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  formatDateLabel,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import {
  buildCatalogReleaseYearOption,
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
  analyticsExperiences?: EntityExperienceBundle | null;
};

function mergeBrandStatsExperiences(stats: StatsRecord | null): EntityRecord[] {
  const brandExps = Array.isArray(stats?.brand_top_exps) ? stats.brand_top_exps : [];
  const itemExps = Array.isArray(stats?.brand_item_top_exps)
    ? stats.brand_item_top_exps
    : [];
  const totals = new Map<string, number>();

  for (const entry of [...brandExps, ...itemExps]) {
    if (typeof entry.name !== "string" || !entry.name.trim()) {
      continue;
    }
    totals.set(
      entry.name,
      (totals.get(entry.name) ?? 0) + readExperienceKeywordCount(entry),
    );
  }

  return Array.from(totals.entries())
    .sort((left, right) => right[1] - left[1])
    .map(([name, count]) => ({ name, _count: count }));
}

export function BrandAnalyticsSection({
  title,
  stats,
  countData,
  latestRatedItems,
  scoreGroup = null,
  analyticsExperiences = null,
}: BrandAnalyticsSectionProps) {
  const locale = useLocaleOrDefault();
  const detailMessages = getEntityDetailMessages(locale);
  const copy = detailMessages.brandAnalytics;
  const siteCopy = detailMessages.siteAnalytics;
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
    },
    {
      label: copy.kpiRelatedItemRating,
      name: copy.relatedItemsLabel,
      value: itemRating,
      includeInChart: hasComparisonRating,
    },
  ];
  const fallbackExperienceKeywords = useMemo(
    () => mergeBrandStatsExperiences(stats),
    [stats],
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

      <div className="grid gap-4 sm:grid-cols-3">
        <AnalyticsKpiCard
          label={copy.kpiBrandRating}
          value={
            (scoreGroupRating ?? brandRating) !== null
              ? `${(scoreGroupRating ?? brandRating ?? 0).toFixed(2)} / 5`
              : "—"
          }
          detail={[
            brandRatingCount !== null
              ? formatMessage(copy.kpiDirectRatings, {
                  count: brandRatingCount.toLocaleString(),
                })
              : copy.kpiDirectAverage,
            positiveShare !== null && totalScoreVotes > 0
              ? `${positiveShare}% (${formatMessage(copy.kpiPositiveDetail, {
                  positive: positiveVotes.toLocaleString(),
                  total: totalScoreVotes.toLocaleString(),
                })})`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
          accent="brand"
        />
        <AnalyticsKpiCard
          label={copy.kpiRelatedItemRating}
          value={itemRating !== null ? `${itemRating.toFixed(2)} / 5` : "—"}
          detail={[
            itemRatingCount !== null
              ? formatMessage(copy.kpiItemRatings, {
                  count: itemRatingCount.toLocaleString(),
                })
              : copy.kpiAcrossCatalog,
            formatMessage(copy.viewsLabel, { views: views.toLocaleString() }),
          ].join(" · ")}
          accent="ocean"
        />
        <AnalyticsKpiCard
          label={copy.kpiGap}
          value={
            ratingDelta !== null
              ? `${ratingDelta >= 0 ? "+" : ""}${ratingDelta.toFixed(2)}`
              : "—"
          }
          detail={[
            ratingDelta === null
              ? copy.kpiGapNeedsScores
              : ratingDelta >= 0
                ? copy.kpiGapItemsAbove
                : copy.kpiGapBrandAbove,
            `${latestRatedItems.length.toLocaleString()} ${copy.kpiRatedItems}`,
          ].join(" · ")}
          accent={ratingDelta !== null && ratingDelta < 0 ? "amber" : "emerald"}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)] xl:items-stretch">
        <AnalyticsChartCard
          eyebrow={copy.ratingComparisonEyebrow}
          title={copy.ratingComparisonTitle}
          description={copy.ratingComparisonDescription}
          className="h-full"
        >
          <RatingSignalChart
            rows={comparisonRows}
            emptyMessage={copy.ratingComparisonEmpty}
            noValueLabel={copy.notAvailable}
            showRowsWhenEmpty={false}
          />
        </AnalyticsChartCard>

        <ScoreBreakdownCard
          eyebrow={copy.scoreBreakdownEyebrow}
          title={formatMessage(copy.scoreBreakdownTitle, { title })}
          rating={scoreGroupRating ?? brandRating}
          ratingCount={scoreGroupCount}
          scoreRows={scoreRows}
          viewsLabel={formatMessage(copy.viewsLabel, { views: views.toLocaleString() })}
          scoredCountLabel={formatMessage(copy.scoredCount, {
            count: totalScoreVotes.toLocaleString(),
          })}
          className="h-full"
        />

        <ExperienceThemesCard
          eyebrow={copy.experienceEyebrow}
          title={copy.experienceTitle}
          description={copy.experienceDescription}
          chartTitle={siteCopy.communityTagsChartTitle}
          fallbackLabel={siteCopy.experienceFallback}
          emptyMessage={copy.experienceEmpty}
          experiences={analyticsExperiences}
          fallbackKeywords={fallbackExperienceKeywords}
          className="h-full"
        />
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
