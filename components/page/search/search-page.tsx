import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { SearchHeroForm, SearchPreferenceSync } from "@/components/page/search/search-client";
import { EntityImage } from "@/components/page/shared/entity-image";
import { PageIntro } from "@/components/page/shared/page-intro";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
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

  return new Intl.NumberFormat(locale === "zh-Hant" ? "zh-TW" : "en-US", {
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
  const isZh = locale === "zh-Hant";
  const catalogGroups = [
    {
      label: messages.tabs.news,
      description: messages.catalog.news,
      href: "/news-list",
    },
    {
      label: messages.tabs.items,
      description: messages.catalog.items,
      href: "/item-list",
    },
    {
      label: messages.tabs.sites,
      description: messages.catalog.sites,
      href: "/site-list",
    },
    {
      label: messages.tabs.brands,
      description: messages.catalog.brands,
      href: "/brand-list",
    },
  ];

  return (
    <div className="rounded-[2rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#f6ffff,#ffffff_48%,#f4fbfb)] p-6 shadow-[0_24px_60px_rgba(15,23,42,0.08)] sm:p-8">
      <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_14rem_minmax(0,1fr)] xl:items-center">
        <div className="rounded-[1.6rem] border border-[#cfe9e9] bg-white/90 p-6 shadow-[0_16px_40px_rgba(0,179,179,0.08)]">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#007c83]">
            {messages.heroEyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            {messages.heroTitle}
          </h2>
          <p className="mt-4 text-base leading-8 text-slate-600">
            {messages.intro}
          </p>

          <div className="mt-6">
            <SearchHeroForm
              placeholder={
                isZh
                  ? "搜尋優惠、商品、商家或品牌…"
                  : "Search deals, items, stores, or brands…"
              }
              submitLabel={isZh ? "搜尋" : "Search"}
              minimumLength={minimumLength}
              shortHint={messages.signals.minimum.replace(
                "{minimum}",
                String(minimumLength),
              )}
            />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              messages.signals.minimum.replace("{minimum}", String(minimumLength)),
              messages.signals.live,
              messages.signals.scope,
            ].map((signal) => (
              <div
                key={signal}
                className="rounded-[1.1rem] border border-[#dceff0] bg-[#f8fdfd] px-4 py-4 text-sm leading-6 text-slate-600"
              >
                {signal}
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-center py-3 xl:py-0">
          <div className="absolute h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(0,179,179,0.2),rgba(0,179,179,0.03)_42%,rgba(0,179,179,0))]" />
          <div className="absolute h-32 w-32 rounded-full border border-[#d6f1f0] bg-white/50 blur-sm" />
          <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-[#bfe8e6] bg-white shadow-[0_24px_60px_rgba(0,179,179,0.2)]">
            <Image
              src="/assets/theme-mouse/logo.svg"
              alt="StingyMouse"
              width={128}
              height={92}
              className="h-24 w-24 object-contain sm:h-28 sm:w-28"
              priority
            />
          </div>
        </div>

        <div className="rounded-[1.6rem] border border-[#d7ecec] bg-[linear-gradient(180deg,#ffffff,#f8fdfd)] p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            {messages.catalogEyebrow}
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-slate-900">
            {messages.catalogTitle}
          </h2>
          <div className="mt-6 grid gap-3">
            {catalogGroups.map((group) => (
              <Link
                key={group.label}
                href={group.href}
                data-nav-link="true"
                className="block rounded-[1.15rem] border border-slate-100 bg-white px-4 py-4 transition hover:border-[#9adede] hover:bg-[#fbffff]"
              >
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#007c83]">
                  {group.label}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{group.description}</p>
              </Link>
            ))}
          </div>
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
  locale,
}: {
  decodedKeyword: string;
  activeTab: "news" | "items" | "sites" | "brands";
  counts: SearchCountsBundle;
  newsSort: "" | "created_at";
  includeCrawled: boolean;
  locale: SupportedLocale;
}) {
  const messages = getAppMessages(locale).search;
  const isZh = locale === "zh-Hant";

  return (
    <div className="rounded-[2rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#f8ffff,#ffffff_52%,#f3fbfb)] p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#c9e8e7] bg-white shadow-[0_12px_30px_rgba(0,179,179,0.12)]">
            <Image
              src="/assets/theme-mouse/favicon.png"
              alt="StingyMouse"
              width={28}
              height={28}
              className="h-7 w-7 object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
              {messages.resultsEyebrow}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {messages.resultsDescription}
            </p>
          </div>
        </div>

        <div className="w-full lg:max-w-md">
          <SearchHeroForm
            key={decodedKeyword}
            initialKeyword={decodedKeyword}
            activeTab={activeTab}
            placeholder={
              isZh
                ? "搜尋優惠、商品、商家或品牌…"
                : "Search deals, items, stores, or brands…"
            }
            submitLabel={isZh ? "搜尋" : "Search"}
            minimumLength={3}
            shortHint={messages.signals.minimum.replace("{minimum}", "3")}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {[
          { label: messages.tabs.news, value: "news", count: counts.news },
          { label: messages.tabs.items, value: "items", count: counts.items },
          { label: messages.tabs.sites, value: "sites", count: counts.sites },
          { label: messages.tabs.brands, value: "brands", count: counts.brands },
        ].map((tab) => (
          <Link
            key={tab.value}
            href={buildTabHref(decodedKeyword, tab.value, {
              ...(tab.value === "news" && newsSort ? { sort: newsSort } : {}),
              ...(tab.value === "news" && includeCrawled ? { includeCrawled: "1" } : {}),
            })}
            className={[
              "rounded-full border px-4 py-2 text-sm font-medium transition",
              activeTab === tab.value
                ? "border-[#00b3b3] bg-[#00b3b3] text-white shadow-[0_10px_24px_rgba(0,179,179,0.2)]"
                : "border-slate-200 bg-white text-slate-700 hover:border-[#9adede] hover:text-slate-900",
            ].join(" ")}
          >
            {tab.label} ({tab.count.toLocaleString()})
          </Link>
        ))}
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
    <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-center lg:justify-between">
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
        <p className="text-sm text-slate-500">
          {bundle?.totalCount?.toLocaleString() ?? items.length.toLocaleString()} {messages.results}
        </p>
      </div>

      {items.length ? (
        <div className="divide-y divide-slate-100">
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
                className="grid gap-5 py-5 transition hover:bg-[#fbffff] lg:grid-cols-[9rem_1fr_auto]"
              >
                <div className="h-28 overflow-hidden border border-slate-100 bg-slate-50">
                  {image ? (
                    <EntityImage
                      src={image}
                      alt={title}
                      width={288}
                      height={224}
                      sizes="(max-width: 1024px) 100vw, 9rem"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-slate-400">
                      {messages.noImage}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg font-semibold leading-7 text-slate-900">{title}</h2>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600">
                    {siteName ? <span>{siteName}</span> : null}
                    {itemName ? <span>{itemName}</span> : null}
                    {created ? <span>{created}</span> : null}
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 text-sm lg:items-end">
                  {price ? <span className="font-semibold text-slate-900">{price}</span> : null}
                  {shipping ? <span className="text-slate-500">{messages.shipping} {shipping}</span> : null}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-sm leading-7 text-slate-600">
          {messages.noMatchingNews}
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
    <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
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
                className="group overflow-hidden border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:-translate-y-1 hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
              >
                <div className="flex aspect-[1.15/1] items-center justify-center bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)] p-6">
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
                      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#007c83]">
                        {messages.stingyMouse}
                      </p>
                      <p className="mt-3 text-lg font-semibold text-slate-900">{title}</p>
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="py-12 text-center text-sm leading-7 text-slate-600">{emptyText}</div>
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
      <section className="space-y-8">
        <PageIntro
          eyebrow={messages.eyebrow}
          title={messages.title}
          description={messages.description.replace("{minimum}", String(minimumLength))}
        />
        <SearchLanding minimumLength={minimumLength} locale={locale} />
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <Suspense fallback={null}>
        <SearchPreferenceSync includeCrawled={includeCrawled} />
      </Suspense>
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.resultsTitle.replace("{keyword}", decodedKeyword)}
        description={messages.resultsDescription}
      />
      <SearchResultsHeader
        decodedKeyword={decodedKeyword}
        activeTab={activeTab}
        counts={counts}
        newsSort={newsSort}
        includeCrawled={includeCrawled}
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
