"use client";

import React from "react";
import { AutoComplete, Input, Select } from "antd";
import { useRouter } from "next/navigation";

import type { EntitySortOption } from "@/components/page/shared/entity-sort-select";
import {
  getSearchBrandResults,
  getSearchSiteResults,
  resolveEntityId,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type CatalogSearchOption = {
  value: string;
  label: string;
  entityId: string;
};

export type EntityCatalogListControlsProps = {
  kind: "brand" | "site";
  sortOptions: EntitySortOption[];
  groupLabel: string;
  baseHref: string;
  currentQuery?: string | null;
  searchLabel: string;
  searchPlaceholder: string;
  searchHint: string;
  searchLoadingText: string;
  searchEmptyText: string;
  searchClearLabel: string;
  componentName?: string;
};

export function EntityCatalogListControls({
  kind,
  sortOptions,
  groupLabel,
  baseHref,
  currentQuery,
  searchLabel,
  searchPlaceholder,
  searchHint,
  searchLoadingText,
  searchEmptyText,
  searchClearLabel,
  componentName = kind === "brand" ? "BrandListControls" : "SiteListControls",
}: EntityCatalogListControlsProps) {
  const router = useRouter();
  const activeOption =
    sortOptions.find((option) => option.active) ?? sortOptions[0] ?? null;
  const [query, setQuery] = React.useState(currentQuery ?? "");
  const [options, setOptions] = React.useState<CatalogSearchOption[]>([]);
  const [loading, setLoading] = React.useState(false);
  const deferredQuery = React.useDeferredValue(query);
  const lastPropQueryRef = React.useRef(currentQuery ?? "");

  React.useEffect(() => {
    const nextPropQuery = currentQuery ?? "";
    if (lastPropQueryRef.current === nextPropQuery) {
      return;
    }
    lastPropQueryRef.current = nextPropQuery;
    const timeoutId = window.setTimeout(() => {
      setQuery(nextPropQuery);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [currentQuery]);

  React.useEffect(() => {
    const keyword = deferredQuery.trim();

    if (keyword.length < 3) {
      const timeoutId = window.setTimeout(() => {
        setOptions([]);
        setLoading(false);
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }

    let cancelled = false;
    const loadingTimeoutId = window.setTimeout(() => {
      setLoading(true);
    }, 0);

    const searchFn =
      kind === "brand" ? getSearchBrandResults : getSearchSiteResults;
    const fallbackTitle = kind === "brand" ? "Unknown Brand" : "Unknown Site";

    void searchFn(keyword, 1)
      .then((result) => {
        if (cancelled) {
          return;
        }

        setOptions(
          result.items
            .map((entry) => {
              const title = resolveEntityTitle(entry, fallbackTitle);
              const entityId = resolveEntityId(entry, "");
              return entityId
                ? { value: title, label: title, entityId }
                : null;
            })
            .filter((item): item is CatalogSearchOption => item !== null),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setOptions([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(loadingTimeoutId);
    };
  }, [deferredQuery, kind]);

  function submitFilterQuery(rawValue: string) {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      router.push(baseHref, { scroll: false });
      return;
    }
    const params = new URLSearchParams({ q: trimmed });
    router.push(`${baseHref}?${params.toString()}`, { scroll: false });
  }

  const detailBasePath = kind === "brand" ? "/brand-detail" : "/site-detail";

  return (
    <div
      data-component={componentName}
      className="flex flex-wrap items-end gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-3 shadow-xs lg:flex-nowrap"
    >
      <div className="min-w-[12rem] flex-1">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {groupLabel}
        </p>
        <Select
          value={activeOption?.href}
          aria-label={groupLabel}
          onChange={(href) => {
            if (href && href !== activeOption?.href) {
              router.push(href, { scroll: false });
            }
          }}
          options={sortOptions.map((option) => ({
            value: option.href,
            label: option.label,
          }))}
          className="w-full"
          popupMatchSelectWidth
        />
      </div>

      <div className="min-w-[14rem] flex-1">
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {searchLabel}
          </p>
          {currentQuery ? (
            <button
              type="button"
              onClick={() => router.push(baseHref, { scroll: false })}
              className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
            >
              {searchClearLabel}
            </button>
          ) : null}
        </div>

        <AutoComplete
          value={query}
          onChange={setQuery}
          onSelect={(_value, option) => {
            const selected = option as CatalogSearchOption;
            if (selected.entityId) {
              router.push(
                `${detailBasePath}/${encodeURIComponent(selected.entityId)}`,
              );
            }
          }}
          options={options}
          showSearch={{ filterOption: false }}
          aria-label={searchLabel}
          notFoundContent={
            deferredQuery.trim().length < 3
              ? searchHint
              : loading
                ? searchLoadingText
                : searchEmptyText
          }
          className="w-full min-w-[14rem]"
        >
          <Input
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            onPressEnter={() => submitFilterQuery(query)}
          />
        </AutoComplete>
      </div>
    </div>
  );
}
