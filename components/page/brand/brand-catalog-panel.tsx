"use client";

import { useEffect, useMemo, useState } from "react";
import { AppstoreOutlined, SearchOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Button, Input, Select } from "antd";
import Link from "next/link";

import { BrandFamilyPanel } from "@/components/page/brand/brand-family-panel";
import { BrandFamilyTree } from "@/components/page/brand/brand-family-tree";
import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import {
  buildBrandFamilyTree,
  buildBrandPath,
} from "@/components/page/brand/brand-detail-helpers";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { readAverageRating } from "@/components/page/shared/entity-detail-format";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  entityListConfig,
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
  type BrandItemsListBundle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import { getBrandCatalogData } from "./brand-detail-data";

type BrandCatalogPanelProps = {
  entityId: string;
  families?: EntityRecord[];
  selectedFamilyId?: string | null;
  selectedYear?: string | null;
  familyItems?: EntityRecord[];
  initialCatalog: BrandItemsListBundle | null;
};

export function BrandCatalogPanel({
  entityId,
  families = [],
  selectedFamilyId = null,
  selectedYear = null,
  familyItems = [],
  initialCatalog,
}: BrandCatalogPanelProps) {
  const locale = useLocaleOrDefault();
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const catalogCopy = brandCopy.catalog;
  const sortOptions = [
    { value: "year", label: catalogCopy.sortYear },
    { value: "created_at", label: catalogCopy.sortNewest },
    { value: "name", label: catalogCopy.sortName },
  ];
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
    if (selectedFamilyId || (state.status === "loaded" && state.key === requestKey)) {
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
  }, [entityId, page, sort, requestKey, selectedFamilyId, state.key, state.status]);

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

  const familyTree = useMemo(() => buildBrandFamilyTree(families), [families]);
  const selectedFamily = selectedFamilyId
    ? families.find((family) => resolveEntityId(family, "") === selectedFamilyId)
    : undefined;
  const selectedFamilyDescription =
    selectedFamily && typeof selectedFamily.description === "string"
      ? selectedFamily.description
      : null;

  return (
    <div className="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
      <section aria-label={brandCopy.productFamilies} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--sm-text)]">
              {brandCopy.productFamilies}
            </h2>
            {families.length > 0 ? (
              <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                {families.length}
              </span>
            ) : null}
          </div>
        </div>

        {selectedFamilyId ? (
          <Link
            href={buildBrandPath(entityId, "catalog")}
            prefetch={false}
            className="inline-flex items-center text-xs font-semibold text-[var(--sm-link)] hover:underline"
          >
            ← {catalogCopy.heading}
          </Link>
        ) : null}

        {familyTree.length ? (
          <BrandFamilyTree
            entityId={entityId}
            families={familyTree}
            selectedFamilyId={selectedFamilyId}
          />
        ) : (
          <p className="text-sm text-[var(--sm-text-muted)]">
            {brandCopy.noFamilies}
          </p>
        )}
      </section>

      <div className="min-w-0 space-y-5 border-t border-[var(--sm-border-subtle)] pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        {selectedFamilyId ? (
          <BrandFamilyPanel
            key={selectedFamilyId}
            familyName={
              selectedFamily
                ? resolveEntityTitle(selectedFamily, catalogCopy.familyCol)
                : null
            }
            familyDescription={selectedFamilyDescription}
            selectedYear={selectedYear}
            familyItems={familyItems}
          />
        ) : (
          <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-[var(--sm-text)]">
            {catalogCopy.heading}
          </h2>
          {totalCount !== null ? (
            <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--sm-link)]">
              {formatMessage(
                totalCount === 1
                  ? brandCopy.itemSingular
                  : brandCopy.itemPlural,
                { count: totalCount.toLocaleString() },
              )}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label={catalogCopy.filterAria}
            placeholder={catalogCopy.filterPlaceholder}
            prefix={<SearchOutlined aria-hidden="true" />}
            allowClear
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            className="w-48 sm:w-56"
          />

          <Select
            aria-label={catalogCopy.sortAria}
            value={sort}
            onChange={(nextSort) => {
              setPage(1);
              setSort(nextSort);
            }}
            options={sortOptions}
            className="min-w-36"
          />

          <div
            role="group"
            aria-label={catalogCopy.viewLayoutAria}
            className="inline-flex rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              aria-label={catalogCopy.gridViewAria}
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
              aria-label={catalogCopy.tableViewAria}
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
        <EmptyStateCard>{catalogCopy.loadError}</EmptyStateCard>
      ) : isLoading ? (
        <div
          aria-busy="true"
          aria-label={catalogCopy.loadingAria}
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
            ? formatMessage(catalogCopy.noMatch, { query: filterQuery.trim() })
            : catalogCopy.empty}
        </EmptyStateCard>
      ) : viewMode === "grid" ? (
        <BrandItemCardGrid
          items={filteredItems}
          emptyMessage={catalogCopy.empty}
          yearLabelTemplate={brandCopy.yearLabel}
          compact
        />
      ) : (
        <div
          role="region"
          aria-label={catalogCopy.tableAria}
          className="overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
        >
          <table className="w-full min-w-96 border-collapse text-left text-sm">
            <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                  {catalogCopy.productCol}
                </th>
                <th scope="col" className="px-3 py-2.5 font-semibold sm:px-4">
                  {catalogCopy.familyCol}
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold sm:px-4">
                  {catalogCopy.yearCol}
                </th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold sm:px-4">
                  {catalogCopy.ratingCol}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sm-border-subtle)]">
              {filteredItems.map((item, index) => {
                const id = resolveEntityId(item, "");
                const name = resolveEntityTitle(
                  item,
                  formatMessage(catalogCopy.itemFallback, { index: index + 1 }),
                );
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
          aria-label={catalogCopy.paginationAria}
          className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-4 text-sm"
        >
          <span className="sm-numeral text-xs font-medium text-[var(--sm-text-muted)]">
            {totalPages !== null
              ? formatMessage(catalogCopy.pageOfLabel, {
                  page,
                  total: totalPages,
                })
              : formatMessage(catalogCopy.pageLabel, { page })}
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="small"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            >
              {catalogCopy.previous}
            </Button>
            <Button
              size="small"
              disabled={!hasNext}
              onClick={() => setPage((prev) => prev + 1)}
            >
              {catalogCopy.next}
            </Button>
          </div>
        </nav>
      ) : null}
          </>
        )}
      </div>
    </div>
  );
}
