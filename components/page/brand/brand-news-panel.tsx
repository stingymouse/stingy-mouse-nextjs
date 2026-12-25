"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input, Select } from "antd";
import Link from "next/link";

import { computeSavingsPercent } from "@/components/page/news/news-feed-item";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import {
  formatPrice,
  formatRelativeDate,
  readNumber,
} from "@/components/page/shared/entity-detail-format";
import {
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

type BrandNewsSort = "recent" | "price_asc" | "price_desc";

function RelatedEntityLink({
  entity,
  route,
}: {
  entity: EntityRecord | null;
  route: "item-detail" | "site-detail";
}) {
  const name = entity ? resolveEntityTitle(entity, "") : "";
  const id = entity ? resolveEntityId(entity, "") : "";

  return name && id ? (
    <Link
      href={`/${route}/${encodeURIComponent(id)}`}
      prefetch={false}
      className="text-[var(--sm-link)] hover:underline"
    >
      {name}
    </Link>
  ) : (
    name || "—"
  );
}

function readDealPrice(news: EntityRecord) {
  return readNumber(
    typeof news.price === "string" ? news.price.trim() || null : news.price,
  );
}

function readSellerName(news: EntityRecord) {
  const seller = resolveNestedEntity(news, "Site");
  return seller ? resolveEntityTitle(seller, "") : "";
}

export function BrandNewsPanel({ items }: { items: EntityRecord[] }) {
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
      .map(readDealPrice)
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
      const leftPrice = readDealPrice(left);
      const rightPrice = readDealPrice(right);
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
      <EmptyStateCard>No recent news is available for this brand.</EmptyStateCard>
    );
  }

  return (
    <div className="space-y-4">
      {summary ? (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Recent Deals
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-text)]">
              {items.length}
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Lowest Price
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-accent-emerald)]">
              {formatPrice(summary.lowest)}
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Average Price
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-text)]">
              {formatPrice(summary.average)}
            </dd>
          </div>
          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
            <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              Retailers
            </dt>
            <dd className="sm-numeral mt-0.5 text-lg font-bold text-[var(--sm-link)]">
              {summary.sellerCount}
            </dd>
          </div>
        </dl>
      ) : null}

      {items.length > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {sellers.length > 1 ? (
            <div
              role="group"
              aria-label="Filter deals by seller"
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
                All ({items.length})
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
              aria-label="Filter brand deals"
              placeholder="Filter deals..."
              prefix={<SearchOutlined aria-hidden="true" />}
              allowClear
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-44 sm:w-52"
            />
            <Select
              aria-label="Sort brand deals"
              value={sortBy}
              onChange={(next) => setSortBy(next)}
              options={[
                { value: "recent", label: "Most Recent" },
                { value: "price_asc", label: "Price: Low → High" },
                { value: "price_desc", label: "Price: High → Low" },
              ]}
              className="min-w-40"
            />
          </div>
        </div>
      ) : null}

      {visibleItems.length === 0 ? (
        <EmptyStateCard>No brand deals match the current filter.</EmptyStateCard>
      ) : (
        <div
          aria-label="Recent brand news listings"
          role="region"
          tabIndex={0}
          className="min-w-0 overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
        >
          <table
            aria-label="Related News"
            className="w-full min-w-96 border-collapse text-left text-sm"
          >
            <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
              <tr>
                <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-4">
                  Title
                </th>
                <th scope="col" className="w-[27%] px-2 py-2.5 font-semibold sm:px-4">
                  Item
                </th>
                <th scope="col" className="w-[18%] px-2 py-2.5 font-semibold sm:px-4">
                  Seller
                </th>
                <th
                  scope="col"
                  className="w-px px-2.5 py-2.5 text-right font-semibold sm:px-4"
                >
                  Price
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sm-border-subtle)]">
              {visibleItems.map((news, index) => {
                const newsId = resolveEntityId(news, "");
                const title = resolveEntityTitle(news, "News");
                const price = readDealPrice(news);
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
                        {savingsPercent || postedLabel ? (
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
                      <RelatedEntityLink
                        entity={resolveNestedEntity(news, "Item")}
                        route="item-detail"
                      />
                    </td>
                    <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                      <RelatedEntityLink
                        entity={resolveNestedEntity(news, "Site")}
                        route="site-detail"
                      />
                    </td>
                    <td className="sm-numeral px-2.5 py-3 text-right align-top font-semibold whitespace-nowrap sm:px-4">
                      <div className="flex flex-col items-end">
                        <span>
                          {(Number.isFinite(price) ? formatPrice(price) : null) ?? "—"}
                        </span>
                        {formalPrice !== null &&
                        price !== null &&
                        formalPrice > price ? (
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
    </div>
  );
}
