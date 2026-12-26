import Link from "next/link";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { formatPrice, readNumber } from "@/components/page/shared/entity-detail-format";
import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  EntityRecord,
  ItemNewsListBundle,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  resolveNestedEntity,
} from "@/lib/stingy-mouse-api";
import { toSafeHttpUrl } from "@/lib/utils";

type ItemResourcesPanelProps = {
  entityId: string;
  latestNews: EntityRecord | null;
  latestNewsId: string;
  latestNewsPrice: string | null;
  latestNewsUpdated: string | null;
  resources: Array<{ title: string; link: string }>;
  ebayCards: EntityRecord[];
  locale?: SupportedLocale;
};

type ItemNewsPanelProps = {
  entityId: string;
  newsList: ItemNewsListBundle | null;
  currentNewsPage: number;
  locale?: SupportedLocale;
};

function readRecommendationImage(item: EntityRecord) {
  if (
    typeof item.image === "object" &&
    item.image &&
    "imageUrl" in item.image &&
    typeof item.image.imageUrl === "string" &&
    item.image.imageUrl.trim()
  ) {
    return item.image.imageUrl.trim();
  }

  return resolveEntityImage(item);
}

function readRecommendationPriceLabel(
  item: EntityRecord,
  freeShippingLabel: string,
) {
  const price =
    typeof item.price === "object" &&
    item.price &&
    "value" in item.price &&
    (typeof item.price.value === "string" || typeof item.price.value === "number")
      ? String(item.price.value)
      : typeof item.price === "string" || typeof item.price === "number"
        ? String(item.price)
        : null;

  const shippingCost =
    Array.isArray(item.shippingOptions) &&
    item.shippingOptions[0] &&
    typeof item.shippingOptions[0] === "object" &&
    item.shippingOptions[0] &&
    "shippingCost" in item.shippingOptions[0] &&
    typeof item.shippingOptions[0].shippingCost === "object" &&
    item.shippingOptions[0].shippingCost &&
    "value" in item.shippingOptions[0].shippingCost &&
    (typeof item.shippingOptions[0].shippingCost.value === "string" ||
      typeof item.shippingOptions[0].shippingCost.value === "number")
      ? String(item.shippingOptions[0].shippingCost.value)
      : null;

  if (!price) {
    return null;
  }

  if (!shippingCost) {
    return price;
  }

  const shippingValue = Number(shippingCost);
  const shippingLabel =
    Number.isFinite(shippingValue) && shippingValue === 0
      ? freeShippingLabel
      : shippingCost;

  return `${price} + ${shippingLabel}`;
}

