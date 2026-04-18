import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

export default function VerifyEmailNoticePage() {
  return (
    <PlaceholderPage
      title="Verify Email Notice"
      description="This keeps the legacy verification notice URL alive while we port the authentication flow."
      breadcrumbs="Auth"
      primaryHref="/login"
      primaryLabel="Go to login"
    />
  );
}
