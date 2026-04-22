/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { SiteAnalyticsSection } from "@/components/page/site/site-analytics-section";
import { SiteCategorySection } from "@/components/page/site/site-category-section";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  EntityExperienceBundle,
  LegacyEntity,
  LegacyStats,
  SiteNewsListBundle,
  formatDateLabel,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SiteDetailPageProps = {
  entityId: string;
  entity: LegacyEntity | null;
  stats: LegacyStats | null;
  recentNews: LegacyEntity[];
  currentView: "news" | "discussion" | "analytics" | "categories";
  currentNewsPage: number;
  newsList: SiteNewsListBundle | null;
  experiences: EntityExperienceBundle | null;
  countData: LegacyEntity | null;
  ratingRecords: LegacyEntity[];
  categories: LegacyEntity[];
  selectedCategory: LegacyEntity | null;
  selectedCategoryItems: LegacyEntity[];
};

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

function readString(entity: LegacyEntity | null, keys: string[]) {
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

function readObject(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readAverageRating(source: LegacyEntity | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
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

function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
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

function getSiteHref(url: string | null) {
  if (!url) {
    return null;
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function getHostnameLabel(url: string | null) {
  const href = getSiteHref(url);
  if (!href) {
    return null;
  }

  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function buildDescription(entity: LegacyEntity | null) {
  const description = entity ? resolveEntityDescription(entity) : null;
  if (description) {
    return description;
  }

  const url = readString(entity, ["url"]);
  if (url) {
    return `Track news, ratings, and shopper activity related to ${getHostnameLabel(url) ?? url} from the restored StingyMouse dataset.`;
  }

  return "This site route is now migrated into Next.js and wired to the existing StingyMouse backend data.";
}

function buildStatCards(entity: LegacyEntity | null, stats: LegacyStats | null, recentNews: LegacyEntity[]) {
  const social = readObject(entity, "social");
  const views = readObject(social, "views");
  const siteRating = readAverageRating(stats as LegacyEntity | null, "site_avg_rating");
  const newsRating = readAverageRating(
    stats as LegacyEntity | null,
    "site_news_aggr_avg_rating",
  );
  const watchings = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews = readNumber(social?.reviewcount) ?? 0;
  const viewsCount = readNumber(views?.count) ?? 0;

  return [
    {
      label: "Site Rating",
      value: siteRating !== null ? siteRating.toFixed(2) : "N/A",
      hint: "Average site review score",
    },
    {
      label: "News Rating",
      value: newsRating !== null ? newsRating.toFixed(2) : "N/A",
      hint: "Average score across related news",
    },
    {
      label: "Views",
      value: viewsCount.toLocaleString(),
      hint: "Recorded page views",
    },
    {
      label: "Related News",
      value: recentNews.length.toLocaleString(),
      hint: `${watchings.toLocaleString()} watchers • ${likes.toLocaleString()} likes • ${comments.toLocaleString()} comments • ${reviews.toLocaleString()} reviews`,
    },
  ];
}

function buildNewsPath(
  entityId: string,
  page: number,
  sort: string,
  includeCrawled: boolean,
) {
  const params = new URLSearchParams();
  if (page > 1) {
    params.set("page", String(page));
  }
  if (sort && sort !== "created_at") {
    params.set("sort", sort);
  }
  if (includeCrawled) {
    params.set("includeCrawled", "1");
  }

  const query = params.toString();
  return `/site-detail/${encodeURIComponent(entityId)}${query ? `?${query}` : ""}`;
}

function buildTabPath(
  entityId: string,
  view: "news" | "discussion" | "analytics" | "categories",
) {
  if (view === "news") {
    return `/site-detail/${encodeURIComponent(entityId)}`;
  }

  return `/site-detail/${encodeURIComponent(entityId)}/${view}`;
}

function renderNewsPanel(
  entityId: string,
  newsList: SiteNewsListBundle | null,
  currentNewsPage: number,
) {
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? "created_at";
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const pageSize = 10;
  const totalPages =
    totalCount && totalCount > 0 ? Math.max(Math.ceil(totalCount / pageSize), 1) : null;
  const previousHref =
    currentNewsPage > 1
      ? buildNewsPath(entityId, currentNewsPage - 1, sort, includeCrawled)
      : null;
  const nextHref =
    totalPages !== null
      ? currentNewsPage < totalPages
        ? buildNewsPath(entityId, currentNewsPage + 1, sort, includeCrawled)
        : null
      : items.length === pageSize
        ? buildNewsPath(entityId, currentNewsPage + 1, sort, includeCrawled)
        : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {[
            { label: "Recency", value: "created_at" },
            { label: "Popularity", value: "popular" },
          ].map((option) => {
            const active = option.value === sort;

            return (
              <Link
                key={option.value}
                href={buildNewsPath(entityId, 1, option.value, includeCrawled)}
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

          <Link
            href={buildNewsPath(entityId, 1, sort, !includeCrawled)}
            className={[
              "border px-4 py-2 text-sm font-medium transition",
              includeCrawled
                ? "border-[#0f3f47] bg-[#0f3f47] text-white"
                : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
            ].join(" ")}
          >
            Updates: {includeCrawled ? "On" : "Off"}
          </Link>
        </div>

        <div className="text-sm text-slate-500">
          {totalCount !== null
            ? `${totalCount.toLocaleString()} site news items`
            : `${items.length.toLocaleString()} loaded`}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
          No site-specific news came back from the backend for this view yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const id = resolveEntityId(item);
            const image =
              Array.isArray(item.media) && typeof item.media[0] === "string"
                ? item.media[0]
                : null;
            const title = typeof item.title === "string" ? item.title : "News";
            const itemName = readNestedName(item.Item);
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
                    {itemName ? <span>{itemName}</span> : null}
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

function renderDiscussionPanel(entity: LegacyEntity | null, experiences: EntityExperienceBundle | null) {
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
          { label: "Watchers", value: watchers.toLocaleString(), hint: "Users following this site" },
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
            These are the most common experience signals users have attached to this site.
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
              No experience tags have been recorded for this site yet.
            </div>
          )}
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">Your perspective</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The old app let signed-in users attach experience tags, reviews, and comments here.
          </p>

          {selfExperiences === null ? (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              Sign in to bring back your personal interaction state on this site.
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
                const label = readNestedName(entry.Experience) ?? `Tag ${index + 1}`;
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
              You do not have any saved experience tags on this site yet.
            </div>
          )}

          <div className="mt-6 rounded-[1.25rem] border border-[#e3f1f0] bg-[#fbfefe] px-4 py-4 text-sm leading-7 text-slate-600">
            Threaded discussion, full review feeds, and interaction controls are the next
            site-detail migration slice. This tab now restores the live community signals
            that are already available from the Nest backend.
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteDetailPage({
  entityId,
  entity,
  stats,
  recentNews,
  currentView,
  currentNewsPage,
  newsList,
  experiences,
  countData,
  ratingRecords,
  categories,
  selectedCategory,
  selectedCategoryItems,
}: SiteDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Site detail") : "Site detail";
  const images = resolveEntityImages(entity);
  const url = readString(entity, ["url"]);
  const href = getSiteHref(url);
  const hostname = getHostnameLabel(url);
  const wikiTitle = readString(entity, ["wiki_query_title"]);
  const description = buildDescription(entity);
  const statCards = buildStatCards(entity, stats, recentNews);
  const social = readObject(entity, "social");
  const views = readObject(social, "views");
  const heroStats = [
    {
      label: "watching",
      value: (readNumber(social?.watchings) ?? 0).toLocaleString(),
      kind: "watching",
    },
    {
      label: "rating",
      value: (() => {
        const rating = readAverageRating(social, "ratings");
        return rating !== null ? rating.toFixed(2) : "N/A";
      })(),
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
      value: (readNumber(views?.count) ?? 0).toLocaleString(),
      kind: "views",
    },
  ];

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Site Detail"
        title={title}
        subtitle={<DetailHeroStats stats={heroStats} />}
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <div className="grid gap-0 lg:grid-cols-[0.85fr_1.15fr]">
            <EntityImageCarousel
              images={images}
              alt={title}
              fit="contain"
              className="h-full"
              frameClassName="flex min-h-72 items-center justify-center bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)] p-8"
              imageClassName="max-h-52"
              emptyClassName="min-h-72 bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]"
              emptyLabel="Site"
            />

            <div className="space-y-6 p-8">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
                  Site Snapshot
                </p>
                <h2 className="text-3xl font-semibold text-slate-900">{title}</h2>
                <p className="text-sm leading-7 text-slate-600">{description}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
                  >
                    Visit {hostname ?? "Site"}
                  </a>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Website
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {hostname ?? "No website stored"}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Wikipedia Query
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {wikiTitle ?? "Not configured"}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Active Tab
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {currentView === "news"
                      ? "News"
                      : currentView === "discussion"
                        ? "Discussion"
                        : currentView === "categories"
                          ? "Categories"
                          : "Analytics"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">Signals</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                  {card.label}
                </p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">
                  {card.value}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{card.hint}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-6 sm:flex-row sm:flex-wrap">
          {[
            { key: "news", label: "News", href: buildNewsPath(entityId, currentNewsPage, newsList?.sort ?? "created_at", newsList?.includeCrawled ?? false) },
            { key: "categories", label: "Categories", href: buildTabPath(entityId, "categories") },
            { key: "discussion", label: "Discussion", href: buildTabPath(entityId, "discussion") },
            { key: "analytics", label: "Analytics", href: buildTabPath(entityId, "analytics") },
          ].map((tab) => {
            const active = tab.key === currentView;

            return (
              <Link
                key={tab.key}
                href={tab.href}
                className={[
                  "border px-4 py-2 text-sm font-medium transition",
                  active
                    ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                    : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
                ].join(" ")}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-6">
          {currentView === "news"
            ? renderNewsPanel(entityId, newsList, currentNewsPage)
            : currentView === "categories"
              ? (
                <SiteCategorySection
                  entityId={entityId}
                  categories={categories}
                  selectedCategory={selectedCategory}
                  selectedItems={selectedCategoryItems}
                />
              )
            : currentView === "discussion"
              ? renderDiscussionPanel(entity, experiences)
              : (
                <SiteAnalyticsSection
                  title={title}
                  stats={stats}
                  countData={countData}
                  ratingRecords={ratingRecords}
                />
              )}
        </div>
      </div>
    </section>
  );
}
