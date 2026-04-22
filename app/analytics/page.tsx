import { AnalyticsOverviewPage } from "@/components/page/analytics/analytics-overview-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { getPopularEntities } from "@/lib/stingy-mouse-api";

export default async function AnalyticsPage() {
  const locale = await getRequestLocale();
  const [sites, brands] = await Promise.all([
    getPopularEntities("site"),
    getPopularEntities("brand"),
  ]);

  return <AnalyticsOverviewPage sites={sites} brands={brands} locale={locale} />;
}
