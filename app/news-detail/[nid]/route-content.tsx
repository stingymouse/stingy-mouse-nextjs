import { NewsDetailPage } from "@/components/page/news/news-detail-page";
import {
  EntityExperienceBundle,
  NewsAnalyticsBundle,
  getEntityExperiences,
  getNewsAnalyticsBundle,
  getNewsDetail,
} from "@/lib/stingy-mouse-api";

const emptyAnalytics: NewsAnalyticsBundle = {
  itemStats: null,
  siteStats: null,
  pricingRecords: [],
  recentSiteNews: [],
};

export async function renderNewsDetailRoute(nid: string, rawView: string | undefined) {
  const currentView =
    rawView === "discussion" || rawView === "analytics" ? rawView : "overview";
  // Always track view regardless of which tab is being viewed
  const entity = await getNewsDetail(nid, true);

  const [analytics, experiences] = await Promise.all([
    currentView === "analytics"
      ? getNewsAnalyticsBundle(entity)
      : Promise.resolve(emptyAnalytics),
    currentView === "discussion"
      ? getEntityExperiences(nid)
      : Promise.resolve(null as EntityExperienceBundle | null),
  ]);

  return (
    <NewsDetailPage
      entityId={nid}
      entity={entity}
      analytics={analytics}
      experiences={experiences}
      currentView={currentView}
    />
  );
}
