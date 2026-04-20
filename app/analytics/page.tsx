import { AnalyticsOverviewPage } from "@/components/page/analytics/analytics-overview-page";
import { getPopularEntities } from "@/lib/stingy-mouse-api";

export default async function AnalyticsPage() {
  const [sites, brands] = await Promise.all([
    getPopularEntities("site"),
    getPopularEntities("brand"),
  ]);

  return <AnalyticsOverviewPage sites={sites} brands={brands} />;
}
