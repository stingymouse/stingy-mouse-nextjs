import type { Metadata } from "next";
import { Suspense } from "react";

import { UserWatchlistHubPageClient } from "@/components/page/user/user-watchlist-hub-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Brand bookmarks",
  "Track your bookmarked brands and their latest deals on StingyMouse.",
);

export default function BrandWatchlistPage() {
  return (
    <Suspense fallback={null}>
      <UserWatchlistHubPageClient initialTab="brand" />
    </Suspense>
  );
}
