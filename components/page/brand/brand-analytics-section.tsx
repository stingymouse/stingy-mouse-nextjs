"use client";

import Link from "next/link";

import { ModernChartSurface } from "@/components/charts/modern-chart-surface";
import {
  AnalyticsChartCard,
  AnalyticsKpiCard,
  AnalyticsSectionHeader,
} from "@/components/page/shared/analytics-primitives";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  EntityRecord,
  StatsRecord,
  formatDateLabel,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";
import {
  buildComparisonOption,
  buildExperienceOption,
  readAverageRating,
  readNestedName,
  readNumber,
} from "./brand-analytics-section.helpers";

type BrandAnalyticsSectionProps = {
  title: string;
  stats: StatsRecord | null;
  countData: EntityRecord | null;
  latestRatedItems: EntityRecord[];
};

export function BrandAnalyticsSection({
  title,
  stats,
  countData,
  latestRatedItems,
}: BrandAnalyticsSectionProps) {
  const brandRating = readAverageRating(stats, "brand_avg_rating");
  const itemRating = readAverageRating(stats, "brand_item_aggr_avg_rating");
  const views = readNumber(countData?.count) ?? 0;
  const comparisonOption = buildComparisonOption(title, stats);
  const experienceOption = buildExperienceOption(stats);

  return (
    <section className="space-y-6">
      <AnalyticsSectionHeader
        eyebrow="Brand Insights"
        title={`${title} performance overview`}
        description="Ratings, community experience signals, and recent item feedback."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AnalyticsKpiCard
          label="Brand Rating"
          value={brandRating !== null ? brandRating.toFixed(2) : "N/A"}
          detail="Direct brand average"
          accent="brand"
        />
        <AnalyticsKpiCard
          label="Related Item Rating"
          value={itemRating !== null ? itemRating.toFixed(2) : "N/A"}
          detail="Across catalog items"
          accent="emerald"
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

      <AnalyticsChartCard
        eyebrow="Catalog Activity"
        title="Recently rated items"
        description="See which items under this brand were rated most recently."
      >
        {latestRatedItems.length > 0 ? (
          <div className="overflow-x-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]">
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
                    Rated At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sm-border-subtle)] bg-[var(--sm-surface)]">
                {latestRatedItems.map((entry, index) => {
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
            No recently rated items are available for this brand yet.
          </EmptyStateCard>
        )}
      </AnalyticsChartCard>
    </section>
  );
}
