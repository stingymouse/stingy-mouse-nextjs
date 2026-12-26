"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input } from "antd";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { formatPrice } from "@/components/page/shared/entity-detail-format";
import {
  EntityNewsTable,
  MetricSummaryStrip,
  readEntityNumericField,
} from "@/components/page/shared/entity-news-table";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import {
  entityListConfig,
  resolveEntityTitle,
  resolveNestedEntity,
  type SiteNewsListBundle,
} from "@/lib/stingy-mouse-api";

import { buildNewsPath } from "./site-news-panel.helpers";

type SiteNewsPanelProps = {
  entityId: string;
  newsList: SiteNewsListBundle | null;
  currentNewsPage: number;
};

export function SiteNewsPanel({
  entityId,
  newsList,
  currentNewsPage,
}: SiteNewsPanelProps) {
  const [filterQuery, setFilterQuery] = useState("");
  const { defaultSort, pageSize } = entityListConfig.news;
  const items = useMemo(() => newsList?.items ?? [], [newsList?.items]);
  const sort = newsList?.sort ?? defaultSort;
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: "Newest First", value: defaultSort },
    { label: "Most Viewed", value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildNewsPath(entityId, 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const totalPages = totalCount === null ? null : Math.ceil(totalCount / pageSize);
  const availablePages =
    totalPages ?? currentNewsPage + Number(items.length === pageSize);
  const pageLabel =
    totalPages === 0
      ? "0 pages"
      : `Page ${currentNewsPage}${totalPages === null ? "" : ` of ${totalPages}`}`;

  const priceSummary = useMemo(() => {
    const prices: number[] = [];
    let discountedCount = 0;

    for (const news of items) {
      const price = readEntityNumericField(news, "price");
      const formalPrice = readEntityNumericField(news, "formal_price");
      if (price !== null && Number.isFinite(price)) {
        prices.push(price);
        if (formalPrice !== null && formalPrice > price) {
          discountedCount += 1;
        }
      }
    }

    if (!prices.length) {
      return null;
    }

    return {
      lowest: Math.min(...prices),
      average: prices.reduce((sum, value) => sum + value, 0) / prices.length,
      discountedCount,
      pricedCount: prices.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const term = filterQuery.trim().toLowerCase();
    if (!term) {
      return items;
    }

    return items.filter((news) => {
      const title = resolveEntityTitle(news, "").toLowerCase();
      const item = resolveNestedEntity(news, "Item");
      const itemName = item ? resolveEntityTitle(item, "").toLowerCase() : "";
      return title.includes(term) || itemName.includes(term);
    });
  }, [items, filterQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <NewsListControls
          sortOptions={sortOptions}
          groupLabel="Sort"
          updatesLabel="Auto posted"
          onLabel="Shown"
          offLabel="Hidden"
          includeCrawled={includeCrawled}
          toggleHref={buildNewsPath(entityId, 1, sort, !includeCrawled)}
        />
        {items.length > 1 ? (
          <Input
            aria-label="Filter deals on this page"
            placeholder="Filter deals on this page..."
            prefix={<SearchOutlined aria-hidden="true" />}
            allowClear
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            className="max-w-xs"
          />
        ) : null}
      </div>

      {priceSummary ? (
        <MetricSummaryStrip
          metrics={[
            { label: "Deals Listed", value: (totalCount ?? items.length).toLocaleString() },
            { label: "Lowest on Page", value: formatPrice(priceSummary.lowest), tone: "emerald" },
            { label: "Average Price", value: formatPrice(priceSummary.average) },
            {
              label: "Discounted",
              value: `${priceSummary.discountedCount} / ${priceSummary.pricedCount}`,
              tone: "link",
            },
          ]}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard>
          No site news is available for this view yet.
        </EmptyStateCard>
      ) : filteredItems.length === 0 ? (
        <EmptyStateCard>
          No deals on this page match &ldquo;{filterQuery.trim()}&rdquo;.
        </EmptyStateCard>
      ) : (
        <EntityNewsTable
          items={filteredItems}
          regionLabel="Store related news listings"
        />
      )}

      <PaginationBar
        pageLabel={pageLabel}
        currentPage={currentNewsPage}
        totalPages={availablePages}
        totalCount={totalCount}
        totalCountLabel={totalCount === 1 ? "deal" : "deals"}
        buildPageHref={(page) => buildNewsPath(entityId, page, sort, includeCrawled)}
      />
    </div>
  );
}
