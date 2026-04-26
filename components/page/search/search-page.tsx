/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacySearchPath } from "@/lib/legacy-route";
import {
  EntityRecord,
  SearchCountsBundle,
  SearchResultsBundle,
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

function buildPagedHref(
  keyword: string,
  tab: string,
  page: number,
  options?: { sort?: string; includeCrawled?: boolean },
) {
  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (options?.sort) {
    params.set("sort", options.sort);
  }
  if (options?.includeCrawled) {
    params.set("includeCrawled", "1");
  }

  const query = params.toString();
  const base = buildLegacySearchPath(keyword, tab);
  return query ? `${base}?${query}` : base;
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
      ? buildPagedHref(keyword, tab, bundle.page - 1, { sort, includeCrawled })
      : null;
  const nextHref =
    totalPages !== null
      ? bundle.page < totalPages
        ? buildPagedHref(keyword, tab, bundle.page + 1, { sort, includeCrawled })
        : null
      : bundle.items.length === pageSize
        ? buildPagedHref(keyword, tab, bundle.page + 1, { sort, includeCrawled })
        : null;

  return (
    <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-500">
        {messages.page} {bundle.page}
        {totalPages !== null ? ` ${messages.of} ${totalPages}` : ""}
      </p>
      <div className="flex gap-3">
        {previousHref ? (
          <Link
            href={previousHref}
            className="border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
          >
            {messages.previous}
          </Link>
        ) : null}
        {nextHref ? (
          <Link
            href={nextHref}
            className="border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
          >
            {messages.next}
          </Link>
        ) : null}
      </div>
    </div>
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
  const items = bundle?.items ?? [];

  return (
    <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-3">
          {[
            { label: messages.bestMatch, value: "" },
            { label: messages.recency, value: "created_at" },
          ].map((option) => (
            <Link
              key={option.label}
              href={buildPagedHref(keyword, "news", 1, {
                sort: option.value,
                includeCrawled,
              })}
              className={[
                "border px-4 py-2 text-sm font-medium transition",
                option.value === sort
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              {messages.sortBy} {option.label}
            </Link>
          ))}

          <Link
            href={buildPagedHref(keyword, "news", 1, {
              sort,
              includeCrawled: !includeCrawled,
            })}
            className={[
              "border px-4 py-2 text-sm font-medium transition",
              includeCrawled
                ? "border-[#0f3f47] bg-[#0f3f47] text-white"
                : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
            ].join(" ")}
          >
            {messages.updates} {includeCrawled ? messages.on : messages.off}
          </Link>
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
                    <img src={image} alt={title} className="h-full w-full object-cover" />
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
                    <img
                      src={image}
                      alt={title}
                      className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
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
        pageSize={36}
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
  const decodedKeyword = decodeURIComponent(keyword || "");

  if (!decodedKeyword || decodedKeyword.length < minimumLength) {
    return (
      <section className="space-y-8">
        <PageIntro
          eyebrow={messages.eyebrow}
          title={messages.title}
          description={messages.description.replace("{minimum}", String(minimumLength))}
        />
        <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <p className="text-sm leading-7 text-slate-600">
            {messages.intro}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.resultsTitle.replace("{keyword}", decodedKeyword)}
        description={messages.resultsDescription}
      />

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <div className="flex flex-wrap gap-3">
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
                "border px-4 py-2 text-sm font-medium transition",
                activeTab === tab.value
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              {tab.label} ({tab.count.toLocaleString()})
            </Link>
          ))}
        </div>
      </div>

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
