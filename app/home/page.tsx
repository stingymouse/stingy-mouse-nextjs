import { HomeAnalyticsSection } from "@/components/page/home/home-analytics-section";
import { getHomeDashboardData } from "@/lib/stingy-mouse-api";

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
