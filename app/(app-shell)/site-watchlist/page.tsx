import type { Metadata } from "next";

import { UserSiteWatchlistPageClient } from "@/components/page/user/user-site-watchlist-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Site watchlist",
  "Track the sites you watch and their latest news on StingyMouse.",
);

export default function SiteWatchlistPage() {
  return <UserSiteWatchlistPageClient />;
}