import { notFound } from "next/navigation";

import { NewsDetailRouteClient } from "./news-detail-route-client";
import { isSafeEntityParam } from "@/lib/entity-param";
import {
  getEntityExperiences,
  getNewsAnalyticsBundle,
  getNewsDetail,
} from "@/lib/stingy-mouse-api";

export async function renderNewsDetailRoute(nid: string, rawView: string | undefined) {
  if (!isSafeEntityParam(nid)) {
    notFound();
  }

  const currentView =
    rawView === "discussion" || rawView === "analytics" ? rawView : "overview";
  // Discussion is visible beneath both tabs.
  const entityPromise = getNewsDetail(nid, true);
  const experiencesPromise = getEntityExperiences(nid);

  const entity = await entityPromise;

  const [analytics, experiences] = await Promise.all([
    currentView === "analytics" && entity
      ? getNewsAnalyticsBundle(entity)
      : Promise.resolve(null),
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
