/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { ItemAnalyticsSection } from "@/components/page/item/item-analytics-section";
import { ItemDetailTabs } from "@/components/page/item/item-detail-tabs";
import { ItemDiscussionPanel } from "@/components/page/item/item-discussion-panel";
import { NewsListControls } from "@/components/page/news/news-list-controls";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  EntityExperienceBundle,
  ItemAnalyticsBundle,
  ItemNewsListBundle,
  EntityRecord,
  formatDateLabel,
  getItemRecommend,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  analytics: ItemAnalyticsBundle;
  recommendations: EntityRecord[];
  experiences: EntityExperienceBundle | null;
  newsList: ItemNewsListBundle | null;
  currentView: "overview" | "discussion" | "analytics" | "news" | "resources";
  currentNewsPage: number;
  isPreview?: boolean;
};

function readNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readPublishedState(record: Record<string, unknown> | null | undefined) {
  const value = record?.published;

  if (value === false || value === 0 || value === "0") {
    return false;
  }

  if (typeof value === "string" && value.trim().toLowerCase() === "false") {
    return false;
  }

  return true;
}

function readAggregateCount(source: unknown) {
  if (
    typeof source === "object" &&
    source &&
    "_count" in source &&
    typeof source._count === "number"
  ) {
    return source._count;
  }

  return null;
}

function parseResourceLinks(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is { title: string; link: string } =>
        typeof item === "object" &&
        item !== null &&
        "title" in item &&
        typeof item.title === "string" &&
        "link" in item &&
        typeof item.link === "string",
    );
  } catch {
    return [];
  }
}

