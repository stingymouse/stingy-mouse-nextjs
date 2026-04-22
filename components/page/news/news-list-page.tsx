/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { FilterSortPopover } from "@/components/page/shared/filter-sort-popover";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  hasBackendOrigin,
  LegacyEntity,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

type NewsListPageProps = {
  items: LegacyEntity[];
  page: number;
  sort: string;
  totalCount: number | null;
  includeCrawled: boolean;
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

function formatRelativeDate(value: string | null, locale: SupportedLocale) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat(locale === "zh-Hant" ? "zh-TW" : "en", { numeric: "auto" });

  if (absDays >= 365) {
    return formatter.format(Math.round(diffDays / 365), "year");
  }
  if (absDays >= 30) {
    return formatter.format(Math.round(diffDays / 30), "month");
  }
  if (absDays >= 7) {
    return formatter.format(Math.round(diffDays / 7), "week");
  }

  return formatter.format(diffDays, "day");
}

function buildHref(path: string, includeCrawled: boolean) {
  return includeCrawled ? `${path}?includeCrawled=1` : path;
}

function readAverageRating(entity: LegacyEntity) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_avg" in entity.rating &&
    typeof entity.rating._avg === "object" &&
    entity.rating._avg &&
    "rating" in entity.rating._avg &&
    typeof entity.rating._avg.rating === "number"
  ) {
    return entity.rating._avg.rating / 2;
  }

  return null;
}

function readRatingCount(entity: LegacyEntity) {
  if (
    typeof entity.rating === "object" &&
    entity.rating &&
    "_count" in entity.rating &&
    typeof entity.rating._count === "number"
  ) {
    return entity.rating._count;
  }

  return null;
}

export function NewsListPage({
  items,
  page,
  sort,
  totalCount,
  includeCrawled,
  locale,
}: NewsListPageProps) {
  const config = entityListConfig.news;
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const searchMessages = appMessages.search;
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
    label: option.label,
    href: buildHref(buildLegacyListPath(config.basePath, 1, option.value), includeCrawled),
    active: option.value === activeSort.value,
  }));

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={searchMessages.tabs.news}
        title={locale === "zh-Hant" ? "最新優惠、降價與價格更新" : "Latest deals, drops, and price updates"}
        subtitle={
          !hasBackendOrigin() ? (
            <p className="text-sm text-slate-500">
              {locale === "zh-Hant" ? "後端尚未設定" : "backend not configured"}
            </p>
          ) : undefined
        }
        aside={
          <FilterSortPopover
            options={sortOptions}
            buttonLabel={listingMessages.filterSortButton}
            groupLabel={appMessages.filterSort.sort}
            extra={
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {searchMessages.updates}
                </p>
                <Link
                  href={buildHref(
                    buildLegacyListPath(config.basePath, 1, sort),
                    !includeCrawled,
                  )}
                  className="mt-3 inline-flex h-10 items-center gap-3 text-sm text-slate-700 transition hover:text-slate-900"
                >
                  <span
                    aria-hidden="true"
                    className={[
                      "relative inline-flex h-7 w-12 items-center rounded-full transition",
                      includeCrawled ? "bg-[#0f3f47]" : "bg-slate-300",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "absolute left-1 h-5 w-5 rounded-full bg-white transition-transform",
                        includeCrawled ? "translate-x-5" : "translate-x-0",
                      ].join(" ")}
                    />
                  </span>
                  <span>{includeCrawled ? searchMessages.on : searchMessages.off}</span>
                </Link>
              </>
            }
          />
        }
        compact
      />

      <div className="border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {items.length === 0 ? (
          <div className="py-12 text-center text-sm leading-7 text-slate-600">
            {searchMessages.noMatchingNews}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const id = resolveEntityId(item);
              const siteId =
                typeof item.Site === "object" && item.Site
                  ? resolveEntityId(item.Site as LegacyEntity, "")
                  : "";
              const itemId =
                typeof item.Item === "object" && item.Item
                  ? resolveEntityId(item.Item as LegacyEntity, "")
                  : "";
              const image =
                Array.isArray(item.media) && typeof item.media[0] === "string"
                  ? item.media[0]
                  : null;
              const title = typeof item.title === "string" ? item.title : "News";
              const siteName =
                typeof item.Site === "object" &&
                item.Site &&
                "name" in item.Site &&
                typeof item.Site.name === "string"
                  ? item.Site.name
                  : null;
              const itemName =
                typeof item.Item === "object" &&
                item.Item &&
                "name" in item.Item &&
                typeof item.Item.name === "string"
                  ? item.Item.name
                  : null;
              const price = formatPrice(item.price, locale);
              const shipping = formatPrice(item.shipping, locale);
              const averageRating = readAverageRating(item);
              const ratingCount = readRatingCount(item);
              const created = formatRelativeDate(
                typeof item.created_at === "string" ? item.created_at : null,
                locale,
              );
              const popularity =
                ratingCount === null &&
                (typeof item.count === "string" || typeof item.count === "number")
                  ? `${item.count} ${locale === "zh-Hant" ? "次瀏覽" : "views"}`
                  : null;

              return (
                <article
                  key={id}
                  className="group relative grid gap-4 py-3 transition hover:bg-[#fbffff] lg:grid-cols-[7.5rem_1fr_auto]"
                >
                  <Link
                    href={`/news-detail/${encodeURIComponent(id)}`}
                    aria-label={`Open ${title}`}
                    className="absolute inset-0 z-10"
                  />

                  <div className="relative h-20 overflow-hidden border border-slate-100 bg-slate-50">
                    {image ? (
                      <img
                        src={image}
                        alt={title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-slate-400">
                        {searchMessages.noImage}
                      </div>
                    )}
                  </div>

                  <div className="relative min-w-0">
                    <h2 className="text-base font-semibold leading-6 text-slate-900">
                      {title}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[0.8125rem] text-slate-600">
                      {created ? <span>{created}</span> : null}
                      {siteName ? (
                        siteId ? (
                          <Link
                            href={`/site-detail/${encodeURIComponent(siteId)}`}
                            className="relative z-20 transition hover:text-[#007c83]"
                            style={{ cursor: "alias" }}
                          >
                            {siteName}
                          </Link>
                        ) : (
                          <span>{siteName}</span>
                        )
                      ) : null}
                      {itemName ? (
                        itemId ? (
                          <Link
                            href={`/item-detail/${encodeURIComponent(itemId)}`}
                            className="relative z-20 transition hover:text-[#007c83]"
                            style={{ cursor: "alias" }}
                          >
                            {itemName}
                          </Link>
                        ) : (
                          <span>{itemName}</span>
                        )
                      ) : null}
                      {ratingCount !== null ? (
                        <MouseRatingDisplay
                          value={averageRating}
                          count={ratingCount}
                          simple
                          className="text-[0.8125rem]"
                        />
                      ) : popularity ? (
                        <span>{popularity}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="relative flex flex-col items-start gap-1 text-sm lg:items-end">
                    {price ? (
                      <span className="font-semibold text-slate-900">{price}</span>
                    ) : null}
                    {shipping ? (
                      <span className="text-slate-500">{searchMessages.shipping} {shipping}</span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {listingMessages.page} {page}
            {totalPages !== null ? ` ${listingMessages.of} ${totalPages}` : ""}
          </p>
          <div className="flex gap-3">
            {previousPath ? (
              <Link
                href={buildHref(previousPath, includeCrawled)}
                className="border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
              >
                {listingMessages.previous}
              </Link>
            ) : null}
            {nextPath ? (
              <Link
                href={buildHref(nextPath, includeCrawled)}
                className="border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
              >
                {listingMessages.next}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
