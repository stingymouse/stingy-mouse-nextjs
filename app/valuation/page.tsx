import { ValuationOverviewPage } from "@/components/page/valuation/valuation-overview-page";
import { getInflationSeries, getPopularEntities } from "@/lib/stingy-mouse-api";

export default async function ValuationPage() {
  const [news, inflationSeries] = await Promise.all([
    getPopularEntities("news"),
    getInflationSeries(),
  ]);

  return <ValuationOverviewPage news={news} inflationSeries={inflationSeries} />;
}
