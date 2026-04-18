import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function AdminPage() {
  return (
    <PlaceholderPage
      title="Admin"
      description="Admin moderation and publishing flows still depend on the old auth and table components, but the route now exists in the Next app."
      breadcrumbs="Protected Route"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "Bring over admin auth guards and permission checks.",
        "Port request, item, news, event, and user moderation tables.",
        "Reconnect publish, archive, and unpublish mutations.",
      ]}
    />
  );
}
