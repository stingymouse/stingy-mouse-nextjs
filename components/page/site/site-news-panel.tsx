"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input } from "antd";
import Link from "next/link";

import { computeSavingsPercent } from "@/components/page/news/news-feed-item";
import { NewsListControls } from "@/components/page/news/news-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  formatPrice,
  formatRelativeDate,
  readNumber,
} from "@/components/page/shared/entity-detail-format";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import {
  entityListConfig,
  resolveEntityId,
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
      const price = readNumber(
        typeof news.price === "string" ? news.price.trim() || null : news.price,
      );
      const formalPrice = readNumber(
        typeof news.formal_price === "string"
          ? news.formal_price.trim() || null
          : news.formal_price,
      );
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

    const lowest = Math.min(...prices);
    const average = prices.reduce((sum, value) => sum + value, 0) / prices.length;
    return {
      lowest,
      average,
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
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Deals Listed
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-text)]">
              {(totalCount ?? items.length).toLocaleString()}
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Lowest on Page
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-accent-emerald)]">
              {formatPrice(priceSummary.lowest)}
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Average Price
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-text)]">
              {formatPrice(priceSummary.average)}
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Discounted
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-link)]">
              {priceSummary.discountedCount} / {priceSummary.pricedCount}
            </dd>
          </div>
        </dl>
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
        <div
          role="region"
          aria-label="Store related news listings"
          tabIndex={0}
          className="overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
        >
          <table aria-label="Related News" className="w-full min-w-96 border-collapse text-left text-sm">
            <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
              <tr>
                <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-4">Title</th>
                <th scope="col" className="w-[26%] px-2 py-2.5 font-semibold sm:px-4">Item</th>
                <th scope="col" className="w-px px-2.5 py-2.5 text-right font-semibold sm:px-4">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sm-border-subtle)]">
              {filteredItems.map((news, index) => {
                const newsId = resolveEntityId(news, "");
                const title = resolveEntityTitle(news, "News");
                const item = resolveNestedEntity(news, "Item");
                const itemName = item ? resolveEntityTitle(item, "") : "";
                const itemId = item ? resolveEntityId(item, "") : "";
                const price = readNumber(
                  typeof news.price === "string" ? news.price.trim() || null : news.price,
                );
                const formalPrice = readNumber(
                  typeof news.formal_price === "string"
                    ? news.formal_price.trim() || null
                    : news.formal_price,
                );
                const savingsPercent = computeSavingsPercent(price, formalPrice);
                const postedLabel =
                  typeof news.created_at === "string"
                    ? formatRelativeDate(news.created_at)
                    : null;

                return (
                  <tr
                    key={newsId || `news-${index + 1}`}
                    className="hover:bg-[var(--sm-surface-subtle)]/60"
                  >
                    <td className="px-2.5 py-3 align-top font-medium wrap-anywhere sm:px-4">
                      <div className="space-y-1">
                        <div>
                          {newsId ? (
                            <Link
                              href={`/news-detail/${encodeURIComponent(newsId)}`}
                              prefetch={false}
                              className="text-[var(--sm-link)] hover:underline"
                            >
                              {title}
                            </Link>
                          ) : (
                            title
                          )}
                        </div>
                        {postedLabel || savingsPercent ? (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sm-text-muted)]">
                            {savingsPercent ? (
                              <span className="inline-flex rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--sm-accent-emerald)]">
                                -{savingsPercent}%
                              </span>
                            ) : null}
                            {postedLabel ? <span>Posted {postedLabel}</span> : null}
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                      {itemName && itemId ? (
                        <Link
                          href={`/item-detail/${encodeURIComponent(itemId)}`}
                          prefetch={false}
                          className="text-[var(--sm-link)] hover:underline"
                        >
                          {itemName}
                        </Link>
                      ) : (
                        itemName || "—"
                      )}
                    </td>
                    <td className="sm-numeral px-2.5 py-3 text-right align-top font-semibold whitespace-nowrap sm:px-4">
                      <div className="flex flex-col items-end">
                        <span>{(Number.isFinite(price) ? formatPrice(price) : null) ?? "—"}</span>
                        {formalPrice !== null && price !== null && formalPrice > price ? (
                          <span className="text-xs font-normal text-[var(--sm-text-muted)] line-through">
                            {formatPrice(formalPrice)}
                          </span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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
