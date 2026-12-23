import { notFound } from "next/navigation";

import { getBrandAnalyticsData, getBrandOverviewData } from "@/components/page/brand/brand-detail-data";
import { getDefaultBrandFamilyId } from "@/components/page/brand/brand-detail-helpers";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  getBrandFamilies,
  getBrandRecentNews,
  getEntityDetail,
  getEntityExperiences,
  getFamilyBranchItems,
} from "@/lib/stingy-mouse-api";
import { BrandDetailRouteClient } from "./brand-detail-route-client";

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
  const overviewPromise = showOverviewItems ? getBrandOverviewData(bid) : null;
  const recentNewsPromise =
    currentView === "news" ? getBrandRecentNews(bid) : [];
  const experiencesPromise = getEntityExperiences(bid);
  const analyticsPromise = currentView === "analytics" ? getBrandAnalyticsData(bid, entityPromise) : null;
  const familySelectionPromise = currentView === "family"
    ? familiesPromise.then(async (families) => {
        const selectedFamilyId = rawFamilyId ?? getDefaultBrandFamilyId(families);
        const familyItems = selectedFamilyId ? await getFamilyBranchItems(selectedFamilyId) : [];
        return { selectedFamilyId, familyItems };
      })
    : null;

  const [
    entity,
    families,
    overview,
    recentNews,
    familySelection,
    experiences,
    analytics,
  ] = await Promise.all([
    entityPromise,
    familiesPromise,
    overviewPromise,
    recentNewsPromise,
    familySelectionPromise,
    experiencesPromise,
    analyticsPromise,
  ]);

  return (
    <BrandDetailRouteClient
      entityId={bid}
      initialEntity={entity}
      initialFamilies={families}
      initialPopularItems={overview?.popularItems ?? []}
      initialLatestItems={overview?.latestItems ?? []}
      initialRecentNews={recentNews}
      initialSelectedFamilyId={familySelection?.selectedFamilyId ?? null}
      initialSelectedYear={currentView === "family" ? rawYear ?? null : null}
      initialFamilyItems={familySelection?.familyItems ?? []}
      initialExperiences={experiences}
      initialCountData={analytics?.countData ?? null}
      initialStats={analytics?.stats ?? null}
      initialLatestRatedItems={analytics?.latestRatedItems ?? []}
      initialTrendData={analytics?.trendData ?? null}
      initialKeywordNews={analytics?.keywordNews ?? null}
      currentView={currentView}
    />
  );
}