function formatPrice(value: unknown) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function formatRelativeDate(value: string | null) {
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
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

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

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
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

function readRecommendationPriceLabel(item: EntityRecord) {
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
      ? "Free Shipping"
      : shippingCost;

  return `${price} + ${shippingLabel}`;
}

function buildItemPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics" | "news" | "resources",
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

function renderResourcesPanel(
  entityId: string,
  latestNews: EntityRecord | null,
  latestNewsId: string,
  latestNewsPrice: string | null,
  latestNewsUpdated: string | null,
  resources: Array<{ title: string; link: string }>,
  ebayCards: EntityRecord[],
) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          {latestNews && latestNewsId ? (
            <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                Latest News
              </p>
              <Link
                href={`/news-detail/${encodeURIComponent(latestNewsId)}`}
                className="mt-3 block text-base font-semibold leading-6 text-slate-900 transition hover:text-[#007c83]"
              >
                {resolveEntityTitle(latestNews, "Latest news")}
              </Link>
              <div className="mt-3 space-y-1 text-sm leading-6 text-[#3d7177]">
                {latestNewsUpdated ? <p>{latestNewsUpdated}</p> : null}
                {latestNewsPrice ? <p>{latestNewsPrice}</p> : null}
              </div>
              <AppButtonLink
                href={buildItemPath(entityId, "news")}
                type="primary"
                className="!mt-4 !border-[#00b3b3] !bg-[#00b3b3] !px-4 !py-3 !text-sm !font-semibold !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
              >
                More Related News...
              </AppButtonLink>
            </div>
          ) : null}

          {resources.length > 0 ? (
            <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                Useful Links
              </p>
              <div className="mt-3 space-y-3 text-sm leading-6">
                {resources.map((resource) => (
                  <a
                    key={resource.link}
                    href={resource.link}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-[#007f88] underline decoration-[#7cd7d5] underline-offset-4 transition hover:text-[#00a3a8]"
                  >
                    {resource.title}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {!latestNews && resources.length === 0 ? (
            <div className="border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-5 py-10 text-sm leading-6 text-slate-500">
              No additional resources are attached to this item yet.
            </div>
          ) : null}
        </div>

        <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
            Real-time eBay Listing
          </p>
          {ebayCards.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-3">
              {ebayCards.map((item, index) => {
                const image = readRecommendationImage(item);
                const titleText =
                  typeof item.title === "string"
                    ? item.title
                    : resolveEntityTitle(item, `Listing ${index + 1}`);
                const href =
                  typeof item.itemWebUrl === "string" ? item.itemWebUrl : null;
                const priceLabel = readRecommendationPriceLabel(item);

                return (
                  <a
                    key={href ?? `${titleText}-${index}`}
                    href={href ?? "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="border border-[#d7e8e8] bg-white text-center transition hover:border-[#b1e7e7] hover:bg-[#fbffff]"
                    title={titleText}
                  >
                    <div className="aspect-square overflow-hidden border-b border-[#d7e8e8] bg-slate-50">
                      {image ? (
                        <img
                          src={image}
                          alt={titleText}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-slate-400">
                          No image
                        </div>
                      )}
                    </div>
                    {priceLabel ? (
                      <p className="px-3 py-2 text-[0.95rem] font-medium text-slate-900">
                        {priceLabel}
                      </p>
                    ) : null}
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-4 py-8 text-sm leading-6 text-slate-500">
              Similar listings are not available right now.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function renderNewsPanel(
  entityId: string,
  newsList: ItemNewsListBundle | null,
  currentNewsPage: number,
) {
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? "created_at";
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: "Newest First", value: "created_at" },
    { label: "Most Popular", value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildItemPath(entityId, "news", 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const pageSize = 10;
  const totalPages =
    totalCount && totalCount > 0 ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const previousHref =
    currentNewsPage > 1
      ? buildItemPath(entityId, "news", currentNewsPage - 1, sort, includeCrawled)
      : null;
  const nextHref =
    totalPages !== null
      ? currentNewsPage < totalPages
        ? buildItemPath(entityId, "news", currentNewsPage + 1, sort, includeCrawled)
        : null
      : items.length === pageSize
        ? buildItemPath(entityId, "news", currentNewsPage + 1, sort, includeCrawled)
        : null;

  return (
    <div className="space-y-6">
      <NewsListControls
        sortOptions={sortOptions}
        groupLabel="Sort"
        updatesLabel="Auto posted"
        onLabel="Shown"
        offLabel="Hidden"
        toggleHref={buildItemPath(entityId, "news", 1, sort, !includeCrawled)}
        includeCrawled={includeCrawled}
      />

      {items.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
          No related news is available for this item right now.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item, index) => {
            const id = resolveEntityId(item, `news-${index + 1}`);
            const site = readNestedEntity(item, "Site");
            const siteId = site ? resolveEntityId(site, "") : "";
            const image =
              Array.isArray(item.media) && typeof item.media[0] === "string"
                ? item.media[0]
                : null;
            const title = typeof item.title === "string" ? item.title : "News";
            const siteName = site ? resolveEntityTitle(site, "Site") : null;
            const created = formatRelativeDate(
              typeof item.created_at === "string" ? item.created_at : null,
            );
            const averageRating = readAverageRating(item);
            const ratingCount = readRatingCount(item);
            const popularity =
              ratingCount === null &&
              (typeof item.count === "string" || typeof item.count === "number")
                ? `${item.count} views`
                : null;
            const price = formatPrice(item.price);
            const shipping = formatPrice(item.shipping);

            return (
              <article
                key={id}
                className="group relative grid gap-4 py-3 transition hover:bg-[#fbffff] lg:grid-cols-[7.5rem_1fr_auto]"
              >
                <Link
                  href={`/news-detail/${encodeURIComponent(id)}`}
                  aria-label={`Open ${title}`}
                  title={title}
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
                      No image
                    </div>
                    )}
                </div>

                <div className="relative min-w-0">
                  <h3 className="text-base font-semibold leading-6 text-slate-900">
                    <span
                      className="block break-words overflow-hidden"
                      style={{
                        display: "-webkit-box",
                        WebkitBoxOrient: "vertical",
                        WebkitLineClamp: 2,
                      }}
                    >
                      {title}
                    </span>
                  </h3>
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
                    {ratingCount !== null ? (
                      <MouseRatingDisplay
                        value={averageRating}
                        count={ratingCount}
                        simple
                        className="text-[0.8125rem]"
                      />
                    ) : null}
                    {popularity ? (
                      <span>{popularity}</span>
                    ) : null}
                  </div>
                </div>

                <div className="relative flex flex-col items-start gap-1 text-sm lg:items-end">
                  {price ? (
                    <span className="font-semibold text-slate-900">{price}</span>
                  ) : null}
                  {shipping ? (
                    <span className="text-slate-500">Shipping {shipping}</span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          Page {currentNewsPage}
          {totalPages !== null ? ` of ${totalPages}` : ""}
        </p>
          <div className="flex gap-3">
            {previousHref ? (
              <AppButtonLink
                href={previousHref}
                className="!border-slate-200 !px-4 !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
              >
                Previous
              </AppButtonLink>
            ) : null}
            {nextHref ? (
              <AppButtonLink
                href={nextHref}
                type="primary"
                className="!border-[#00b3b3] !bg-[#00b3b3] !px-4 !text-sm !font-medium !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
              >
                Next
              </AppButtonLink>
            ) : null}
          </div>
      </div>
    </div>
  );
}

export function ItemDetailPage({
  entityId,
  entity,
  analytics,
  recommendations,
  experiences,
  newsList,
  currentView,
  currentNewsPage,
  isPreview = false,
}: ItemDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Item detail") : "Item detail";
  const brand = readNestedEntity(entity, "Brand");
  const family = readNestedEntity(entity, "Item_family");
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : "No item description is available yet.";
  const media = resolveEntityImages(entity);
  const social =
    entity && typeof entity.social === "object" && entity.social
      ? (entity.social as EntityRecord)
      : null;
  const year =
    entity &&
    (typeof entity.year === "string" || typeof entity.year === "number")
      ? String(entity.year)
      : null;
  const model = entity && typeof entity.model === "string" ? entity.model : null;
  const barcodeType =
    entity && typeof entity.barcode_type === "string" ? entity.barcode_type : null;
  const barcode = entity && typeof entity.barcode === "string" ? entity.barcode : null;
  const brandId = brand ? resolveEntityId(brand, "") : "";
  const familyId = family ? resolveEntityId(family, "") : "";
  const views =
    social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views
      ? readNumber((social.views as { count?: unknown }).count)
      : null;
  const rating =
    social &&
    typeof social.ratings === "object" &&
    social.ratings &&
    "_avg" in social.ratings &&
    typeof social.ratings._avg === "object" &&
    social.ratings._avg &&
    "rating" in social.ratings._avg
      ? readNumber((social.ratings._avg as { rating?: unknown }).rating)
      : null;
  const commentCount = readNumber(social?.commentcount) ?? 0;
  const discussionCount = commentCount;
  const reviewCount =
    (social && "ratings" in social ? readAggregateCount(social.ratings) : null) ??
    (readNumber(social?.reviewcount) ?? 0);
  const heroStats = [
    {
      label: "watching",
      value: (readNumber(social?.watchings) ?? 0).toLocaleString(),
      kind: "watching",
    },
    {
      label: "rating",
      value: rating !== null ? (rating / 2).toFixed(2) : "N/A",
      kind: "rating",
      count: reviewCount,
    },
    {
      label: "likes",
      value: (readNumber(social?.likecount) ?? 0).toLocaleString(),
      kind: "likes",
    },
    {
      label: "comments",
      value: commentCount.toLocaleString(),
      kind: "comments",
    },
    {
      label: "views",
      value: (views ?? 0).toLocaleString(),
      kind: "views",
    },
  ];
  const activeTab =
    currentView === "analytics"
      ? "analytics"
      : currentView === "news"
        ? "news"
        : currentView === "resources"
          ? "resources"
        : "discussion";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const resources = parseResourceLinks(entity?.resources);
  const dimTargetId = `item-detail-content-${entityId}`;
  const relatedNews =
    entity && Array.isArray(entity.News)
      ? entity.News.filter(
          (entry): entry is EntityRecord => typeof entry === "object" && entry !== null,
        )
      : [];
  const latestNews = relatedNews[0] ?? null;
  const latestNewsId = latestNews ? resolveEntityId(latestNews, "") : "";
  const latestNewsPrice =
    latestNews &&
    typeof latestNews.price === "number" &&
    typeof latestNews.shipping === "number"
      ? formatPrice(
          latestNews.price +
            latestNews.shipping -
            (typeof latestNews.incentive_amount === "number"
              ? latestNews.incentive_amount
              : 0),
        )
      : null;
  const latestNewsUpdated =
    latestNews && typeof latestNews.updated_at === "string"
      ? formatDateLabel(latestNews.updated_at)
      : null;
  const ebayCards = recommendations.slice(0, 6);
  const descriptionBlockClasses = [
    "policy-prose max-w-none overflow-auto text-[15px] leading-7 text-[#24484e]",
    "[&_table]:w-full [&_table]:border-separate [&_table]:border-spacing-y-1",
    "[&_td]:px-4 [&_td]:py-2 [&_td]:align-top",
    "[&_td:nth-child(odd)]:font-semibold [&_td:nth-child(odd)]:text-slate-900",
    "[&_tr:nth-child(odd)]:bg-[#ececec]",
    "[&_a]:text-[#0aa8ae] [&_a]:no-underline hover:[&_a]:underline",
    "[&_p]:my-0 [&_ul]:my-0 [&_ol]:my-0",
  ].join(" ");

  return (
    <section className="relative pt-8 lg:pt-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] bg-[radial-gradient(circle_at_top_left,rgba(0,179,179,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(0,179,179,0.10),transparent_28%),linear-gradient(180deg,#f7ffff_0%,#eefcfc_42%,#f8fefe_100%)]"
      />
      {!isPublished ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(180,68,73,0.08)_0,rgba(180,68,73,0.08)_18px,rgba(255,255,255,0.04)_18px,rgba(255,255,255,0.04)_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 border border-[#efb6ba] bg-[rgba(255,244,244,0.94)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#a53d45] shadow-[0_18px_40px_rgba(165,61,69,0.16)] backdrop-blur">
            <span>This item is unpublished</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-6">
        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div className="grid gap-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
                <div data-edit-dim={dimTargetId} className="min-w-0">
                  <div className="space-y-4">
                    <EntityImageCarousel
                      images={media}
                      alt={title}
                      fit="contain"
                      className="h-full"
                      frameClassName="flex min-h-[25rem] items-center justify-center border border-[#d4f1f1] bg-white p-5"
                      imageClassName="max-h-[23rem]"
                      emptyClassName="min-h-[25rem] border border-dashed border-[#d4f1f1] bg-[#f7fcfc]"
                    />
                    {showInteractivePanels ? (
                      <EntitySocialActions
                        entityId={entityId}
                        entityType="item"
                        className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-0 shadow-none"
                      />
                    ) : null}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <h1 className="min-w-0 flex-1 text-3xl font-semibold tracking-[-0.03em] text-slate-900 sm:text-[2.35rem]">
                      {title}
                    </h1>
                    {showInteractivePanels ? (
                      <EntityManagementPanel
                        kind="item"
                        entityId={entityId}
                        entityTitle={title}
                        entity={entity}
                        variant="inline"
                        editorMode="modal"
                        editorClassName="basis-full"
                        dimTargetId={dimTargetId}
                      />
                    ) : null}
                  </div>

                  <div data-edit-dim={dimTargetId}>
                    <div className="mt-3">
                      <DetailHeroStats stats={heroStats} entityId={entityId} entityType="item" />
                    </div>

                    <div className="mt-5 grid gap-px overflow-hidden border border-[#cceff0] bg-[#cceff0] sm:grid-cols-2">
                      <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                          Brand
                        </p>
                        {brand && brandId ? (
                          <Link
                            href={`/brand-detail/${brandId}`}
                            className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                          >
                            {resolveEntityTitle(brand, "Brand")}
                          </Link>
                        ) : (
                          <p className="mt-2">Unknown</p>
                        )}
                      </div>
                      <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                          Family
                        </p>
                        {family && brandId && familyId ? (
                          <Link
                            href={`/brand-detail/${brandId}/family/${familyId}`}
                            className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                          >
                            {resolveEntityTitle(family, "Family")}
                          </Link>
                        ) : (
                          <p className="mt-2">Unknown</p>
                        )}
                      </div>
                      {(year || model) ? (
                        <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                            Year / Model
                          </p>
                          <div className="mt-2 flex flex-wrap gap-x-3">
                            {year && brandId && familyId ? (
                              <Link
                                href={`/brand-detail/${brandId}/family/${familyId}/${encodeURIComponent(year)}`}
                                className="font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                              >
                                {year}
                              </Link>
                            ) : year ? (
                              <span className="font-semibold text-[#007f88]">{year}</span>
                            ) : null}
                            {model ? <span>{model}</span> : null}
                          </div>
                        </div>
                      ) : null}
                    {barcodeType && barcode ? (
                      <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                          {barcodeType}
                        </p>
                        <p className="mt-2 font-semibold text-[#007f88]">{barcode}</p>
                      </div>
                    ) : null}
                  </div>
                </div>

                  <div
                    data-edit-dim={dimTargetId}
                    className="flex-1 border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-6"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                      Description
                    </p>
                    {looksLikeHtml(description) ? (
                      <div
                        className={`${descriptionBlockClasses} mt-4`}
                        dangerouslySetInnerHTML={{ __html: description }}
                      />
                    ) : (
                      <MarkdownContent
                        content={description}
                        className="mt-4 text-[15px] leading-7 text-[#24484e]"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div
            data-edit-dim={dimTargetId}
            className="border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.10)]"
          >
            {showInteractivePanels ? (
              <ItemDetailTabs
                entityId={entityId}
                activeTab={activeTab}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
              {currentView === "analytics"
                ? <ItemAnalyticsSection entity={entity} analytics={analytics} />
                : currentView === "news"
                  ? renderNewsPanel(entityId, newsList, currentNewsPage)
                  : currentView === "resources"
                    ? renderResourcesPanel(
                        entityId,
                        latestNews,
                        latestNewsId,
                        latestNewsPrice,
                        latestNewsUpdated,
                        resources,
                        ebayCards,
                      )
                  : <ItemDiscussionPanel entityId={entityId} initialExperiences={experiences} />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function buildItemRecommendations(entity: EntityRecord | null) {
  const name = entity && typeof entity.name === "string" ? entity.name : null;
  if (!name) {
    return [];
  }

  return getItemRecommend(name);
}
