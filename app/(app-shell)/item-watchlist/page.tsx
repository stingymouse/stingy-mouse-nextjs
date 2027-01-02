import type { Metadata } from "next";
import { Suspense } from "react";

import { UserWatchlistHubPageClient } from "@/components/page/user/user-watchlist-hub-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Watched items",
  "Track your watched items, price alerts, and price history on StingyMouse.",
);

export default function ItemWatchlistPage() {
  return (
    <Suspense fallback={null}>
      <UserWatchlistHubPageClient initialTab="item" />
    </Suspense>
  );
}
