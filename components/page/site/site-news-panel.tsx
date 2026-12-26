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
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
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
  const locale = useLocaleOrDefault();
  const newsCopy = getEntityDetailMessages(locale).siteDetail.news;
  const [filterQuery, setFilterQuery] = useState("");
  const { defaultSort, pageSize } = entityListConfig.news;
  const items = useMemo(() => newsList?.items ?? [], [newsList?.items]);
  const sort = newsList?.sort ?? defaultSort;
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: newsCopy.newestFirst, value: defaultSort },
    { label: newsCopy.mostViewed, value: "popular" },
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
      ? newsCopy.zeroPages
      : totalPages === null
        ? formatMessage(newsCopy.pageLabel, { page: currentNewsPage })
        : formatMessage(newsCopy.pageOfLabel, {
            page: currentNewsPage,
            total: totalPages,
          });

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
          groupLabel={newsCopy.sortLabel}
          updatesLabel={newsCopy.autoPosted}
          onLabel={newsCopy.shown}
          offLabel={newsCopy.hidden}
          includeCrawled={includeCrawled}
          toggleHref={buildNewsPath(entityId, 1, sort, !includeCrawled)}
        />
        {items.length > 1 ? (
          <Input
            aria-label={newsCopy.filterAria}
            placeholder={newsCopy.filterPlaceholder}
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
            { label: newsCopy.dealsListed, value: (totalCount ?? items.length).toLocaleString() },
            { label: newsCopy.lowestOnPage, value: formatPrice(priceSummary.lowest), tone: "emerald" },
            { label: newsCopy.averagePrice, value: formatPrice(priceSummary.average) },
            {
              label: newsCopy.discounted,
              value: `${priceSummary.discountedCount} / ${priceSummary.pricedCount}`,
              tone: "link",
            },
          ]}
        />
      ) : null}

      {items.length === 0 ? (
        <EmptyStateCard>
          {newsCopy.empty}
        </EmptyStateCard>
      ) : filteredItems.length === 0 ? (
        <EmptyStateCard>
          {formatMessage(newsCopy.noMatch, { query: filterQuery.trim() })}
        </EmptyStateCard>
      ) : (
        <EntityNewsTable
          items={filteredItems}
          regionLabel={newsCopy.tableRegionAria}
        />
      )}

      <PaginationBar
        pageLabel={pageLabel}
        currentPage={currentNewsPage}
        totalPages={availablePages}
        totalCount={totalCount}
        totalCountLabel={totalCount === 1 ? newsCopy.dealSingular : newsCopy.dealPlural}
        buildPageHref={(page) => buildNewsPath(entityId, page, sort, includeCrawled)}
      />
    </div>
  );
}
