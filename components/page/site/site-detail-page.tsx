import Image from "next/image";
import Link from "next/link";
import { Button } from "antd";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { NewsListControls } from "@/components/page/news/news-list-controls";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { SiteAnalyticsSection } from "@/components/page/site/site-analytics-section";
import { SiteCategorySection } from "@/components/page/site/site-category-section";
import { SiteDiscussionPanel } from "@/components/page/site/site-discussion-panel";
import { SiteDetailTabs } from "@/components/page/site/site-detail-tabs";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MouseRatingDisplay } from "@/components/page/shared/mouse-rating-display";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  SiteNewsListBundle,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SiteDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  stats: StatsRecord | null;
  recentNews: EntityRecord[];
  currentView: "news" | "discussion" | "analytics" | "categories";
  currentNewsPage: number;
  newsList: SiteNewsListBundle | null;
  experiences: EntityExperienceBundle | null;
  countData: EntityRecord | null;
  ratingRecords: EntityRecord[];
  scoreGroup: StatsRecord | null;
  analyticsExperiences: EntityExperienceBundle | null;
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
  categories: EntityRecord[];
  selectedCategory: EntityRecord | null;
  selectedCategoryItems: EntityRecord[];
  isPreview?: boolean;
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

function readString(entity: EntityRecord | null, keys: string[]) {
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

function readObject(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function readAverageRating(source: EntityRecord | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readAggregateCount(source: EntityRecord | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const count = root ? readNumber(root._count) : null;
  return count !== null ? count : null;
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

function readNewsAverageRating(entity: EntityRecord) {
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


function readNewsRatingCount(entity: EntityRecord) {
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

function getSiteHref(url: string | null) {
  if (!url) {
    return null;
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function readTrendPoints(payload: EntityRecord | null) {
  if (
    payload &&
    "default" in payload &&
    typeof payload.default === "object" &&
    payload.default &&
    "timelineData" in payload.default &&
    Array.isArray(payload.default.timelineData)
  ) {
    const timelineData = payload.default.timelineData as EntityRecord[];
    // Filter to only show last 2 years of trend data
    return filterTrendDataToTwoYears(timelineData);
  }

  return [];
}

function filterTrendDataToTwoYears(timelineData: EntityRecord[]) {
  if (!timelineData.length) {
    return timelineData;
  }

  const now = new Date();
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(now.getFullYear() - 2);

  return timelineData.filter((point) => {
    const formattedTime =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime
        : null;

    if (!formattedTime) {
      return false;
    }

    // Parse "Jan 2020" or "Jan 1, 2020" format
    try {
      // Try parsing as "Mon Year" or "Mon D, Year"
      const date = new Date(formattedTime);
      return !Number.isNaN(date.getTime()) && date >= twoYearsAgo;
    } catch {
      return false;
    }
  });
}

function buildTrendOption(payload: EntityRecord | null) {
  const points = readTrendPoints(payload);
  if (!points.length) {
    return null;
  }

  const labels: string[] = [];
  const values: number[] = [];

  for (const point of points) {
    const label =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime
        : null;
    const rawValue =
      "value" in point && Array.isArray(point.value)
        ? point.value[0]
        : "formattedValue" in point && Array.isArray(point.formattedValue)
          ? point.formattedValue[0]
          : null;
    const numericValue =
      typeof rawValue === "number"
        ? rawValue
        : typeof rawValue === "string"
          ? Number(rawValue.replace(/[^\d.-]/g, ""))
          : null;

    if (label && numericValue !== null && Number.isFinite(numericValue)) {
      labels.push(label);
      values.push(numericValue);
    }
  }

  if (!labels.length) {
    return null;
  }

  return {
    grid: {
      top: 16,
      left: 24,
      right: 12,
      bottom: 24,
      containLabel: true,
    },
    tooltip: { trigger: "axis" },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: labels,
      axisLabel: { color: "#5f99a0" },
    },
    yAxis: {
      type: "value",
      axisLabel: { color: "#5f99a0" },
      splitLine: { lineStyle: { color: "#d9f0f0" } },
    },
    series: [
      {
        data: values,
        type: "bar",
        barMaxWidth: 28,
        itemStyle: { color: "#4dbfc5" },
      },
    ],
  } satisfies Record<string, unknown>;
}

function readKeywordArticles(payload: EntityRecord | null) {
  if (payload && "articles" in payload && Array.isArray(payload.articles)) {
    return payload.articles as EntityRecord[];
  }

  return [];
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

function renderNewsPanel(
  entityId: string,
  newsList: SiteNewsListBundle | null,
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
    href: buildNewsPath(entityId, 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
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
      <NewsListControls
        sortOptions={sortOptions}
        groupLabel="Sort"
        updatesLabel="Auto posted"
        onLabel="Shown"
        offLabel="Hidden"
        includeCrawled={includeCrawled}
        toggleHref={buildNewsPath(entityId, 1, sort, !includeCrawled)}
      />

      {items.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-6 py-12 text-center text-sm leading-7 text-slate-600">
          No site news is available for this view yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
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
            const siteName = readNestedName(item.Site);
            const itemName = readNestedName(item.Item);
            const created = formatRelativeDate(
              typeof item.created_at === "string" ? item.created_at : null,
            );
            const averageRating = readNewsAverageRating(item);
            const ratingCount = readNewsRatingCount(item);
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
                    <Image
                      src={image}
                      alt={title}
                      width={120}
                      height={80}
                      unoptimized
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

export function SiteDetailPage({
  entityId,
  entity,
  stats,
  currentView,
  currentNewsPage,
  newsList,
  experiences,
  countData,
  ratingRecords,
  scoreGroup,
  analyticsExperiences,
  trendData,
  keywordNews,
  categories,
  selectedCategory,
  selectedCategoryItems,
  isPreview = false,
}: SiteDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Site detail") : "Site detail";
  const images = resolveEntityImages(entity);
  const url = readString(entity, ["url"]);
  const href = getSiteHref(url);
  const wikiTitle = readString(entity, ["wiki_query_title"]);
  const wikiHref = wikiTitle
    ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`
    : null;
  const trendOption = buildTrendOption(trendData);
  const recentArticles = readKeywordArticles(keywordNews).slice(0, 8);
  const social = readObject(entity, "social");
  const views = readObject(social, "views");
  const commentCount = readNumber(social?.commentcount) ?? 0;
  const discussionCount = commentCount;
  const reviewCount = readAggregateCount(social, "ratings") ?? (readNumber(social?.reviewcount) ?? 0);
  const dimTargetId = `site-detail-content-${entityId}`;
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
      value: (readNumber(views?.count) ?? 0).toLocaleString(),
      kind: "views",
    },
  ];
  const activeTab =
    currentView === "discussion"
      ? "discussion"
      : currentView === "analytics"
        ? "analytics"
        : "news";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);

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
            <span>This site is unpublished</span>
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
                      images={images}
                      alt={title}
                      fit="contain"
                      className="h-full"
                      frameClassName="flex min-h-[25rem] items-center justify-center border border-[#d4f1f1] bg-white p-5"
                      imageClassName="max-h-[23rem]"
                      emptyClassName="min-h-[25rem] border border-dashed border-[#d4f1f1] bg-[#f7fcfc]"
                      emptyLabel="Site"
                    />
                    <div className="space-y-3">
                      {href ? (
                        <Button
                          block
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11 !rounded-none !border-slate-200 !bg-white !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
                        >
                          Website
                        </Button>
                      ) : null}
                      {wikiHref ? (
                        <Button
                          block
                          href={wikiHref}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11 !rounded-none !border-slate-200 !bg-white !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
                        >
                          Wikipedia
                        </Button>
                      ) : null}
                    </div>
                    {showInteractivePanels ? (
                      <EntitySocialActions
                        entityId={entityId}
                        entityType="site"
                        className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-0 shadow-none"
                      />
                    ) : null}
                  </div>
                </div>

                <div className="min-w-0 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <h1 className="min-w-0 flex-1 text-3xl font-semibold tracking-[-0.03em] text-slate-900 sm:text-[2.35rem]">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="transition hover:text-[#00a3a8]"
                          >
                            {title}
                          </a>
                        ) : (
                          title
                        )}
                      </h1>
                      {showInteractivePanels ? (
                        <EntityManagementPanel
                          kind="site"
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
                        <DetailHeroStats
                          stats={heroStats}
                          entityId={entityId}
                          entityType="site"
                        />
                      </div>
                    </div>
                  </div>

                    <div data-edit-dim={dimTargetId} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                      <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                          Recent News
                        </p>
                        <div className="mt-4">
                          {recentArticles.length > 0 ? (
                            <ul className="space-y-4">
                              {recentArticles.map((article, index) => {
                                const articleTitle =
                                  "title" in article && typeof article.title === "string"
                                    ? article.title
                                    : `Article ${index + 1}`;
                                const articleUrl =
                                  "url" in article && typeof article.url === "string"
                                    ? article.url
                                    : null;
                                const isExternal = articleUrl && /^https?:\/\//i.test(articleUrl);
                                const articleId = resolveEntityId(article);
                                const articleHref = articleId
                                  ? `/news-detail/${encodeURIComponent(articleId)}`
                                  : null;

                                return (
                                  <li key={index} className="flex gap-3">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#007f88]" />
                                    <div className="min-w-0">
                                      {isExternal ? (
                                        <a
                                          href={articleUrl!}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-sm font-medium text-slate-900 transition hover:text-[#007f88]"
                                        >
                                          {articleTitle}
                                        </a>
                                      ) : articleHref ? (
                                        <Link
                                          href={articleHref}
                                          className="text-sm font-medium text-slate-900 transition hover:text-[#007f88]"
                                        >
                                          {articleTitle}
                                        </Link>
                                      ) : (
                                        <span className="text-sm font-medium text-slate-900">
                                          {articleTitle}
                                        </span>
                                      )}
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <div className="flex min-h-28 items-center justify-center border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-6 text-center text-sm leading-6 text-slate-500">
                              No recent news is available for this site yet.
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                          Trends
                        </p>
                        <h3 className="mt-2 text-base font-semibold text-slate-900">
                          Google Search
                        </h3>
                        <div className="mt-4">
                          <EChartsSurface
                            option={trendOption}
                            height={320}
                            emptyMessage="Trend data is not available yet for this site."
                          />
                        </div>
                      </div>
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
              <SiteDetailTabs
                entityId={entityId}
                activeTab={activeTab}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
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
              ? (
                <SiteDiscussionPanel
                  entityId={entityId}
                  initialExperiences={experiences}
                />
              )
              : (
                <SiteAnalyticsSection
                  title={title}
                  stats={stats}
                  countData={countData}
                  ratingRecords={ratingRecords}
                  scoreGroup={scoreGroup}
                  analyticsExperiences={analyticsExperiences}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
