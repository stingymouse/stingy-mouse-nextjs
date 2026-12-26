import { notFound } from "next/navigation";

import {
  getBrandAnalyticsData,
  getBrandCatalogData,
  getBrandOverviewData,
} from "@/components/page/brand/brand-detail-data";
import {
  getDefaultBrandFamilyId,
  type BrandDetailView,
} from "@/components/page/brand/brand-detail-helpers";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  buildEntityKeywordCandidates,
  getBrandFamilies,
  getBrandRecentNews,
  getEntityDetail,
  getEntityExperiences,
  getFamilyBranchItems,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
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
  const currentView: BrandDetailView =
    rawView === "family" ||
    rawView === "discussion" ||
    rawView === "news" ||
    rawView === "catalog"
      ? rawView
      : rawView === "analystics" || rawView === "analytics"
        ? "analytics"
        : "info";

  const entityPromise = getEntityDetail("brand", bid, true);
  const familiesPromise = getBrandFamilies(bid);
  const showOverviewItems = currentView === "info" || currentView === "discussion";
  const overviewPromise = showOverviewItems ? getBrandOverviewData(bid) : null;
  const catalogPromise = currentView === "catalog" ? getBrandCatalogData(bid, 1, "year") : null;
  const recentNewsPromise = currentView === "news" ? getBrandRecentNews(bid) : [];
  const experiencesPromise = getEntityExperiences(bid);
  const analyticsPromise = currentView === "analytics" ? getBrandAnalyticsData(bid) : null;
  const familySelectionPromise =
    currentView === "family"
      ? familiesPromise.then(async (families) => {
          const selectedFamilyId = rawFamilyId ?? getDefaultBrandFamilyId(families);
          const familyItems = selectedFamilyId
            ? await getFamilyBranchItems(selectedFamilyId)
            : [];
          return { selectedFamilyId, familyItems };
        })
      : null;

  const entity = await entityPromise;
  const keywordCandidates = buildEntityKeywordCandidates(entity);

  const [
    families,
    overview,
    catalog,
    recentNews,
    familySelection,
    experiences,
    analytics,
    trendData,
    keywordNews,
  ] = await Promise.all([
    familiesPromise,
    overviewPromise,
    catalogPromise,
    recentNewsPromise,
    familySelectionPromise,
    experiencesPromise,
    analyticsPromise,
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
      initialPopularItems={overview?.popularItems ?? []}
      initialLatestItems={overview?.latestItems ?? []}
      initialCatalog={catalog}
      initialRecentNews={recentNews}
      initialSelectedFamilyId={familySelection?.selectedFamilyId ?? null}
      initialSelectedYear={currentView === "family" ? (rawYear ?? null) : null}
      initialFamilyItems={familySelection?.familyItems ?? []}
      initialExperiences={experiences}
      initialCountData={analytics?.countData ?? null}
      initialStats={analytics?.stats ?? null}
      initialLatestRatedItems={analytics?.latestRatedItems ?? []}
      initialScoreGroup={analytics?.scoreGroup ?? null}
      initialTrendData={trendData}
      initialKeywordNews={keywordNews}
      currentView={currentView}
    />
  );
}
