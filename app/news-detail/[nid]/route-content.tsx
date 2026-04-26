import { headers } from "next/headers";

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

function isSameNewsDetailReferer(referer: string | null, nid: string) {
  if (!referer) {
    return false;
  }

  try {
    const pathname = new URL(referer).pathname;
    const basePath = `/news-detail/${encodeURIComponent(nid)}`;
    return pathname === basePath || pathname.startsWith(`${basePath}/`);
  } catch {
    return false;
  }
}

function shouldSuppressTrackedViewForNewsTabSwitch(
  referer: string | null,
  nid: string,
  isRscRequest: boolean,
  fetchDestination: string | null,
  fetchMode: string | null,
) {
  if (!isSameNewsDetailReferer(referer, nid)) {
    return false;
  }

  if (fetchDestination === "document" || fetchMode === "navigate") {
    return false;
  }

  return isRscRequest || fetchDestination === "empty";
}

export async function renderNewsDetailRoute(nid: string, rawView: string | undefined) {
  const currentView =
    rawView === "discussion" || rawView === "analytics" ? rawView : "overview";
  const headerStore = await headers();
  const shouldTrackView = !shouldSuppressTrackedViewForNewsTabSwitch(
    headerStore.get("referer"),
    nid,
    headerStore.get("rsc") === "1",
    headerStore.get("sec-fetch-dest"),
    headerStore.get("sec-fetch-mode"),
  );

  const entity = await getNewsDetail(nid, shouldTrackView);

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
