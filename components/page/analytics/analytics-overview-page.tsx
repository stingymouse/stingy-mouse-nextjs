import { AnalyticsPageClient } from "@/components/page/static/analytics-page-client";
import type { SupportedLocale } from "@/i18n/locale";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type AnalyticsOverviewPageProps = {
  sites: EntityRecord[];
  brands: EntityRecord[];
  locale: SupportedLocale;
};

export function AnalyticsOverviewPage(_props: AnalyticsOverviewPageProps) {
  return <AnalyticsPageClient />;
}
