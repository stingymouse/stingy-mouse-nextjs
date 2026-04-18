import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function LoginPage() {
  return (
    <PlaceholderPage
      title="Login / Register"
      description="Authentication still lives in the legacy app, but the Next route is in place for the upcoming auth migration."
      breadcrumbs="Auth"
      primaryHref="/home"
      primaryLabel="Back to home"
      notes={[
        "Port Firebase auth bootstrapping and session restoration.",
        "Move login, signup, and logout actions into shared client utilities.",
        "Reconnect protected-route handling in layout-level guards.",
      ]}
    />
  );
}
