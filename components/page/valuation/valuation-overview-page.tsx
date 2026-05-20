import { ValuationPageClient } from "@/components/page/static/valuation-page-client";
import type { SupportedLocale } from "@/i18n/locale";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type ValuationOverviewPageProps = {
  news: EntityRecord[];
  inflationSeries: EntityRecord[];
  locale: SupportedLocale;
};

export function ValuationOverviewPage(_props: ValuationOverviewPageProps) {
  return <ValuationPageClient />;
}
