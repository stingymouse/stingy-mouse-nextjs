import type { Metadata } from "next";

import { UserWatchlistPageClient } from "@/components/page/user/user-watchlist-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Watchlist",
  "Track your watched items, price alerts, and price history on StingyMouse.",
);

export default function WatchlistPage() {
  return <UserWatchlistPageClient />;
}