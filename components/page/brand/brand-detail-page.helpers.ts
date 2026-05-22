import {
  buildBrandPath,
  getDefaultBrandFamilyId,
} from "@/components/page/brand/brand-detail-helpers";
import {
  buildTrendOption,
  readAggregateCount,
  readAverageRating,
  readNumber,
  readObject,
  readString,
} from "@/components/page/shared/entity-detail-format";
import { EntityRecord } from "@/lib/stingy-mouse-api";

export function getHref(url: string | null) {
  if (!url) {
    return null;
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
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
  const { siteRating, watchers, likes, comments, reviews, viewCount } =
    readBrandSocialSummary(entity);

  return [
    { label: "watching", value: watchers.toLocaleString(), kind: "watching" as const },
    {
      label: "rating",
      value: siteRating !== null ? siteRating.toFixed(2) : "N/A",
      kind: "rating" as const,
      count: reviews,
    },
    { label: "likes", value: likes.toLocaleString(), kind: "likes" as const },
    { label: "comments", value: comments.toLocaleString(), kind: "comments" as const },
    { label: "views", value: viewCount.toLocaleString(), kind: "views" as const },
  ];
}

export function resolveBrandActiveTab(
  currentView: "info" | "family" | "discussion" | "analytics",
): "family" | "discussion" | "analytics" {
  return currentView === "discussion"
    ? "discussion"
    : currentView === "analytics"
      ? "analytics"
      : "family";
}

export function buildBrandFamilyHref(
  entityId: string,
  families: EntityRecord[],
  selectedFamilyId: string | null,
  selectedYear: string | null,
) {
  const defaultFamilyId = getDefaultBrandFamilyId(families);
  return buildBrandPath(
    entityId,
    "family",
    selectedFamilyId ?? defaultFamilyId,
    selectedYear,
  );
}

export function buildBrandDetailDerivedData(params: {
  entityId: string;
  entity: EntityRecord | null;
  families: EntityRecord[];
  selectedFamilyId: string | null;
  selectedYear: string | null;
  currentView: "info" | "family" | "discussion" | "analytics";
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
  title: string;
}) {
  const social = readBrandSocialSummary(params.entity);

  return {
    ...buildBrandReferenceHrefs(params.entity, params.title),
    trendOption: buildTrendOption(params.trendData),
    activeTab: resolveBrandActiveTab(params.currentView),
    familyHref: buildBrandFamilyHref(
      params.entityId,
      params.families,
      params.selectedFamilyId,
      params.selectedYear,
    ),
    discussionCount: social.discussionCount,
    heroStats: buildBrandHeroStats(params.entity),
  };
}
