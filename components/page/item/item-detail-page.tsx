/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { ItemAnalyticsSection } from "@/components/page/item/item-analytics-section";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  EntityExperienceBundle,
  ItemAnalyticsBundle,
  ItemNewsListBundle,
  LegacyEntity,
  formatDateLabel,
  getItemRecommend,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemDetailPageProps = {
  entityId: string;
  entity: LegacyEntity | null;
  analytics: ItemAnalyticsBundle;
  recommendations: LegacyEntity[];
  experiences: EntityExperienceBundle | null;
  newsList: ItemNewsListBundle | null;
  currentView: "overview" | "discussion" | "analytics" | "news";
  currentNewsPage: number;
};

function readNestedEntity(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readObject(entity: LegacyEntity | null, key: string) {
  return readNestedEntity(entity, key);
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

function readStringValue(entity: LegacyEntity | null, keys: string[]) {
  if (!entity) {
    return null;
  }

  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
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

function readSocialCount(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return "0";
  }

  const value = entity[key];
  if (typeof value === "number" || typeof value === "string") {
    return String(value);
  }

  return "0";
}

function readExperienceCount(entry: LegacyEntity) {
  const countValue = entry._count;

  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
  }

  return 0;
}

function buildItemPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics" | "news",
  page = 1,
  sort = "created_at",
) {
  const pathname =
    view === "overview"
      ? `/item-detail/${encodeURIComponent(entityId)}`
      : `/item-detail/${encodeURIComponent(entityId)}/${view}`;

  if (view !== "news") {
    return pathname;
  }

  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (sort !== "created_at") {
    params.set("sort", sort);
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function renderOverviewPanel(
  entityId: string,
  entity: LegacyEntity | null,
  recommendations: LegacyEntity[],
) {
  const resources = parseResourceLinks(entity?.resources);
  const relatedNews =
    entity && Array.isArray(entity.News)
      ? entity.News.filter((entry): entry is LegacyEntity => typeof entry === "object" && entry !== null)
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

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-6">
        {latestNews && latestNewsId ? (
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#007c83]">
              Latest News
            </p>
            <h3 className="mt-3 text-xl font-semibold text-slate-900">
              <Link
                href={`/news-detail/${latestNewsId}`}
                className="transition hover:text-[#007c83]"
              >
                {resolveEntityTitle(latestNews, "Latest news")}
              </Link>
            </h3>
            <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-600">
              {latestNewsUpdated ? <span>{latestNewsUpdated}</span> : null}
              {latestNewsPrice ? <span>{latestNewsPrice}</span> : null}
            </div>
          </div>
        ) : null}

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Related News</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                The old item page opened these inside a modal. This migrated version makes
                them a first-class view.
              </p>
            </div>
            <Link
              href={buildItemPath(entityId, "news")}
              className="border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              View all
            </Link>
          </div>

          {relatedNews.length > 0 ? (
            <div className="mt-5 divide-y divide-slate-100">
              {relatedNews.slice(0, 3).map((item, index) => {
                const id = resolveEntityId(item, `news-${index + 1}`);
                const title = resolveEntityTitle(item, `News ${index + 1}`);
                const image =
                  Array.isArray(item.media) && typeof item.media[0] === "string"
                    ? item.media[0]
                    : null;
                const created = formatDateLabel(
                  typeof item.updated_at === "string"
                    ? item.updated_at
                    : typeof item.created_at === "string"
                      ? item.created_at
                      : null,
                );

                return (
                  <Link
                    key={id}
                    href={`/news-detail/${encodeURIComponent(id)}`}
                    className="grid gap-4 py-4 transition hover:bg-[#fbffff] sm:grid-cols-[6.5rem_1fr]"
                  >
                    <div className="h-24 overflow-hidden border border-slate-100 bg-slate-50">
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
                    <div className="min-w-0">
                      <h4 className="text-base font-semibold text-slate-900">{title}</h4>
                      {created ? (
                        <p className="mt-2 text-sm leading-6 text-slate-600">{created}</p>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-5 py-8 text-sm leading-6 text-slate-500">
              No related news records are attached to this item yet.
            </div>
          )}
        </div>

        {resources.length > 0 ? (
          <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
            <h3 className="text-lg font-semibold text-slate-900">Useful Links</h3>
            <div className="mt-4 space-y-3 text-sm leading-6">
              {resources.map((resource) => (
                <a
                  key={resource.link}
                  href={resource.link}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-slate-700 underline decoration-[#7cd7d5] underline-offset-4 transition hover:text-[#007c83]"
                >
                  {resource.title}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <h3 className="text-lg font-semibold text-slate-900">Real-time eBay Listings</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          This mirrors the legacy recommendation panel from the old item page.
        </p>
        {ebayCards.length > 0 ? (
          <div className="mt-5 grid gap-4">
            {ebayCards.map((item, index) => {
              const image = resolveEntityImage(item);
              const titleText =
                typeof item.title === "string"
                  ? item.title
                  : resolveEntityTitle(item, `Listing ${index + 1}`);
              const href =
                typeof item.itemWebUrl === "string" ? item.itemWebUrl : null;
              const price =
                item.price &&
                typeof item.price === "object" &&
                "value" in item.price &&
                typeof item.price.value === "string"
                  ? item.price.value
                  : null;

              return (
                <a
                  key={href ?? `${titleText}-${index}`}
                  href={href ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="grid gap-4 border border-slate-100 p-4 transition hover:border-[#b1e7e7] hover:bg-[#fbffff] sm:grid-cols-[84px_1fr]"
                >
                  <div className="h-20 overflow-hidden bg-slate-50">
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
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{titleText}</p>
                    {price ? (
                      <p className="mt-2 text-sm text-slate-600">${price}</p>
                    ) : null}
                  </div>
                </a>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-5 py-8 text-sm leading-6 text-slate-500">
            Recommendation data is not available from the backend right now.
          </div>
        )}
      </div>
    </div>
  );
}

function renderDiscussionPanel(
  entity: LegacyEntity | null,
  experiences: EntityExperienceBundle | null,
) {
  const social = readObject(entity, "social");
  const watchers = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews = readNumber(social?.reviewcount) ?? 0;
  const topExperiences = experiences?.all ?? [];
  const selfExperiences = experiences ? experiences.self : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Watchers", value: watchers.toLocaleString(), hint: "Users following this item" },
          { label: "Likes", value: likes.toLocaleString(), hint: "Positive reactions" },
          { label: "Comments", value: comments.toLocaleString(), hint: "Discussion entries" },
          { label: "Reviews", value: reviews.toLocaleString(), hint: "Structured rating reviews" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              {card.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{card.value}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">Community tags</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            These are the most common experience signals users have attached to this item.
          </p>

          {topExperiences.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-3">
              {topExperiences.map((entry, index) => {
                const label =
                  typeof entry.name === "string" ? entry.name : `Experience ${index + 1}`;
                const count = readExperienceCount(entry);

                return (
                  <span
                    key={`${label}-${index}`}
                    className="rounded-full border border-[#cfeaea] bg-[#f7fcfc] px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    {label} {count ? `(${count})` : ""}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No experience tags have been recorded for this item yet.
            </div>
          )}
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">Your perspective</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The old app let signed-in users add tags, reviews, and comments directly here.
          </p>

          {selfExperiences === null ? (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              Sign in to restore your personal item interactions and saved experience tags.
              <div className="mt-4">
                <Link
                  href="/login"
                  className="inline-flex border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
                >
                  Go to Login
                </Link>
              </div>
            </div>
          ) : selfExperiences.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-3">
              {selfExperiences.map((entry, index) => {
                const label =
                  typeof entry.Experience === "object" &&
                  entry.Experience &&
                  "name" in entry.Experience &&
                  typeof entry.Experience.name === "string"
                    ? entry.Experience.name
                    : `Tag ${index + 1}`;
                return (
                  <span
                    key={`${label}-${index}`}
                    className="rounded-full border border-[#cfeaea] bg-[#f7fcfc] px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              You do not have any saved experience tags on this item yet.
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
  const totalCount = newsList?.totalCount ?? null;
  const pageSize = 10;
  const totalPages =
    totalCount && totalCount > 0 ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const previousHref =
    currentNewsPage > 1
      ? buildItemPath(entityId, "news", currentNewsPage - 1, sort)
      : null;
  const nextHref =
    totalPages !== null
      ? currentNewsPage < totalPages
        ? buildItemPath(entityId, "news", currentNewsPage + 1, sort)
        : null
      : items.length === pageSize
        ? buildItemPath(entityId, "news", currentNewsPage + 1, sort)
        : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-3">
          {[
            { label: "Recency", value: "created_at" },
            { label: "Popularity", value: "popular" },
          ].map((option) => {
            const active = option.value === sort;

            return (
              <Link
                key={option.value}
                href={buildItemPath(entityId, "news", 1, option.value)}
                className={[
                  "border px-4 py-2 text-sm font-medium transition",
                  active
                    ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                    : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
                ].join(" ")}
              >
                Sort by: {option.label}
              </Link>
            );
          })}
        </div>

        <div className="text-sm text-slate-500">
          {totalCount !== null
            ? `${totalCount.toLocaleString()} related news items`
            : `${items.length.toLocaleString()} loaded`}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
          No item-specific news came back from the backend for this view yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item, index) => {
            const id = resolveEntityId(item, `news-${index + 1}`);
            const image =
              Array.isArray(item.media) && typeof item.media[0] === "string"
                ? item.media[0]
                : null;
            const title = typeof item.title === "string" ? item.title : "News";
            const site = readNestedEntity(item, "Site");
            const siteName = site ? resolveEntityTitle(site, "Site") : null;
            const created = formatDateLabel(
              typeof item.created_at === "string" ? item.created_at : null,
            );
            const popularity =
              typeof item.count === "string" || typeof item.count === "number"
                ? `${item.count} views`
                : null;
            const price = formatPrice(item.price);
            const shipping = formatPrice(item.shipping);

            return (
              <Link
                key={id}
                href={`/news-detail/${encodeURIComponent(id)}`}
                className="grid gap-5 py-5 transition hover:bg-[#fbffff] lg:grid-cols-[9rem_1fr_auto]"
              >
                <div className="h-28 overflow-hidden border border-slate-100 bg-slate-50">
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

                <div className="min-w-0">
                  <h3 className="text-lg font-semibold leading-7 text-slate-900">
                    {title}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-600">
                    {siteName ? <span>{siteName}</span> : null}
                    {created ? <span>{created}</span> : null}
                    {popularity ? <span>{popularity}</span> : null}
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 text-sm lg:items-end">
                  {price ? (
                    <span className="font-semibold text-slate-900">{price}</span>
                  ) : null}
                  {shipping ? (
                    <span className="text-slate-500">Shipping {shipping}</span>
                  ) : null}
                </div>
              </Link>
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
            <Link
              href={previousHref}
              className="border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
            >
              Previous
            </Link>
          ) : null}
          {nextHref ? (
            <Link
              href={nextHref}
              className="border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
            >
              Next
            </Link>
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
}: ItemDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Item detail") : "Item detail";
  const brand = readNestedEntity(entity, "Brand");
  const family = readNestedEntity(entity, "Item_family");
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : "<p>No item description is available yet.</p>";
  const media = resolveEntityImages(entity);
  const resources = parseResourceLinks(entity?.resources);
  const social =
    entity && typeof entity.social === "object" && entity.social
      ? (entity.social as LegacyEntity)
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
  const subtitle = [
    brand ? resolveEntityTitle(brand, "Brand") : null,
    family ? resolveEntityTitle(family, "Family") : null,
    year,
  ]
    .filter(Boolean)
    .join(" • ");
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
    },
    {
      label: "likes",
      value: (readNumber(social?.likecount) ?? 0).toLocaleString(),
      kind: "likes",
    },
    {
      label: "comments",
      value: (readNumber(social?.commentcount) ?? 0).toLocaleString(),
      kind: "comments",
    },
    {
      label: "views",
      value: (views ?? 0).toLocaleString(),
      kind: "views",
    },
  ];
  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Item Detail"
        title={title}
        subtitle={<DetailHeroStats stats={heroStats} />}
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <div className="grid gap-0 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)] p-6">
              <EntityImageCarousel
                images={media}
                alt={title}
                fit="contain"
                className="h-full"
                frameClassName="flex min-h-[22rem] items-center justify-center overflow-hidden border border-white/70 bg-white/60 p-4"
                imageClassName="max-h-[20rem]"
                emptyClassName="min-h-[22rem] border border-dashed border-[#cde8e6] bg-[#f7fcfc]"
              />
            </div>

            <div className="space-y-6 p-8">
              {subtitle ? (
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
                  {subtitle}
                </p>
              ) : null}

              <div className="space-y-3">
                <h2 className="text-3xl font-semibold text-slate-900">{title}</h2>
                <div className="flex flex-wrap gap-3">
                  {brand && brandId ? (
                    <Link
                      href={`/brand-detail/${brandId}`}
                      className="rounded-full bg-[#eaf9f8] px-4 py-2 text-sm font-medium text-[#007c83]"
                    >
                      {resolveEntityTitle(brand, "Brand")}
                    </Link>
                  ) : null}
                  {family && brandId && familyId ? (
                    <Link
                      href={`/brand-detail/${brandId}/family/${familyId}${year ? `/${encodeURIComponent(year)}` : ""}`}
                      className="rounded-full border border-[#cfeaea] bg-[#f7fcfc] px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
                    >
                      {resolveEntityTitle(family, "Family")}
                    </Link>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Rating
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {rating !== null ? (rating / 2).toFixed(2) : "N/A"}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Views
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {(views ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Watchings
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {readSocialCount(social, "watchings")}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Likes
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {readSocialCount(social, "likecount")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-sm leading-7 text-slate-600">
                {model ? <span>Model: {model}</span> : null}
                {barcodeType && barcode ? <span>{barcodeType}: {barcode}</span> : null}
                {social && "commentcount" in social ? (
                  <span>Comments: {readSocialCount(social, "commentcount")}</span>
                ) : null}
                {social && "reviewcount" in social ? (
                  <span>Reviews: {readSocialCount(social, "reviewcount")}</span>
                ) : null}
              </div>

              <div
                className="policy-prose max-w-none"
                dangerouslySetInnerHTML={{ __html: description }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">Views</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {[
              { label: "Overview", view: "overview" as const },
              { label: "Discussion", view: "discussion" as const },
              { label: "Analytics", view: "analytics" as const },
              { label: "Related News", view: "news" as const },
            ].map((tab) => (
              <Link
                key={tab.view}
                href={buildItemPath(entityId, tab.view)}
                className={[
                  "border px-4 py-2 text-sm font-medium transition",
                  currentView === tab.view
                    ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                    : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
                ].join(" ")}
              >
                {tab.label}
              </Link>
            ))}
          </div>

          <div className="mt-6 rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4 text-sm leading-7 text-slate-600">
            The old item page used in-page tabs. This migration keeps the same content
            areas, but gives them shareable App Router URLs.
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {currentView === "overview"
          ? renderOverviewPanel(entityId, entity, recommendations)
          : currentView === "discussion"
            ? renderDiscussionPanel(entity, experiences)
            : currentView === "analytics"
              ? <ItemAnalyticsSection entity={entity} analytics={analytics} />
              : renderNewsPanel(entityId, newsList, currentNewsPage)}
      </div>
    </section>
  );
}

export async function buildItemRecommendations(entity: LegacyEntity | null) {
  const name = entity && typeof entity.name === "string" ? entity.name : null;
  if (!name) {
    return [];
  }

  return getItemRecommend(name);
}
