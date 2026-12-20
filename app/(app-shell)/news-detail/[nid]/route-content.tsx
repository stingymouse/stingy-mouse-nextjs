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
  // Start experiences fetch in parallel with entity detail (Discussion renders on overview too)
  const entityPromise = getNewsDetail(nid, true);
  const experiencesPromise =
    currentView === "overview" || currentView === "discussion"
      ? getEntityExperiences(nid)
      : Promise.resolve(null as EntityExperienceBundle | null);

  const entity = await entityPromise;

  const [analytics, experiences] = await Promise.all([
    currentView === "analytics"
      ? getNewsAnalyticsBundle(entity)
      : Promise.resolve(emptyAnalytics),
    experiencesPromise,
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
