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
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImage } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { buildLegacySearchPath, buildLegacySearchResultsPath } from "@/lib/legacy-route";
import {
  EntityRecord,
  SearchCountsBundle,
  SearchResultsBundle,
  entityListConfig,
  formatDateLabel,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SearchPageProps = {
  keyword: string;
  activeTab: "news" | "items" | "sites" | "brands";
  newsResults: SearchResultsBundle | null;
  itemResults: SearchResultsBundle | null;
  siteResults: SearchResultsBundle | null;
  brandResults: SearchResultsBundle | null;
  counts: SearchCountsBundle;
  newsSort: "" | "created_at";
  includeCrawled: boolean;
  minimumLength: number;
  locale: SupportedLocale;
};

function formatPrice(value: unknown, locale: SupportedLocale) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function buildTabHref(keyword: string, tab: string, extras?: Record<string, string>) {
  const base = buildLegacySearchPath(keyword, tab);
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

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
  activeTab: "news" | "items" | "sites" | "brands";
  counts: SearchCountsBundle;
  newsSort: "" | "created_at";
  includeCrawled: boolean;
  minimumLength: number;
  locale: SupportedLocale;
}) {
  const messages = getAppMessages(locale).search;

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
            key={decodedKeyword}
            initialKeyword={decodedKeyword}
            activeTab={activeTab}
            placeholder={messages.inputPlaceholder}
            submitLabel={messages.submit}
            minimumLength={minimumLength}
            shortHint={messages.signals.minimum.replace(
              "{minimum}",
              String(minimumLength),
            )}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--sm-border-subtle)] pt-4">
        {[
          { label: messages.tabs.news, value: "news", count: counts.news },
          { label: messages.tabs.items, value: "items", count: counts.items },
          { label: messages.tabs.sites, value: "sites", count: counts.sites },
          { label: messages.tabs.brands, value: "brands", count: counts.brands },
        ].map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <Link
              key={tab.value}
              href={buildTabHref(decodedKeyword, tab.value, {
                ...(tab.value === "news" && newsSort ? { sort: newsSort } : {}),
                ...(tab.value === "news" && includeCrawled ? { includeCrawled: "1" } : {}),
              })}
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
                  "sm-numeral rounded-[var(--sm-radius-xs)] px-1.5 py-0.5 text-xs",
                  isActive
                    ? "bg-white/20 text-current"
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
  tab: string;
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
    />
  );
}

