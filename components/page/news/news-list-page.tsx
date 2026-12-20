"use client";

import Link from "next/link";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntityImage } from "@/components/page/shared/entity-image";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import { OccupationTags, useUserTypeNames } from "@/components/page/shared/occupation-tags";
import { PageIntro } from "@/components/page/shared/page-intro";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import { useAuth } from "@/components/providers/auth-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  hasBackendOrigin,
  EntityRecord,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

type NewsListPageProps = {
  items: EntityRecord[];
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

  return new Intl.NumberFormat(getIntlLocale(locale), {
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
  const formatter = new Intl.RelativeTimeFormat(getIntlLocale(locale), { numeric: "auto" });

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

function readAverageRating(entity: EntityRecord) {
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

function readRatingCount(entity: EntityRecord) {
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
  const newsDetailMessages = getNewsDetailMessages(locale);
  const auth = useAuth();
  const viewerType =
    typeof auth.profile?.type === "string" ? auth.profile.type : null;
  const userTypeNames = useUserTypeNames(
    items.some(
      (item) =>
        Array.isArray(item.buying_condition) &&
        item.buying_condition.length > 0,
    ),
  );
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
          ) : undefined
        }
        aside={
          <NewsListControls
            sortOptions={sortOptions}
            groupLabel={appMessages.filterSort.sort}
            updatesLabel={searchMessages.updates}
            onLabel={searchMessages.on}
            offLabel={searchMessages.off}
            includeCrawled={includeCrawled}
            toggleHref={buildHref(
              buildLegacyListPath(config.basePath, 1, sort),
              !includeCrawled,
            )}
          />
        }
        compact
      />

      <div className="sm-card p-5 sm:p-6">
        {items.length === 0 ? (
          <EmptyStateCard>{searchMessages.noMatchingNews}</EmptyStateCard>
        ) : (
          <div className="divide-y divide-[var(--sm-border-subtle)]">
            {items.map((item) => {
              const id = resolveEntityId(item);
              const siteId =
                typeof item.Site === "object" && item.Site
                  ? resolveEntityId(item.Site as EntityRecord, "")
                  : "";
              const itemId =
                typeof item.Item === "object" && item.Item
                  ? resolveEntityId(item.Item as EntityRecord, "")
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
                  ? `${item.count} ${searchMessages.views}`
                  : null;

              return (
                <article
                  key={id}
                  className="group relative grid gap-4 rounded-[var(--sm-radius-md)] px-2 py-3.5 transition hover:bg-[var(--sm-surface-subtle)] lg:grid-cols-[7.5rem_1fr_auto]"
                >
                  <Link
                    href={`/news-detail/${encodeURIComponent(id)}`}
                    aria-label={`Open ${title}`}
                    title={title}
                    className="absolute inset-0 z-10"
                  />

                  <div className="relative h-20 overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]">
                    <EntityImage
                      src={image}
                      alt={title}
                      fill
                      unoptimized
                      className="object-cover"
                      fallback={
                        <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                          {searchMessages.noImage}
                        </div>
                      }
                    />
                  </div>

                  <div className="relative min-w-0">
                    <h2 className="text-base font-semibold leading-6 text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)]">
                      <span
                        className="block overflow-hidden break-words"
                        style={{
                          display: "-webkit-box",
                          WebkitBoxOrient: "vertical",
                          WebkitLineClamp: 2,
                        }}
                      >
                        {title}
                      </span>
                    </h2>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--sm-text-muted)]">
                      {created ? <span>{created}</span> : null}
                      {siteName ? (
                        siteId ? (
                          <Link
                            href={`/site-detail/${encodeURIComponent(siteId)}`}
                            className="relative z-20 font-semibold text-[var(--sm-link)] transition hover:underline"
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
                            className="relative z-20 font-semibold text-[var(--sm-link)] transition hover:underline"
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
                          className="text-xs"
                        />
                      ) : popularity ? (
                        <span>{popularity}</span>
                      ) : null}
                    </div>
                    <OccupationTags
                      conditions={item.buying_condition}
                      viewerType={viewerType}
                      names={userTypeNames}
                      locale={locale}
                      className="mt-2 flex flex-wrap gap-1.5"
                    />
                  </div>

                  <div className="sm-numeral relative flex flex-col items-start gap-1 text-sm lg:items-end">
                    {price ? (
                      <span className="font-bold text-[var(--sm-text)]">{price}</span>
                    ) : null}
                    {item.bulk_deal && typeof item.bulk_quantity === "number" ? (
                      <span className="text-xs text-[var(--sm-text-muted)]">
                        {newsDetailMessages.page.buyQuantityHint(
                          item.bulk_quantity,
                        )}
                      </span>
                    ) : null}
                    {shipping ? (
                      <span className="text-xs text-[var(--sm-text-muted)]">
                        {searchMessages.shipping} {shipping}
                      </span>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {showPagination ? (
          <PaginationBar
            pageLabel={`${listingMessages.page} ${page}${totalPages !== null ? ` ${listingMessages.of} ${totalPages}` : ""}`}
            previousLabel={listingMessages.previous}
            nextLabel={listingMessages.next}
            previousHref={previousPath ? buildHref(previousPath, includeCrawled) : null}
            nextHref={nextPath ? buildHref(nextPath, includeCrawled) : null}
            currentPage={page}
            totalPages={totalPages}
            totalCount={totalCount}
            buildPageHref={(targetPage) =>
              buildHref(buildLegacyListPath(config.basePath, targetPage, sort), includeCrawled)
            }
          />
        ) : null}
      </div>
    </section>
  );
}
