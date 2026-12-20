"use client";

import Link from "next/link";

import { ModernChartSurface } from "@/components/charts/modern-chart-surface";
import { EntityRecord, StatsRecord, formatDateLabel, resolveEntityId } from "@/lib/stingy-mouse-api";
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
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Brand Rating
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {brandRating !== null ? brandRating.toFixed(2) : "N/A"}
          </p>
        </div>
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Related Item Rating
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {itemRating !== null ? itemRating.toFixed(2) : "N/A"}
          </p>
        </div>
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Page Views
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {views.toLocaleString()}
          </p>
        </div>
        <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Rated Items
          </p>
          <p className="mt-3 text-3xl font-semibold text-slate-900">
            {latestRatedItems.length.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h2 className="text-lg font-semibold text-slate-900">
            Brand vs. related item rating
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Compare the brand&apos;s rating with ratings across related items.
          </p>
          <div className="mt-5">
            <ModernChartSurface
              option={comparisonOption}
              height={300}
              emptyMessage="Brand comparison data is not available yet for this record."
            />
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h2 className="text-lg font-semibold text-slate-900">
            Top experience themes
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Comparing direct brand tags with experience tags from related items.
          </p>
          <div className="mt-5">
            <ModernChartSurface
              option={experienceOption}
              height={300}
              emptyMessage="No experience trend data is available for this brand yet."
            />
          </div>
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <h2 className="text-lg font-semibold text-slate-900">Recently rated items</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          See which items under this brand were rated most recently.
        </p>

        {latestRatedItems.length > 0 ? (
          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr className="text-slate-400">
                  <th className="border-b border-slate-100 px-3 py-3 font-medium">Item</th>
                  <th className="border-b border-slate-100 px-3 py-3 font-medium">Family</th>
                  <th className="border-b border-slate-100 px-3 py-3 font-medium">Year</th>
                  <th className="border-b border-slate-100 px-3 py-3 font-medium">Rated At</th>
                </tr>
              </thead>
              <tbody>
                {latestRatedItems.map((entry, index) => {
                  const itemNode =
                    typeof entry.Entity === "object" && entry.Entity && "Item" in entry.Entity
                      ? (entry.Entity as { Item?: EntityRecord }).Item ?? null
                      : null;
                  const itemId = itemNode ? resolveEntityId(itemNode, `item-${index + 1}`) : null;
                  const itemName = itemNode ? readNestedName(itemNode) : null;
                  const familyName = itemNode ? readNestedName(itemNode.Item_family) : null;
                  const year =
                    itemNode &&
                    "year" in itemNode &&
                    (typeof itemNode.year === "number" || typeof itemNode.year === "string")
                      ? String(itemNode.year)
                      : null;
                  const ratedAt = formatDateLabel(
                    typeof entry.updated_at === "string" ? entry.updated_at : null,
                  );

                  return (
                    <tr key={typeof entry.pkey === "string" ? entry.pkey : `rated-${index}`}>
                      <td className="border-b border-slate-100 px-3 py-3 text-slate-700">
                        {itemId && itemName ? (
                          <Link
                            href={`/item-detail/${encodeURIComponent(itemId)}`}
                            className="transition hover:text-[#007c83]"
                          >
                            {itemName}
                          </Link>
                        ) : (
                          itemName ?? "Unknown"
                        )}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 text-slate-600">
                        {familyName ?? "N/A"}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 text-slate-600">
                        {year ?? "N/A"}
                      </td>
                      <td className="border-b border-slate-100 px-3 py-3 text-slate-600">
                        {ratedAt ?? "Unknown"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
            No recently rated items are available for this brand yet.
          </div>
        )}
      </div>
    </div>
  );
}
