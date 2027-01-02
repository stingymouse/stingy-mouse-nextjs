import type { BrandDetailView } from "@/components/page/brand/brand-detail-helpers";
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

export function getHref(url: string | null) {
  return normalizeHttpHref(url);
}

export function buildBrandReferenceHrefs(entity: EntityRecord | null, title: string) {
  const url = readString(entity, ["url"]);
  const href = getHref(url);
  const wikiTitle = readString(entity, ["wiki_query_title"]);
  const crunchbaseTitle = readString(entity, ["crunchbase_query_title"]);

  return {
    href,
    wikiHref: wikiTitle
      ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`
      : null,
    crunchbaseHref: crunchbaseTitle
      ? `https://www.crunchbase.com/organization/${encodeURIComponent(crunchbaseTitle)}`
      : title
        ? `https://www.crunchbase.com/organization/${encodeURIComponent(title.toLowerCase())}`
        : null,
  };
}

export function readBrandSocialSummary(entity: EntityRecord | null) {
  const social = readObject(entity, "social");
  const siteRating = readAverageRating(social, "ratings");
  const views = readObject(social, "views");
  const watchers = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews =
    readAggregateCount(social, "ratings") ?? (readNumber(social?.reviewcount) ?? 0);
  const viewCount = readNumber(views?.count) ?? 0;

  return {
    siteRating,
    watchers,
    likes,
    comments,
    reviews,
    viewCount,
    discussionCount: comments,
  };
}

export function buildBrandHeroStats(entity: EntityRecord | null) {
  const { siteRating, watchers, comments, reviews, viewCount } =
    readBrandSocialSummary(entity);

  return [
    { label: "bookmarks", value: watchers.toLocaleString(), kind: "bookmarks" as const },
    {
      label: "rating",
      value: siteRating !== null ? siteRating.toFixed(2) : "N/A",
      kind: "rating" as const,
      count: reviews,
    },
    { label: "comments", value: comments.toLocaleString(), kind: "comments" as const },
    { label: "views", value: viewCount.toLocaleString(), kind: "views" as const },
  ];
}

export type BrandPrimaryTab = "general" | "catalog" | "analytics" | "news";

export function resolveBrandActiveTab(
  currentView: BrandDetailView,
): BrandPrimaryTab {
  if (currentView === "catalog" || currentView === "family") {
    return "catalog";
  }
  if (currentView === "analytics" || currentView === "news") {
    return currentView;
  }
  return "general";
}

export function buildBrandDetailDerivedData(params: {
  entity: EntityRecord | null;
  currentView: BrandDetailView;
  title: string;
  trendData?: EntityRecord | null;
}) {
  const social = readBrandSocialSummary(params.entity);

  return {
    ...buildBrandReferenceHrefs(params.entity, params.title),
    trendOption: buildTrendOption(params.trendData ?? null),
    activeTab: resolveBrandActiveTab(params.currentView),
    discussionCount: social.discussionCount,
    heroStats: buildBrandHeroStats(params.entity),
  };
}
