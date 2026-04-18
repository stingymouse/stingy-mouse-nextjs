import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function SettingsPage() {
  return (
    <PlaceholderPage
      title="User Settings"
      description="The settings route is registered and ready for the auth, profile, watchlist, and message flows to move into Next.js."
      breadcrumbs="Protected Route"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "Port the authentication context and Firebase session handling.",
        "Move the profile, activity, and watch-list tabs one by one.",
        "Reconnect mutation-heavy forms after the public routes are stable.",
      ]}
    />
  );
}
