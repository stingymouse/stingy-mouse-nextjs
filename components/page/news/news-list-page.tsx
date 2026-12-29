"use client";

import { useEffect, useState } from "react";

import { NewsFeedCollection } from "@/components/page/news/news-feed-collection";
import {
  NewsListControls,
  type NewsListViewMode,
} from "@/components/page/news/news-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { PageIntro } from "@/components/page/shared/page-intro";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import { getAppMessages, resolveEntitySortLabel } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  hasBackendOrigin,
  type EntityRecord,
  type NewsPostTypeFilter,
} from "@/lib/stingy-mouse-api";

const NEWS_VIEW_MODE_STORAGE_KEY = "StingyMouse-News-View-Mode";

type NewsListPageProps = {
  items: EntityRecord[];
  page: number;
  sort: string;
  totalCount: number | null;
  includeCrawled: boolean;
  postType?: NewsPostTypeFilter;
  locale: SupportedLocale;
};

function buildHref(
  path: string,
  includeCrawled: boolean,
  postType: NewsPostTypeFilter = "all",
) {
  const params = new URLSearchParams();
  if (includeCrawled) {
    params.set("includeCrawled", "1");
  }
  if (postType !== "all") {
    params.set("type", postType);
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function NewsListPage({
  items,
  page,
  sort,
  totalCount,
  includeCrawled,
  postType = "all",
  locale,
}: NewsListPageProps) {
  const [viewMode, setViewMode] = useState<NewsListViewMode>("grid");
  const config = entityListConfig.news;
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const searchMessages = appMessages.search;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(NEWS_VIEW_MODE_STORAGE_KEY);
        if (stored === "list" || stored === "grid") {
          setViewMode(stored);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function handleViewModeChange(nextMode: NewsListViewMode) {
    setViewMode(nextMode);
    try {
      window.localStorage.setItem(NEWS_VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  }

  const activeSort =
    config.sortOptions.find((option) => option.value === sort) ?? config.sortOptions[0];
  const totalPages =
    totalCount && totalCount > 0
      ? Math.max(Math.ceil(totalCount / config.pageSize), 1)
      : null;
  const previousPath =
    page > 1 ? buildLegacyListPath(config.basePath, page - 1, sort) : null;
  const nextPath =
    totalPages !== null
      ? page < totalPages
        ? buildLegacyListPath(config.basePath, page + 1, sort)
        : null
      : items.length === config.pageSize
        ? buildLegacyListPath(config.basePath, page + 1, sort)
        : null;
  const sortOptions = config.sortOptions.map((option) => ({
    label: resolveEntitySortLabel(
      "news",
      option.value,
      appMessages.filterSort,
      option.label,
    ),
    href: buildHref(
      buildLegacyListPath(config.basePath, 1, option.value),
      includeCrawled,
      postType,
    ),
    active: option.value === activeSort.value,
  }));
  const typeOptions = [
    {
      label: appMessages.filterSort.allPosts,
      href: buildHref(
        buildLegacyListPath(config.basePath, 1, sort),
        includeCrawled,
        "all",
      ),
      active: postType === "all",
    },
    {
      label: appMessages.filterSort.newsOnly,
      href: buildHref(
        buildLegacyListPath(config.basePath, 1, sort),
        includeCrawled,
        "news",
      ),
      active: postType === "news",
    },
    {
      label: appMessages.filterSort.discussionOnly,
      href: buildHref(
        buildLegacyListPath(config.basePath, 1, sort),
        includeCrawled,
        "discussion",
      ),
      active: postType === "discussion",
    },
  ];
  const showPagination = items.length > 0 || Boolean(previousPath || nextPath);

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={searchMessages.tabs.news}
        title={searchMessages.newsListTitle}
        subtitle={
          !hasBackendOrigin() ? (
            <p className="text-sm text-[var(--sm-text-muted)]">
              {searchMessages.backendNotConfigured}
            </p>
          ) : typeof totalCount === "number" && totalCount > 0 ? (
            <p className="sm-numeral text-sm text-[var(--sm-text-muted)]">
              {totalCount.toLocaleString()} {searchMessages.tabs.news.toLowerCase()}
            </p>
          ) : undefined
        }
        aside={
          <NewsListControls
            sortOptions={sortOptions}
            groupLabel={appMessages.filterSort.sort}
            typeOptions={typeOptions}
            typeLabel={appMessages.filterSort.type}
            updatesLabel={searchMessages.updates}
            onLabel={searchMessages.on}
            offLabel={searchMessages.off}
            includeCrawled={includeCrawled}
            toggleHref={buildHref(
              buildLegacyListPath(config.basePath, 1, sort),
              !includeCrawled,
              postType,
            )}
            viewMode={viewMode}
            onViewModeChange={handleViewModeChange}
            viewLabel={appMessages.filterSort.view}
            gridLabel={appMessages.filterSort.grid}
            listLabel={appMessages.filterSort.list}
          />
        }
        compact
      />

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="sm-card p-6">
            <EmptyStateCard>
              {postType === "discussion"
                ? searchMessages.noMatchingDiscussions
                : searchMessages.noMatchingNews}
            </EmptyStateCard>
          </div>
        ) : (
          <NewsFeedCollection
            items={items}
            layout={viewMode}
            locale={locale}
            columns="wide"
          />
        )}

        {showPagination ? (
          <PaginationBar
            navAriaLabel={getCommonMessages(locale).ui.paginationAria}
            pageLabel={`${listingMessages.page} ${page}${totalPages !== null ? ` ${listingMessages.of} ${totalPages}` : ""}`}
            previousLabel={listingMessages.previous}
            nextLabel={listingMessages.next}
            previousHref={
              previousPath ? buildHref(previousPath, includeCrawled, postType) : null
            }
            nextHref={
              nextPath ? buildHref(nextPath, includeCrawled, postType) : null
            }
            currentPage={page}
            totalPages={totalPages}
            totalCount={totalCount}
            buildPageHref={(targetPage) =>
              buildHref(
                buildLegacyListPath(config.basePath, targetPage, sort),
                includeCrawled,
                postType,
              )
            }
          />
        ) : null}
      </div>
    </section>
  );
}
