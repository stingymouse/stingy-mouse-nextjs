"use client";

import { useEffect, useMemo, useState } from "react";
import { AppstoreOutlined, SearchOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Button, Input, Select } from "antd";
import Link from "next/link";

import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { readAverageRating } from "@/components/page/shared/entity-detail-format";
import {
  entityListConfig,
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
  type BrandItemsListBundle,
} from "@/lib/stingy-mouse-api";
import { getBrandCatalogData } from "./brand-detail-data";

type BrandCatalogPanelProps = {
  entityId: string;
  initialCatalog: BrandItemsListBundle | null;
};

const SORT_OPTIONS = [
  { value: "year", label: "Release Year" },
  { value: "created_at", label: "Newest Added" },
  { value: "name", label: "Name" },
];

export function BrandCatalogPanel({
  entityId,
  initialCatalog,
}: BrandCatalogPanelProps) {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState(initialCatalog?.sort ?? "year");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [filterQuery, setFilterQuery] = useState("");
  const [state, setState] = useState<{
    status: "loading" | "error" | "loaded";
    data: BrandItemsListBundle | null;
    key: string;
  }>(() =>
    initialCatalog
      ? {
          status: "loaded",
          data: initialCatalog,
          key: `${entityId}:1:${initialCatalog.sort}`,
        }
      : {
          status: "loading",
          data: null,
          key: "",
        },
  );

  const requestKey = `${entityId}:${page}:${sort}`;

  useEffect(() => {
    if (state.status === "loaded" && state.key === requestKey) {
      return;
    }

    let cancelled = false;

    void getBrandCatalogData(entityId, page, sort).then(
      (data) => {
        if (!cancelled) {
          setState({ status: "loaded", data, key: requestKey });
        }
      },
      () => {
        if (!cancelled) {
          setState({ status: "error", data: null, key: requestKey });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [entityId, page, sort, requestKey, state.key, state.status]);

  const items = useMemo(() => state.data?.items ?? [], [state.data?.items]);
  const totalCount = state.data?.totalCount ?? null;
  const pageSize = entityListConfig.item.pageSize;
  const totalPages =
    totalCount !== null ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const hasNext =
    totalPages !== null ? page < totalPages : items.length === pageSize;
  const isLoading = state.status === "loading" || state.key !== requestKey;

  const filteredItems = useMemo(() => {
    const term = filterQuery.trim().toLowerCase();
    if (!term) {
      return items;
    }

    return items.filter((item) => {
      const name = resolveEntityTitle(item, "").toLowerCase();
      const family = resolveNestedEntity(item, "Item_family");
      const familyName = family ? resolveEntityTitle(family, "").toLowerCase() : "";
      const year =
        typeof item.year === "number" || typeof item.year === "string"
          ? String(item.year)
          : "";
      return name.includes(term) || familyName.includes(term) || year.includes(term);
    });
  }, [items, filterQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-[var(--sm-text)]">Full Catalog</h2>
          {totalCount !== null ? (
            <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
              {totalCount.toLocaleString()} {totalCount === 1 ? "item" : "items"}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label="Filter catalog items"
            placeholder="Filter this page..."
            prefix={<SearchOutlined aria-hidden="true" />}
            allowClear
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            className="w-48 sm:w-56"
          />

          <Select
            aria-label="Sort catalog"
            value={sort}
            onChange={(nextSort) => {
              setPage(1);
              setSort(nextSort);
            }}
            options={SORT_OPTIONS}
            className="min-w-36"
          />

          <div
            role="group"
            aria-label="Catalog view layout"
            className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={[
                "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                viewMode === "grid"
                  ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                  : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
              ].join(" ")}
            >
              <AppstoreOutlined aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Table view"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={[
                "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 text-xs font-semibold transition",
                viewMode === "table"
                  ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                  : "text-[var(--sm-text-muted)] hover:text-[var(--sm-text)]",
              ].join(" ")}
            >
              <UnorderedListOutlined aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {state.status === "error" && state.key === requestKey ? (
        <EmptyStateCard>Brand catalog could not be loaded.</EmptyStateCard>
      ) : isLoading ? (
        <div
          aria-busy="true"
          aria-label="Catalog"
          role="status"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 motion-safe:animate-pulse"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="h-48 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyStateCard>
          {items.length > 0
            ? `No catalog items on this page match "${filterQuery.trim()}".`
            : "No published catalog items are available for this brand yet."}
        </EmptyStateCard>
      ) : viewMode === "grid" ? (
        <BrandItemCardGrid
          items={filteredItems}
          emptyMessage="No published catalog items are available for this brand yet."
          compact
        />
      ) : (
        <div
          role="region"
          aria-label="Brand catalog table"
          tabIndex={0}
          className="overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
        >
          <table className="w-full min-w-96 border-collapse text-left text-sm">
            <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">Product</th>
                <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">Family</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold sm:px-4">Year</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold sm:px-4">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sm-border-subtle)]">
              {filteredItems.map((item, index) => {
                const id = resolveEntityId(item, "");
                const name = resolveEntityTitle(item, `Item ${index + 1}`);
                const family = resolveNestedEntity(item, "Item_family");
                const familyName = family ? resolveEntityTitle(family, "") : "";
                const year =
                  typeof item.year === "number" || typeof item.year === "string"
                    ? String(item.year)
                    : null;
                const rating = readAverageRating(item, "rating");

                return (
                  <tr
                    key={id || `catalog-${index}`}
                    className="hover:bg-[var(--sm-surface-subtle)]/60"
                  >
                    <td className="px-3 py-2.5 font-medium wrap-anywhere sm:px-4">
                      {id ? (
                        <Link
                          href={`/item-detail/${encodeURIComponent(id)}`}
                          prefetch={false}
                          className="text-[var(--sm-link)] hover:underline"
                        >
                          {name}
                        </Link>
                      ) : (
                        name
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--sm-text-secondary)] sm:px-4">
                      {familyName || "—"}
                    </td>
                    <td className="sm-numeral px-3 py-2.5 text-right text-[var(--sm-text-secondary)] sm:px-4">
                      {year ?? "—"}
                    </td>
                    <td className="sm-numeral px-3 py-2.5 text-right font-semibold text-[var(--sm-text)] sm:px-4">
                      {rating !== null ? `${rating.toFixed(2)} / 5` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(page > 1 || hasNext) && !isLoading ? (
        <nav
          aria-label="Catalog pagination"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-4 text-sm"
        >
          <span className="sm-numeral text-xs font-medium text-[var(--sm-text-muted)]">
            Page {page}
            {totalPages !== null ? ` of ${totalPages}` : ""}
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="small"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            >
              Previous
            </Button>
            <Button
              size="small"
              disabled={!hasNext}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