function renderNewsResults(
  keyword: string,
  bundle: SearchResultsBundle | null,
  sort: "" | "created_at",
  includeCrawled: boolean,
  locale: SupportedLocale,
) {
  const messages = getAppMessages(locale).search;
  const appMessages = getAppMessages(locale);
  const items = bundle?.items ?? [];
  const currentPage = bundle?.page ?? 1;
  const sortOptions = [
    { label: messages.bestMatch, value: "" },
    { label: messages.recency, value: "created_at" },
  ].map((option) => ({
    label: option.label,
    href: buildLegacySearchResultsPath(keyword, "news", {
      page: 1,
      sort: option.value,
      includeCrawled,
    }),
    active: option.value === sort,
  }));

  return (
    <div className="sm-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-[var(--sm-border)] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full max-w-2xl">
          <NewsListControls
            sortOptions={sortOptions}
            groupLabel={appMessages.filterSort.sort}
            updatesLabel={messages.updates}
            onLabel={messages.on}
            offLabel={messages.off}
            includeCrawled={includeCrawled}
            toggleHref={buildLegacySearchResultsPath(keyword, "news", {
              page: currentPage,
              sort,
              includeCrawled: !includeCrawled,
            })}
          />
        </div>
        <p className="sm-numeral text-sm text-[var(--sm-text-muted)]">
          {bundle?.totalCount?.toLocaleString() ?? items.length.toLocaleString()} {messages.results}
        </p>
      </div>

      {items.length ? (
        <div className="divide-y divide-[var(--sm-border-subtle)]">
          {items.map((item) => {
            const id = resolveEntityId(item);
            const image = resolveEntityImage(item);
            const title = resolveEntityTitle(item, "News");
            const siteName =
              typeof item.Site === "object" && item.Site ? resolveEntityTitle(item.Site as EntityRecord, "Site") : null;
            const itemName =
              typeof item.Item === "object" && item.Item ? resolveEntityTitle(item.Item as EntityRecord, "Item") : null;
            const created = formatDateLabel(typeof item.created_at === "string" ? item.created_at : null);
            const price = formatPrice(item.price, locale);
            const shipping = formatPrice(item.shipping, locale);

            return (
              <Link
                key={id}
                href={`/news-detail/${encodeURIComponent(id)}`}
                className="grid gap-4 rounded-[var(--sm-radius-md)] px-2 py-4 transition hover:bg-[var(--sm-surface-subtle)] lg:grid-cols-[8rem_1fr_auto]"
              >
                <div className="h-24 overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]">
                  {image ? (
                    <EntityImage
                      src={image}
                      alt={title}
                      width={288}
                      height={224}
                      sizes="(max-width: 1024px) 100vw, 8rem"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                      {messages.noImage}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="text-base font-semibold leading-6 text-[var(--sm-text)]">{title}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--sm-text-muted)]">
                    {siteName ? <span className="font-medium text-[var(--sm-link)]">{siteName}</span> : null}
                    {itemName ? <span>{itemName}</span> : null}
                    {created ? <span>{created}</span> : null}
                  </div>
                </div>

                <div className="sm-numeral flex flex-col items-start gap-1 text-sm lg:items-end">
                  {price ? <span className="font-bold text-[var(--sm-text)]">{price}</span> : null}
                  {shipping ? <span className="text-xs text-[var(--sm-text-muted)]">{messages.shipping} {shipping}</span> : null}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-5">
          <EmptyStateCard>{messages.noMatchingNews}</EmptyStateCard>
        </div>
      )}

      <Pagination
        keyword={keyword}
        tab="news"
        bundle={bundle}
        pageSize={10}
        sort={sort}
        includeCrawled={includeCrawled}
        locale={locale}
      />
    </div>
  );
}

function renderGridResults(
  keyword: string,
  tab: "items" | "sites" | "brands",
  bundle: SearchResultsBundle | null,
  emptyText: string,
  detailBase: string,
  locale: SupportedLocale,
) {
  const messages = getAppMessages(locale).search;
  const items = bundle?.items ?? [];

  return (
    <div className="sm-card p-5 sm:p-6">
      {items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {items.map((item, index) => {
            const id = resolveEntityId(item, `${tab}-${index + 1}`);
            const title = resolveEntityTitle(item, `${tab} ${index + 1}`);
            const image = resolveEntityImage(item);

            return (
              <Link
                key={id}
                href={`${detailBase}/${encodeURIComponent(id)}`}
                className="group overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] transition duration-200 hover:-translate-y-0.5 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]"
              >
                <div className="flex aspect-[1.15/1] items-center justify-center bg-[var(--sm-surface-tint)] p-6">
                  {image ? (
                    <EntityImage
                      src={image}
                      alt={title}
                      width={420}
                      height={365}
                      sizes="(max-width: 640px) 100vw, (max-width: 1536px) 50vw, 25vw"
                      className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="text-center">
                      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--sm-link)]">
                        {messages.stingyMouse}
                      </p>
                      <p className="mt-2 text-base font-semibold text-[var(--sm-text)]">{title}</p>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h2 className="text-base font-semibold text-[var(--sm-text)]">{title}</h2>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyStateCard>{emptyText}</EmptyStateCard>
      )}

      <Pagination
        keyword={keyword}
        tab={tab}
        bundle={bundle}
        pageSize={entityListConfig.item.pageSize}
        locale={locale}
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
  counts,
  newsSort,
  includeCrawled,
  minimumLength,
  locale,
}: SearchPageProps) {
  const messages = getAppMessages(locale).search;
  const decodedKeyword = (keyword || "").trim();

  if (!decodedKeyword || decodedKeyword.length < minimumLength) {
    return (
      <section className="space-y-6">
        <SearchLanding minimumLength={minimumLength} locale={locale} />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <Suspense fallback={null}>
        <SearchPreferenceSync includeCrawled={includeCrawled} />
      </Suspense>
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.resultsTitle.replace("{keyword}", decodedKeyword)}
        description={messages.resultsDescription}
        compact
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

      {activeTab === "news"
        ? renderNewsResults(decodedKeyword, newsResults, newsSort, includeCrawled, locale)
        : activeTab === "items"
          ? renderGridResults(decodedKeyword, "items", itemResults, messages.noMatchingItems, "/item-detail", locale)
          : activeTab === "sites"
            ? renderGridResults(decodedKeyword, "sites", siteResults, messages.noMatchingSites, "/site-detail", locale)
            : renderGridResults(decodedKeyword, "brands", brandResults, messages.noMatchingBrands, "/brand-detail", locale)}
    </section>
  );
}
