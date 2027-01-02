import type { Metadata } from "next";
import { Suspense } from "react";

import { UserWatchlistHubPageClient } from "@/components/page/user/user-watchlist-hub-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Bookmarks & Alerts",
  "Manage your watched items, price alerts, site bookmarks, and brand bookmarks on StingyMouse.",
);

export default function WatchlistPage() {
  return (
    <Suspense fallback={null}>
      <UserWatchlistHubPageClient />
    </Suspense>
  );
}
