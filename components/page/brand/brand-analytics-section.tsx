"use client";

import Link from "next/link";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { LegacyEntity, LegacyStats, formatDateLabel, resolveEntityId } from "@/lib/stingy-mouse-api";

type BrandAnalyticsSectionProps = {
  title: string;
  stats: LegacyStats | null;
  countData: LegacyEntity | null;
  latestRatedItems: LegacyEntity[];
};

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readObject(source: Record<string, unknown> | null, key: string) {
  if (!source) {
    return null;
  }

  const value = source[key];
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readAverageRating(source: Record<string, unknown> | null, key: string) {
  const root = readObject(source, key);
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readExperienceCount(entry: LegacyEntity) {
  const countValue = entry._count;
  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
  }

  return 0;
}

function buildComparisonOption(title: string, stats: LegacyStats | null) {
  const brandRating = readAverageRating(stats, "brand_avg_rating");
  const itemRating = readAverageRating(stats, "brand_item_aggr_avg_rating");

  if (brandRating === null && itemRating === null) {
    return null;
  }

  const values = [
    { name: title, value: brandRating ?? 0 },
    { name: "Related Items", value: itemRating ?? 0 },
  ];

  return {
    grid: { top: 18, right: 18, bottom: 18, left: 110 },
    xAxis: {
      type: "value",
      min: 0,
      max: 5,
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: values.map((entry) => entry.name),
      axisLabel: { color: "#0f172a" },
      axisTick: { show: false },
    },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    series: [
      {
        type: "bar",
        data: values.map((entry) => entry.value),
        barWidth: 28,
        itemStyle: {
          color: (params: { dataIndex: number }) =>
            params.dataIndex === 0 ? "#00989b" : "#7bc6c5",
        },
        label: {
          show: true,
          position: "right",
          color: "#0f172a",
          formatter: (params: { value: number }) => params.value.toFixed(2),
        },
      },
    ],
  };
}

function buildExperienceOption(stats: LegacyStats | null) {
  const brandExperiences = Array.isArray(stats?.brand_top_exps) ? stats.brand_top_exps : [];
  const itemExperiences = Array.isArray(stats?.brand_item_top_exps)
    ? stats.brand_item_top_exps
    : [];
  const labels = Array.from(
    new Set(
      [...brandExperiences, ...itemExperiences]
        .map((entry) => (typeof entry.name === "string" ? entry.name : null))
        .filter((value): value is string => Boolean(value)),
    ),
  );

  if (!labels.length) {
    return null;
  }

  return {
    grid: { top: 18, right: 18, bottom: 40, left: 88 },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: {
      bottom: 0,
      textStyle: { color: "#64748b" },
    },
    xAxis: {
      type: "value",
      axisLabel: { color: "#64748b" },
      splitLine: { lineStyle: { color: "#e5f2f1" } },
    },
    yAxis: {
      type: "category",
      data: labels,
      axisLabel: { color: "#0f172a" },
      axisTick: { show: false },
    },
    series: [
      {
        name: "Brand",
        type: "bar",
        data: labels.map((label) => {
          const target = brandExperiences.find((entry) => entry.name === label);
          return target ? readExperienceCount(target) : 0;
        }),
        itemStyle: { color: "#00989b" },
      },
      {
        name: "Items",
        type: "bar",
        data: labels.map((label) => {
          const target = itemExperiences.find((entry) => entry.name === label);
          return target ? readExperienceCount(target) : 0;
        }),
        itemStyle: { color: "#94a3b8" },
      },
    ],
  };
}

function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}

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
          <h3 className="text-lg font-semibold text-slate-900">
            Brand vs. related item rating
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Pulled from the Nest `brand/compare` endpoint when available.
          </p>
          <div className="mt-5">
            <EChartsSurface
              option={comparisonOption}
              height={300}
              emptyMessage="Brand comparison data is not available yet for this record."
            />
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">
            Top experience themes
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Comparing direct brand tags with experience tags from related items.
          </p>
          <div className="mt-5">
            <EChartsSurface
              option={experienceOption}
              height={300}
              emptyMessage="No experience trend data is available for this brand yet."
            />
          </div>
        </div>
      </div>

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <h3 className="text-lg font-semibold text-slate-900">Recently rated items</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The old brand analytics page highlighted recently rated items under the brand.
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
                      ? (entry.Entity as { Item?: LegacyEntity }).Item ?? null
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
