import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function RequestPage() {
  return (
    <PlaceholderPage
      title="Requests"
      description="The creation and feedback request flows are mapped into the Next.js router and ready for form migration."
      breadcrumbs="Action Route"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "Move the request forms into client components in this repo.",
        "Reconnect validation and submission helpers to the existing backend.",
        "Decide whether request types stay URL-based or become tabs/search params.",
      ]}
    />
  );
}
