import type { Metadata } from "next";
import { Suspense } from "react";

import { UserWatchlistHubPageClient } from "@/components/page/user/user-watchlist-hub-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Bookmarks & Alerts",
  "Manage your bookmarked items, price charts, site bookmarks, and brand bookmarks on StingyMouse.",
);

export default function BookmarksPage() {
  return (
    <Suspense fallback={null}>
      <UserWatchlistHubPageClient />
    </Suspense>
  );
}
