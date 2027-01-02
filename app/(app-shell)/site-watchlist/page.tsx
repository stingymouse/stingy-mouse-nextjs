import type { Metadata } from "next";
import { Suspense } from "react";

import { UserWatchlistHubPageClient } from "@/components/page/user/user-watchlist-hub-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Site bookmarks",
  "Track your bookmarked sites, site alerts, and latest deals on StingyMouse.",
);

export default function SiteWatchlistPage() {
  return (
    <Suspense fallback={null}>
      <UserWatchlistHubPageClient initialTab="site" />
    </Suspense>
  );
}
