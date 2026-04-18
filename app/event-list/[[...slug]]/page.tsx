import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function EventPage() {
  return (
    <PlaceholderPage
      title="Events"
      description="Calendar and event creation flows still need their legacy widgets, but the route is now part of the Next.js app."
      breadcrumbs="Route Migrated"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "Port the event calendar and drawer components.",
        "Reconnect event creation and editing flows.",
        "Layer admin moderation back onto the event routes afterward.",
      ]}
    />
  );
}
