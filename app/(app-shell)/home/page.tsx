import type { Metadata } from "next";

import { HomeAnalyticsSection } from "@/components/page/home/home-analytics-section";
import { getHomeMacroSnapshot } from "@/lib/macro-data";
import { buildPageMetadata } from "@/lib/metadata";
import { getHomeDashboardData } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Home",
  "Live deal activity, trending items, top stores and brands, BLS inflation & retail prices, and global USD purchasing power on StingyMouse.",
);

export default async function HomePage() {
  const [dashboardData, macro] = await Promise.all([
    getHomeDashboardData(),
    getHomeMacroSnapshot(),
  ]);

  return (
    <section>
      <HomeAnalyticsSection data={dashboardData} macro={macro} />
    </section>
  );
}
