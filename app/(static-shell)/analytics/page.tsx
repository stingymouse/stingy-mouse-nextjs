import { AnalyticsPageClient } from "@/components/page/static/analytics-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function AnalyticsPage() {
  return <AnalyticsPageClient />;
}
