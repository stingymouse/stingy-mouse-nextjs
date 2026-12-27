import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import {
  SearchCatalogIcon,
  SearchHeroForm,
  SearchPreferenceSync,
  type SearchCatalogIconKind,
} from "@/components/page/search/search-client";
import {
  sumSearchCounts,
  type SearchEntityKind,
  type SearchTab,
} from "@/components/page/search/search-helpers";
import {
  SearchResultsTable,
  normalizeSearchTableRows,
  type SearchTableRow,
} from "@/components/page/search/search-results-table";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { PageIntro } from "@/components/page/shared/page-intro";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacySearchPath, buildLegacySearchResultsPath } from "@/lib/legacy-route";
import {
  SEARCH_EVENT_PAGE_SIZE,
  entityListConfig,
  type SearchCountsBundle,
  type SearchResultsBundle,
} from "@/lib/stingy-mouse-api";

type SearchPageProps = {
  keyword: string;
  activeTab: SearchTab;
  newsResults: SearchResultsBundle | null;
  itemResults: SearchResultsBundle | null;
  siteResults: SearchResultsBundle | null;
  brandResults: SearchResultsBundle | null;
  eventResults: SearchResultsBundle | null;
  counts: SearchCountsBundle;
  newsSort: "" | "created_at";
  includeCrawled: boolean;
  minimumLength: number;
  locale: SupportedLocale;
};

