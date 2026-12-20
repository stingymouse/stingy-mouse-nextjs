import { notFound } from "next/navigation";

import { NewsDetailRouteClient } from "./news-detail-route-client";
import { isSafeEntityParam } from "@/lib/entity-param";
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
  if (!isSafeEntityParam(nid)) {
    notFound();
  }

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
    <NewsDetailRouteClient
      entityId={nid}
      initialEntity={entity}
      initialAnalytics={analytics}
      initialExperiences={experiences}
      currentView={currentView}
    />
  );
}
