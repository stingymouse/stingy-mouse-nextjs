"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input, Select } from "antd";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { formatPrice } from "@/components/page/shared/entity-detail-format";
import {
  EntityNewsTable,
  MetricSummaryStrip,
  readEntityNumericField,
} from "@/components/page/shared/entity-news-table";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  resolveEntityTitle,
  resolveNestedEntity,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

type BrandNewsSort = "recent" | "price_asc" | "price_desc";

function readSellerName(news: EntityRecord) {
  const seller = resolveNestedEntity(news, "Site");
  return seller ? resolveEntityTitle(seller, "") : "";
}

export function BrandNewsPanel({ items }: { items: EntityRecord[] }) {
  const locale = useLocaleOrDefault();
  const newsCopy = getEntityDetailMessages(locale).brandDetail.news;
  const [selectedSeller, setSelectedSeller] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<BrandNewsSort>("recent");

  const sellers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const news of items) {
      const name = readSellerName(news);
      if (name) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .map(([name, count]) => ({ name, count }));
  }, [items]);

  const summary = useMemo(() => {
    const prices = items
      .map((news) => readEntityNumericField(news, "price"))
      .filter((value): value is number => value !== null && Number.isFinite(value));
    if (!prices.length) {
      return null;
    }
    return {
      lowest: Math.min(...prices),
      average: prices.reduce((sum, value) => sum + value, 0) / prices.length,
      sellerCount: sellers.length,
    };
  }, [items, sellers.length]);

  const visibleItems = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const filtered = items.filter((news) => {
      if (selectedSeller !== "all" && readSellerName(news) !== selectedSeller) {
        return false;
      }
      if (!term) {
        return true;
      }
      const title = resolveEntityTitle(news, "").toLowerCase();
      const item = resolveNestedEntity(news, "Item");
      const itemName = item ? resolveEntityTitle(item, "").toLowerCase() : "";
      const sellerName = readSellerName(news).toLowerCase();
      return (
        title.includes(term) ||
        itemName.includes(term) ||
        sellerName.includes(term)
      );
    });

    if (sortBy === "recent") {
      return filtered;
    }

    return [...filtered].sort((left, right) => {
      const leftPrice = readEntityNumericField(left, "price");
      const rightPrice = readEntityNumericField(right, "price");
      if (leftPrice === null && rightPrice === null) return 0;
      if (leftPrice === null) return 1;
      if (rightPrice === null) return -1;
      return sortBy === "price_asc"
        ? leftPrice - rightPrice
        : rightPrice - leftPrice;
    });
  }, [items, selectedSeller, searchQuery, sortBy]);

  if (items.length === 0) {
    return (
      <EmptyStateCard>{newsCopy.empty}</EmptyStateCard>
    );
  }

  return (
    <div className="space-y-4">
      {summary ? (
        <MetricSummaryStrip
          metrics={[
            { label: newsCopy.recentDeals, value: items.length },
            { label: newsCopy.lowestPrice, value: formatPrice(summary.lowest), tone: "emerald" },
            { label: newsCopy.averagePrice, value: formatPrice(summary.average) },
            { label: newsCopy.retailers, value: summary.sellerCount, tone: "link" },
          ]}
        />
      ) : null}

      {items.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {sellers.length > 1 ? (
            <div
              role="group"
              aria-label={newsCopy.filterSellerAria}
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                aria-pressed={selectedSeller === "all"}
                onClick={() => setSelectedSeller("all")}
                className={[
                  "cursor-pointer rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs font-semibold transition",
                  selectedSeller === "all"
                    ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                ].join(" ")}
              >
                {formatMessage(newsCopy.allCount, { count: items.length })}
              </button>
              {sellers.map((seller) => {
                const active = selectedSeller === seller.name;
                return (
                  <button
                    key={seller.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedSeller(seller.name)}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-pill)] border px-2.5 py-1 text-xs font-semibold transition",
                      active
                        ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                        : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    {seller.name} ({seller.count})
                  </button>
                );
              })}
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label={newsCopy.filterAria}
              placeholder={newsCopy.filterPlaceholder}
              prefix={<SearchOutlined aria-hidden="true" />}
              allowClear
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-44 sm:w-52"
            />
            <Select
              aria-label={newsCopy.sortAria}
              value={sortBy}
              onChange={(next) => setSortBy(next)}
              options={[
                { value: "recent", label: newsCopy.sortRecent },
                { value: "price_asc", label: newsCopy.sortPriceAsc },
                { value: "price_desc", label: newsCopy.sortPriceDesc },
              ]}
              className="min-w-40"
            />
          </div>
        </div>
      ) : null}

      {visibleItems.length === 0 ? (
        <EmptyStateCard>{newsCopy.noMatch}</EmptyStateCard>
      ) : (
        <EntityNewsTable
          items={visibleItems}
          regionLabel={newsCopy.tableRegionAria}
          showSeller
        />
      )}
    </div>
  );
}
