import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function WatchPage() {
  return (
    <PlaceholderPage
      title="Price Watch"
      description="This legacy use-case route is now restored in the Next.js app so the original footer navigation works again."
      breadcrumbs="Use Case"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "This route existed in the old footer and is now mapped back in Next.js.",
        "We can rebuild the real watch experience here once the protected watch flows move over.",
      ]}
    />
  );
}
