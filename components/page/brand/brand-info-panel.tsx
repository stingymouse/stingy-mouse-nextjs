"use client";

import { useEffect, useState } from "react";
import { AppstoreOutlined, UnorderedListOutlined } from "@ant-design/icons";
import { Select } from "antd";

import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type BrandItemSortMode = "popular" | "latest";
type BrandItemViewMode = "grid" | "list";

const BRAND_ITEMS_VIEW_MODE_STORAGE_KEY = "StingyMouse-News-View-Mode";

type BrandInfoPanelProps = {
  popularItems: EntityRecord[];
  latestItems: EntityRecord[];
  overviewStatus?: "loading" | "error";
  locale?: SupportedLocale;
};

export function BrandInfoPanel({
  popularItems,
  latestItems,
  overviewStatus,
  locale = "en",
}: BrandInfoPanelProps) {
  const appMessages = getAppMessages(locale);
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const [itemSort, setItemSort] = useState<BrandItemSortMode>("popular");
  const [viewMode, setViewMode] = useState<BrandItemViewMode>("grid");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(BRAND_ITEMS_VIEW_MODE_STORAGE_KEY);
        if (stored === "list" || stored === "grid") {
          setViewMode(stored);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function handleViewModeChange(nextMode: BrandItemViewMode) {
    setViewMode(nextMode);
    try {
      window.localStorage.setItem(BRAND_ITEMS_VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  }

  const activeItems = itemSort === "popular" ? popularItems : latestItems;

  return (
    <div role="region" aria-label={brandCopy.overviewAria} className="min-w-0 space-y-6">
      {overviewStatus === "loading" ? (
        <div
          aria-busy="true"
          aria-label={brandCopy.popularAndLatestAria}
          role="status"
          className="space-y-4 motion-safe:animate-pulse"
        >
          <div
            aria-hidden="true"
            className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
          />
          <div
            aria-hidden="true"
            className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
          />
        </div>
      ) : overviewStatus === "error" ? (
        <p className="text-sm text-[var(--sm-text-muted)]">
          {brandCopy.overviewError}
        </p>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                {itemSort === "popular"
                  ? brandCopy.communityFavorites
                  : brandCopy.recentReleases}
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                {itemSort === "popular"
                  ? brandCopy.popularItems
                  : brandCopy.latestItems}
              </h2>
            </div>

            <div className="flex flex-wrap items-end gap-2.5 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2 shadow-xs">
              <div className="min-w-[7.5rem] flex-1 sm:w-[8.25rem] sm:flex-initial">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {appMessages.filterSort.sort}
                </p>
                <Select<BrandItemSortMode>
                  size="small"
                  value={itemSort}
                  aria-label={appMessages.filterSort.sort}
                  onChange={(nextSort) => setItemSort(nextSort)}
                  options={[
                    { value: "popular", label: appMessages.filterSort.mostPopular },
                    { value: "latest", label: appMessages.filterSort.newestFirst },
                  ]}
                  className="h-8! w-full text-xs!"
                  popupMatchSelectWidth={false}
                />
              </div>

              <div
                aria-hidden="true"
                className="hidden h-8 w-px self-end bg-[var(--sm-border-subtle)] sm:block"
              />

              <div className="shrink-0">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                  {appMessages.filterSort.view}
                </p>
                <div
                  role="group"
                  aria-label={appMessages.filterSort.view}
                  className="flex h-8 items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === "grid"}
                    onClick={() => handleViewModeChange("grid")}
                    className={[
                      "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition",
                      viewMode === "grid"
                        ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                        : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    <AppstoreOutlined aria-hidden="true" />
                    <span>{appMessages.filterSort.grid}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === "list"}
                    onClick={() => handleViewModeChange("list")}
                    className={[
                      "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition",
                      viewMode === "list"
                        ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                        : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                    ].join(" ")}
                  >
                    <UnorderedListOutlined aria-hidden="true" />
                    <span>{appMessages.filterSort.list}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <BrandItemCardGrid
            items={activeItems}
            emptyMessage={
              itemSort === "popular"
                ? brandCopy.noPopularItems
                : brandCopy.noLatestItems
            }
            yearLabelTemplate={brandCopy.yearLabel}
            viewMode={viewMode}
            compact
          />
        </section>
      )}
    </div>
  );
}
