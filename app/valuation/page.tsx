import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function ValuationPage() {
  return (
    <PlaceholderPage
      title="Commodity Valuation"
      description="This legacy use-case route is back in the footer and now resolves inside the Next.js app."
      breadcrumbs="Use Case"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "This route existed in the old footer and is now mapped back in Next.js.",
        "We can rebuild the actual valuation experience here in a later migration slice.",
      ]}
    />
  );
}
