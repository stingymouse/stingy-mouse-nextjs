import {
  buildTrendOption,
  readAggregateCount,
  readAverageRating,
  readNumber,
  readObject,
  readString,
} from "@/components/page/shared/entity-detail-format";
import { EntityRecord } from "@/lib/stingy-mouse-api";
import { normalizeHttpHref } from "@/lib/utils";

export function getSiteHref(url: string | null) {
  return normalizeHttpHref(url);
}

export function buildSiteReferenceHrefs(entity: EntityRecord | null) {
  const url = readString(entity, ["url"]);
  const wikiTitle = readString(entity, ["wiki_query_title"]);

  return {
    href: getSiteHref(url),
    wikiHref: wikiTitle
      ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`
      : null,
  };
}

export function readSiteSocialSummary(entity: EntityRecord | null) {
  const social = readObject(entity, "social");
  const views = readObject(social, "views");
  const commentCount = readNumber(social?.commentcount) ?? 0;
  const reviewCount =
    readAggregateCount(social, "ratings") ?? (readNumber(social?.reviewcount) ?? 0);
  const rating = readAverageRating(social, "ratings");

  return {
    commentCount,
    discussionCount: commentCount,
    reviewCount,
    rating,
    watchers: readNumber(social?.watchings) ?? 0,
    likes: readNumber(social?.likecount) ?? 0,
    viewCount: readNumber(views?.count) ?? 0,
  };
}

export function buildSiteHeroStats(entity: EntityRecord | null) {
  const { commentCount, reviewCount, rating, watchers, viewCount } =
    readSiteSocialSummary(entity);

  return [
    {
      label: "bookmarks",
      value: watchers.toLocaleString(),
      kind: "bookmarks" as const,
    },
    {
      label: "rating",
      value: rating !== null ? rating.toFixed(2) : "N/A",
      kind: "rating" as const,
      count: reviewCount,
    },
    {
      label: "comments",
      value: commentCount.toLocaleString(),
      kind: "comments" as const,
    },
    {
      label: "views",
      value: viewCount.toLocaleString(),
      kind: "views" as const,
    },
  ];
}

export type SiteDetailView = "news" | "discussion" | "analytics" | "categories";
export type SitePrimaryTab = "categories" | "analytics" | "news";

export function resolveSiteActiveTab(view: string | undefined): SiteDetailView {
  switch (view) {
    case "news":
    case "discussion":
    case "analytics":
      return view;
    default:
      return "categories";
  }
}

export function resolveSitePrimaryTab(view: SiteDetailView): SitePrimaryTab {
  if (view === "analytics" || view === "news") {
    return view;
  }
  return "categories";
}

export function buildSiteDetailDerivedData(params: {
  entity: EntityRecord | null;
  currentView: SiteDetailView;
  trendData: EntityRecord | null;
}) {
  const social = readSiteSocialSummary(params.entity);

  return {
    ...buildSiteReferenceHrefs(params.entity),
    heroStats: buildSiteHeroStats(params.entity),
    trendOption: buildTrendOption(params.trendData),
    activeTab: resolveSitePrimaryTab(params.currentView),
    discussionCount: social.discussionCount,
  };
}
