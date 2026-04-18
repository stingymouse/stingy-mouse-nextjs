import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function AnalyticsPage() {
  return (
    <PlaceholderPage
      title="Brand / Site Analytics"
      description="The original footer link is restored and now lands on a dedicated Next.js route instead of a missing page."
      breadcrumbs="Use Case"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "This route existed in the old footer and is now mapped back in Next.js.",
        "We can attach the migrated brand and site analytics dashboards here next.",
      ]}
    />
  );
}
