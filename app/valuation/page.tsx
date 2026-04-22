import { ValuationOverviewPage } from "@/components/page/valuation/valuation-overview-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { getInflationSeries, getPopularEntities } from "@/lib/stingy-mouse-api";

export default async function ValuationPage() {
  const locale = await getRequestLocale();
  const [news, inflationSeries] = await Promise.all([
    getPopularEntities("news"),
    getInflationSeries(),
  ]);

  return (
    <ValuationOverviewPage
      news={news}
      inflationSeries={inflationSeries}
      locale={locale}
    />
  );
}
