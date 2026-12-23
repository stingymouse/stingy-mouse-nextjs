import { notFound } from "next/navigation";

import { BrandDetailRouteClient } from "./brand-detail-route-client";
import { getDefaultBrandFamilyId } from "@/components/page/brand/brand-detail-helpers";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  buildEntityKeywordCandidates,
  getBrandCount,
  getBrandFamilies,
  getBrandLatestItems,
  getBrandLatestRatedItems,
  getBrandPopularItems,
  getBrandRecentNews,
  getFamilyBranchItems,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getBrandRatingStats,
  getEntityDetail,
  getEntityExperiences,
} from "@/lib/stingy-mouse-api";

export async function renderBrandDetailRoute(bid: string, rest?: string[]) {
  if (!isSafeEntityParam(bid)) {
    notFound();
  }

  const [rawView, rawFamilyId, rawYear] = rest ?? [];
  if (rawFamilyId && !isSafeEntityParam(rawFamilyId)) {
    notFound();
  }
  const currentView =
    rawView === "family" || rawView === "discussion" || rawView === "news"
      ? rawView
      : rawView === "analystics" || rawView === "analytics"
        ? "analytics"
        : "info";

  const entityPromise = getEntityDetail("brand", bid, true);
  const familiesPromise = getBrandFamilies(bid);
  const showOverviewItems = currentView === "info" || currentView === "discussion";
  const popularItemsPromise =
    showOverviewItems ? getBrandPopularItems(bid) : Promise.resolve([]);
  const latestItemsPromise =
    showOverviewItems ? getBrandLatestItems(bid) : Promise.resolve([]);
  const recentNewsPromise =
    currentView === "news" ? getBrandRecentNews(bid) : Promise.resolve([]);
  const experiencesPromise = getEntityExperiences(bid);
  const countDataPromise =
    currentView === "analytics" ? getBrandCount(bid) : Promise.resolve(null);
  const statsPromise =
    currentView === "analytics" ? getBrandRatingStats(bid) : Promise.resolve(null);
  const latestRatedItemsPromise =
    currentView === "analytics" ? getBrandLatestRatedItems(bid) : Promise.resolve([]);

  const [entity, families] = await Promise.all([entityPromise, familiesPromise]);
  const selectedFamilyId =
    currentView === "family"
      ? rawFamilyId ?? getDefaultBrandFamilyId(families)
      : null;
  const selectedYear = currentView === "family" ? rawYear ?? null : null;
  const keywordCandidates = currentView === "analytics" ? buildEntityKeywordCandidates(entity) : [];

  const [
    popularItems,
    latestItems,
    recentNews,
    familyItems,
    experiences,
    countData,
    stats,
    latestRatedItems,
    trendData,
    keywordNews,
  ] = await Promise.all([
    popularItemsPromise,
    latestItemsPromise,
    recentNewsPromise,
    currentView === "family" && selectedFamilyId
      ? getFamilyBranchItems(selectedFamilyId)
      : Promise.resolve([]),
    experiencesPromise,
    countDataPromise,
    statsPromise,
    latestRatedItemsPromise,
    keywordCandidates.length
      ? getKeywordTrendByCandidates(keywordCandidates)
      : Promise.resolve(null),
    keywordCandidates.length
      ? getKeywordNewsByCandidates(keywordCandidates)
      : Promise.resolve(null),
  ]);

  return (
    <BrandDetailRouteClient
      entityId={bid}
      initialEntity={entity}
      initialFamilies={families}
      initialPopularItems={popularItems}
      initialLatestItems={latestItems}
      initialRecentNews={recentNews}
      initialSelectedFamilyId={selectedFamilyId}
      initialSelectedYear={selectedYear}
      initialFamilyItems={familyItems}
      initialExperiences={experiences}
      initialCountData={countData}
      initialStats={stats}
      initialLatestRatedItems={latestRatedItems}
      initialTrendData={trendData}
      initialKeywordNews={keywordNews}
      currentView={currentView}
    />
  );
}