export function buildItemPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics" | "news" | "resources" | "scraping",
  page = 1,
  sort = "created_at",
  includeCrawled = false,
) {
  const normalizedView = view === "discussion" ? "overview" : view;
  const pathname =
    normalizedView === "overview"
      ? `/item-detail/${encodeURIComponent(entityId)}`
      : `/item-detail/${encodeURIComponent(entityId)}/${normalizedView}`;

  if (normalizedView !== "news") {
    return pathname;
  }

  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (sort !== "created_at") {
    params.set("sort", sort);
  }
  if (includeCrawled) {
    params.set("includeCrawled", "1");
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function ItemResourcesPanel({
  entityId,
  latestNews,
  latestNewsId,
  latestNewsPrice,
  latestNewsUpdated,
  resources,
  ebayCards,
  locale = "en",
}: ItemResourcesPanelProps) {
  const resourcesCopy = getEntityDetailMessages(locale).itemDetail.resources;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          {latestNews && latestNewsId ? (
            <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                {resourcesCopy.latestNewsEyebrow}
              </p>
              <Link
                href={`/news-detail/${encodeURIComponent(latestNewsId)}`}
                className="mt-2.5 block text-base font-semibold leading-6 text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
              >
                {resolveEntityTitle(latestNews, resourcesCopy.latestNewsFallback)}
              </Link>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--sm-text-secondary)]">
                {latestNewsPrice ? (
                  <p className="sm-numeral font-bold text-[var(--sm-text)]">
                    {latestNewsPrice}
                  </p>
                ) : null}
                {latestNewsUpdated ? (
                  <p className="text-xs text-[var(--sm-text-muted)]">
                    {latestNewsUpdated}
                  </p>
                ) : null}
              </div>
              <div className="mt-4">
                <AppButtonLink href={buildItemPath(entityId, "news")} type="primary">
                  {resourcesCopy.moreRelatedNews}
                </AppButtonLink>
              </div>
            </div>
          ) : null}

          {resources.length > 0 ? (
            <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                {resourcesCopy.usefulLinksEyebrow}
              </p>
              <div className="mt-3 space-y-2.5 text-sm leading-6">
                {resources.map((resource) => (
                  <a
                    key={resource.link}
                    href={resource.link}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] px-3.5 py-2.5 font-medium text-[var(--sm-link)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-tint)]"
                  >
                    {resource.title}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {!latestNews && resources.length === 0 ? (
            <EmptyStateCard>
              {resourcesCopy.noResources}
            </EmptyStateCard>
          ) : null}
        </div>

        <div className="rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
            {resourcesCopy.ebayListingEyebrow}
          </p>
          {ebayCards.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-3.5 xl:grid-cols-3">
              {ebayCards.map((item, index) => {
                const image = readRecommendationImage(item);
                const titleText =
                  typeof item.title === "string"
                    ? item.title
                    : resolveEntityTitle(
                        item,
                        formatMessage(resourcesCopy.listingFallback, {
                          index: index + 1,
                        }),
                      );
                const href = toSafeHttpUrl(item.itemWebUrl);
                const priceLabel = readRecommendationPriceLabel(
                  item,
                  resourcesCopy.freeShipping,
                );
                const cardBody = (
                  <>
                    <div className="relative aspect-square overflow-hidden border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]">
                      <EntityImage
                        src={image}
                        alt={titleText}
                        fill
                        sizes="(min-width: 1280px) 180px, 45vw"
                        unoptimized
                        className="object-cover transition duration-300 group-hover:scale-[1.03]"
                        fallback={
                          <EntityImagePlaceholder className="flex h-full items-center justify-center text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]" />
                        }
                      />
                    </div>
                    {priceLabel ? (
                      <p className="sm-numeral px-3 py-2.5 text-sm font-semibold text-[var(--sm-text)]">
                        {priceLabel}
                      </p>
                    ) : null}
                  </>
                );

                if (!href) {
                  return (
                    <div
                      key={`${titleText}-${index}`}
                      className="overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-center"
                      title={titleText}
                    >
                      {cardBody}
                    </div>
                  );
                }

                return (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-center transition hover:border-[var(--sm-border-strong)] hover:shadow-xs"
                    title={titleText}
                  >
                    {cardBody}
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyStateCard>
                {resourcesCopy.noSimilarListings}
              </EmptyStateCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ItemNewsPanel({
  entityId,
  newsList,
  currentNewsPage,
  locale = "en",
}: ItemNewsPanelProps) {
  const entityCopy = getEntityDetailMessages(locale);
  const newsCopy = entityCopy.itemDetail.news;
  const tableCopy = entityCopy.newsTable;
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? "created_at";
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: newsCopy.newestFirst, value: "created_at" },
    { label: newsCopy.mostViewed, value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildItemPath(entityId, "news", 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const pageSize = 10;
  const totalPages = totalCount === null ? null : Math.ceil(totalCount / pageSize);
  const availablePages = totalPages ?? currentNewsPage + Number(items.length === pageSize);
  const pageLabel =
    totalPages === 0
      ? newsCopy.zeroPages
      : totalPages === null
        ? formatMessage(newsCopy.pageLabel, { page: currentNewsPage })
        : formatMessage(newsCopy.pageOfLabel, {
            page: currentNewsPage,
            total: totalPages,
          });

  return (
    <div className="space-y-5">
      <NewsListControls
        sortOptions={sortOptions}
        groupLabel={newsCopy.sortLabel}
        updatesLabel={newsCopy.autoPosted}
        onLabel={newsCopy.shown}
        offLabel={newsCopy.hidden}
        toggleHref={buildItemPath(entityId, "news", 1, sort, !includeCrawled)}
        includeCrawled={includeCrawled}
      />

      {items.length === 0 ? (
        <EmptyStateCard>
          {newsCopy.empty}
        </EmptyStateCard>
      ) : (
        <div className="overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
          <table aria-label={tableCopy.tableAria} className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
              <tr>
                <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-4">{tableCopy.titleCol}</th>
                <th scope="col" className="w-[28%] px-2 py-2.5 font-semibold sm:px-4">{tableCopy.siteCol}</th>
                <th scope="col" className="w-px px-2.5 py-2.5 text-right font-semibold sm:px-4">{tableCopy.priceCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sm-border-subtle)]">
              {items.map((item, index) => {
                const newsId = resolveEntityId(item, "");
                const title = resolveEntityTitle(item, tableCopy.newsFallback);
                const site = resolveNestedEntity(item, "Site");
                const siteName = site ? resolveEntityTitle(site, "") : "";
                const siteId = site ? resolveEntityId(site, "") : "";
                const price = readNumber(
                  typeof item.price === "string" ? item.price.trim() || null : item.price,
                );

                return (
                  <tr key={newsId || `news-${index + 1}`} className="hover:bg-[var(--sm-surface-subtle)]/60">
                    <td className="px-2.5 py-3 align-top font-medium wrap-anywhere sm:px-4">
                      {newsId ? (
                        <Link href={`/news-detail/${encodeURIComponent(newsId)}`} className="text-[var(--sm-link)] hover:underline">
                          {title}
                        </Link>
                      ) : title}
                    </td>
                    <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                      {siteName && siteId ? (
                        <Link href={`/site-detail/${encodeURIComponent(siteId)}`} className="text-[var(--sm-link)] hover:underline">
                          {siteName}
                        </Link>
                      ) : siteName || "—"}
                    </td>
                    <td className="sm-numeral px-2.5 py-3 text-right align-top font-semibold whitespace-nowrap sm:px-4">
                      {(Number.isFinite(price) ? formatPrice(price) : null) ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        pageLabel={pageLabel}
        currentPage={currentNewsPage}
        totalPages={availablePages}
        totalCount={totalCount}
        totalCountLabel={totalCount === 1 ? newsCopy.dealSingular : newsCopy.dealPlural}
        buildPageHref={(page) => buildItemPath(entityId, "news", page, sort, includeCrawled)}
      />
    </div>
  );
}
