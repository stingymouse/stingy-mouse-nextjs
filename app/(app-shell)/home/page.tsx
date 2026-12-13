import type { Metadata } from "next";

import { HomeAnalyticsSection } from "@/components/page/home/home-analytics-section";
import { buildPageMetadata } from "@/lib/metadata";
import { getHomeDashboardData } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Home",
  "Live deal activity, trending items, top stores and brands, and macro pricing context on StingyMouse.",
);

export default async function HomePage() {
  const { news, items, sites, brands, events, ...dashboardData } = await getHomeDashboardData();

  return (
    <section>
      <HomeAnalyticsSection
        data={{ news, items, sites, brands, events, ...dashboardData }}
      />
    </section>
  );
}
