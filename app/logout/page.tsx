import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function LogoutPage() {
  return (
    <PlaceholderPage
      title="Logout"
      description="This route is reserved for the auth migration. Once session management is moved over, logout can become a simple client action here."
      breadcrumbs="Auth"
      primaryHref="/login"
      primaryLabel="Go to login"
    />
  );
}