function buildTabHref(keyword: string, tab: SearchTab, extras?: Record<string, string>) {
  const base = buildLegacySearchPath(keyword, tab === "all" ? "" : tab);
  const params = new URLSearchParams(extras);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

function SearchLanding({
  minimumLength,
  locale,
}: {
  minimumLength: number;
  locale: SupportedLocale;
}) {
  const messages = getAppMessages(locale).search;
  const catalogGroups: Array<{
    label: string;
    description: string;
    href: string;
    icon: SearchCatalogIconKind;
  }> = [
    {
      label: messages.tabs.news,
      description: messages.catalog.news,
      href: "/news-list",
      icon: "news",
    },
    {
      label: messages.tabs.items,
      description: messages.catalog.items,
      href: "/item-list",
      icon: "items",
    },
    {
      label: messages.tabs.sites,
      description: messages.catalog.sites,
      href: "/site-list",
      icon: "sites",
    },
    {
      label: messages.tabs.brands,
      description: messages.catalog.brands,
      href: "/brand-list",
      icon: "brands",
    },
    {
      label: messages.tabs.events,
      description: messages.catalog.events,
      href: "/event-list",
      icon: "events",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="sm-hero px-6 py-8 sm:px-10 sm:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="sm-eyebrow-pill">{messages.heroEyebrow}</p>
          <h1 className="mt-4 text-3xl font-bold tracking-[-0.025em] text-[var(--sm-text)] sm:text-4xl">
            {messages.title}
          </h1>
          <p className="mt-3 text-base leading-7 text-[var(--sm-text-secondary)]">
            {messages.intro}
          </p>

          <div className="mt-7 text-left">
            <SearchHeroForm
              placeholder={messages.inputPlaceholder}
              submitLabel={messages.submit}
              minimumLength={minimumLength}
              shortHint={messages.signals.minimum.replace(
                "{minimum}",
                String(minimumLength),
              )}
              locale={locale}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {[
              messages.signals.minimum.replace("{minimum}", String(minimumLength)),
              messages.signals.live,
              messages.signals.scope,
            ].map((signal) => (
              <span
                key={signal}
                className="rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1 text-xs font-medium text-[var(--sm-text-secondary)]"
              >
                {signal}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="sm-card p-6 sm:p-7">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {messages.catalogEyebrow}
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--sm-text)]">
              {messages.catalogTitle}
            </h2>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {catalogGroups.map((group) => (
            <Link
              key={group.label}
              href={group.href}
              data-nav-link="true"
              className="group flex flex-col rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)] hover:shadow-[var(--sm-shadow-hover)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-link)] transition group-hover:border-[var(--sm-brand-300)] group-hover:bg-[var(--sm-surface-tint)]">
                <SearchCatalogIcon kind={group.icon} />
              </span>
              <p className="mt-4 text-sm font-bold text-[var(--sm-text)] group-hover:text-[var(--sm-link)]">
                {group.label} →
              </p>
              <p className="mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
                {group.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function SearchResultsHeader({
  decodedKeyword,
  activeTab,
  counts,
  newsSort,
  includeCrawled,
  minimumLength,
  locale,
}: {
  decodedKeyword: string;
  activeTab: SearchTab;
  counts: SearchCountsBundle;
  newsSort: "" | "created_at";
  includeCrawled: boolean;
  minimumLength: number;
  locale: SupportedLocale;
}) {
  const messages = getAppMessages(locale).search;
  const totalCount = sumSearchCounts(counts);

  const tabs: Array<{ label: string; value: SearchTab; count: number }> = [
    { label: messages.tabs.all, value: "all", count: totalCount },
    { label: messages.tabs.brands, value: "brands", count: counts.brands },
    { label: messages.tabs.items, value: "items", count: counts.items },
    { label: messages.tabs.sites, value: "sites", count: counts.sites },
    { label: messages.tabs.events, value: "events", count: counts.events },
    { label: messages.tabs.news, value: "news", count: counts.news },
  ];

  return (
    <div className="sm-card p-5 sm:p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]">
            <Image
              src="/assets/theme-mouse/favicon.png"
              alt="StingyMouse"
              width={22}
              height={22}
              className="h-5 w-5 object-contain"
            />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
              {messages.resultsEyebrow}
            </p>
            <p className="mt-0.5 text-sm text-[var(--sm-text-secondary)]">
              {messages.resultsDescription}
            </p>
          </div>
        </div>

        <div className="w-full lg:max-w-md">
          <SearchHeroForm
            key={`${decodedKeyword}:${activeTab}`}
            initialKeyword={decodedKeyword}
            activeTab={activeTab}
            placeholder={messages.inputPlaceholder}
            submitLabel={messages.submit}
            minimumLength={minimumLength}
            shortHint={messages.signals.minimum.replace(
              "{minimum}",
              String(minimumLength),
            )}
            locale={locale}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--sm-border-subtle)] pt-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <Link
              key={tab.value}
              href={buildTabHref(decodedKeyword, tab.value, {
                ...(tab.value === "news" && newsSort ? { sort: newsSort } : {}),
                ...((tab.value === "news" || tab.value === "all") && includeCrawled
                  ? { includeCrawled: "1" }
                  : {}),
              })}
              aria-current={isActive ? "page" : undefined}
              className={[
                "inline-flex items-center gap-2 rounded-[var(--sm-radius-md)] border px-3.5 py-2 text-sm font-semibold transition",
                isActive
                  ? "border-[var(--sm-primary)] bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]"
                  : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
              ].join(" ")}
            >
              <span>{tab.label}</span>
              <span
                className={[
                  "sm-numeral rounded-[var(--sm-radius-xs)] px-1.5 py-0.5 text-xs font-semibold",
                  isActive
                    ? "bg-[#0c2f31]/25 text-[var(--sm-primary-contrast)] dark:bg-white/30 dark:text-[var(--sm-primary-contrast)]"
                    : "bg-[var(--sm-surface)] text-[var(--sm-text-muted)]",
                ].join(" ")}
              >
                {tab.count.toLocaleString()}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Pagination({
  keyword,
  tab,
  bundle,
  pageSize,
  sort,
  includeCrawled,
  locale,
}: {
  keyword: string;
  tab: Exclude<SearchTab, "all">;
  bundle: SearchResultsBundle | null;
  pageSize: number;
  sort?: string;
  includeCrawled?: boolean;
  locale: SupportedLocale;
}) {
  const messages = getAppMessages(locale).search;
  if (!bundle) {
    return null;
  }

  const totalPages =
    bundle.totalCount && bundle.totalCount > 0
      ? Math.max(Math.ceil(bundle.totalCount / pageSize), 1)
      : null;
  const previousHref =
    bundle.page > 1
      ? buildLegacySearchResultsPath(keyword, tab, {
          page: bundle.page - 1,
          sort,
          includeCrawled,
        })
      : null;
  const nextHref =
    totalPages !== null
      ? bundle.page < totalPages
        ? buildLegacySearchResultsPath(keyword, tab, {
            page: bundle.page + 1,
            sort,
            includeCrawled,
          })
        : null
      : bundle.items.length === pageSize
        ? buildLegacySearchResultsPath(keyword, tab, {
            page: bundle.page + 1,
            sort,
            includeCrawled,
          })
        : null;

  if (bundle.items.length === 0 && !previousHref && !nextHref) {
    return null;
  }

  return (
    <div className="sm-card px-5 py-4">
      <PaginationBar
        pageLabel={`${messages.page} ${bundle.page}${totalPages !== null ? ` ${messages.of} ${totalPages}` : ""}`}
        previousLabel={messages.previous}
        nextLabel={messages.next}
        previousHref={previousHref}
        nextHref={nextHref}
        currentPage={bundle.page}
        totalPages={totalPages}
        totalCount={bundle.totalCount}
        buildPageHref={(targetPage) =>
          buildLegacySearchResultsPath(keyword, tab, {
            page: targetPage,
            sort,
            includeCrawled,
          })
        }
        totalCountLabel={messages.results}
      />
    </div>
  );
}

export function SearchPage({
  keyword,
  activeTab,
  newsResults,
  itemResults,
  siteResults,
  brandResults,
  eventResults,
  counts,
  newsSort,
  includeCrawled,
  minimumLength,
  locale,
}: SearchPageProps) {
  const messages = getAppMessages(locale).search;
  const decodedKeyword = keyword.trim();

  if (decodedKeyword.length < minimumLength) {
    return <SearchLanding minimumLength={minimumLength} locale={locale} />;
  }

  const totalMatches = sumSearchCounts(counts);

  const buildRowsForTab = (): {
    rows: SearchTableRow[];
    emptyMessage: string;
    activeBundle: SearchResultsBundle | null;
    pageSize: number;
    categoryFooters: Array<{ key: string; label: string; href: string }>;
  } => {
    if (activeTab === "all") {
      const groupedSpecs: Array<{
        kind: SearchEntityKind;
        tab: Exclude<SearchTab, "all">;
        label: string;
        bundle: SearchResultsBundle | null;
        count: number;
      }> = [
        {
          kind: "brand",
          tab: "brands",
          label: messages.tabs.brands,
          bundle: brandResults,
          count: counts.brands,
        },
        {
          kind: "item",
          tab: "items",
          label: messages.tabs.items,
          bundle: itemResults,
          count: counts.items,
        },
        {
          kind: "site",
          tab: "sites",
          label: messages.tabs.sites,
          bundle: siteResults,
          count: counts.sites,
        },
        {
          kind: "event",
          tab: "events",
          label: messages.tabs.events,
          bundle: eventResults,
          count: counts.events,
        },
        {
          kind: "news",
          tab: "news",
          label: messages.tabs.news,
          bundle: newsResults,
          count: counts.news,
        },
      ];

      const combinedRows: SearchTableRow[] = [];
      const categoryFooters: Array<{ key: string; label: string; href: string }> = [];

      for (const spec of groupedSpecs) {
        const normalized = normalizeSearchTableRows(
          spec.kind,
          spec.bundle?.items ?? [],
          locale,
          messages,
        );
        combinedRows.push(...normalized);

        if (spec.count > normalized.length) {
          categoryFooters.push({
            key: spec.tab,
            label: messages.table.viewAllCategory
              .replace("{count}", spec.count.toLocaleString())
              .replace("{category}", spec.label),
            href: buildTabHref(decodedKeyword, spec.tab, {
              ...(spec.tab === "news" && includeCrawled ? { includeCrawled: "1" } : {}),
            }),
          });
        }
      }

      return {
        rows: combinedRows,
        emptyMessage: messages.noMatchingAny,
        activeBundle: null,
        pageSize: 30,
        categoryFooters,
      };
    }

    const tabConfig: Record<
      Exclude<SearchTab, "all">,
      {
        kind: SearchEntityKind;
        bundle: SearchResultsBundle | null;
        pageSize: number;
        emptyMessage: string;
      }
    > = {
      news: {
        kind: "news",
        bundle: newsResults,
        pageSize: entityListConfig.news.pageSize,
        emptyMessage: messages.noMatchingNews,
      },
      items: {
        kind: "item",
        bundle: itemResults,
        pageSize: entityListConfig.item.pageSize,
        emptyMessage: messages.noMatchingItems,
      },
      sites: {
        kind: "site",
        bundle: siteResults,
        pageSize: entityListConfig.site.pageSize,
        emptyMessage: messages.noMatchingSites,
      },
      brands: {
        kind: "brand",
        bundle: brandResults,
        pageSize: entityListConfig.brand.pageSize,
        emptyMessage: messages.noMatchingBrands,
      },
      events: {
        kind: "event",
        bundle: eventResults,
        pageSize: SEARCH_EVENT_PAGE_SIZE,
        emptyMessage: messages.noMatchingEvents,
      },
    };

    const current = tabConfig[activeTab];
    return {
      rows: normalizeSearchTableRows(
        current.kind,
        current.bundle?.items ?? [],
        locale,
        messages,
      ),
      emptyMessage: current.emptyMessage,
      activeBundle: current.bundle,
      pageSize: current.pageSize,
      categoryFooters: [],
    };
  };

  const { rows, emptyMessage, activeBundle, pageSize, categoryFooters } =
    buildRowsForTab();

  const totalForCurrentView =
    activeTab === "all"
      ? Math.max(totalMatches, rows.length)
      : Math.max(activeBundle?.totalCount ?? counts[activeTab], rows.length);

  const tableToolbar =
    activeTab === "news" ? (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs font-medium text-[var(--sm-text-secondary)]">
          {messages.table.showingOf
            .replace("{shown}", rows.length.toLocaleString())
            .replace("{total}", totalForCurrentView.toLocaleString())}{" "}
          {messages.results}
        </p>
        <NewsListControls
          sortOptions={[
            {
              label: messages.bestMatch,
              href: buildLegacySearchResultsPath(decodedKeyword, "news", {
                page: 1,
                includeCrawled,
              }),
              active: newsSort === "",
            },
            {
              label: messages.recency,
              href: buildLegacySearchResultsPath(decodedKeyword, "news", {
                page: 1,
                sort: "created_at",
                includeCrawled,
              }),
              active: newsSort === "created_at",
            },
          ]}
          groupLabel={messages.sortBy}
          updatesLabel={messages.updates}
          onLabel={messages.on}
          offLabel={messages.off}
          toggleHref={buildLegacySearchResultsPath(decodedKeyword, "news", {
            page: 1,
            sort: newsSort,
            includeCrawled: !includeCrawled,
          })}
          includeCrawled={includeCrawled}
        />
      </div>
    ) : rows.length > 0 ? (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--sm-text-secondary)]">
          {messages.table.showingOf
            .replace("{shown}", rows.length.toLocaleString())
            .replace("{total}", totalForCurrentView.toLocaleString())}{" "}
          {messages.results}
        </p>
      </div>
    ) : null;

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <SearchPreferenceSync includeCrawled={includeCrawled} />
      </Suspense>

      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.resultsTitle.replace("{keyword}", decodedKeyword)}
        description={`${totalMatches.toLocaleString()} ${messages.results} · ${messages.tabs.brands} (${counts.brands}) · ${messages.tabs.items} (${counts.items}) · ${messages.tabs.sites} (${counts.sites}) · ${messages.tabs.events} (${counts.events}) · ${messages.tabs.news} (${counts.news})`}
      />

      <SearchResultsHeader
        decodedKeyword={decodedKeyword}
        activeTab={activeTab}
        counts={counts}
        newsSort={newsSort}
        includeCrawled={includeCrawled}
        minimumLength={minimumLength}
        locale={locale}
      />

      {rows.length > 0 ? (
        <SearchResultsTable
          rows={rows}
          keyword={decodedKeyword}
          messages={messages}
          toolbar={tableToolbar}
          categoryFooters={categoryFooters}
        />
      ) : (
        <EmptyStateCard>{emptyMessage}</EmptyStateCard>
      )}

      {activeTab !== "all" ? (
        <Pagination
          keyword={decodedKeyword}
          tab={activeTab}
          bundle={activeBundle}
          pageSize={pageSize}
          sort={activeTab === "news" ? newsSort : undefined}
          includeCrawled={activeTab === "news" ? includeCrawled : undefined}
          locale={locale}
        />
      ) : null}
    </div>
  );
}
