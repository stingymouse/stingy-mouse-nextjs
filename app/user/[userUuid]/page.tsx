import { PlaceholderPage } from "@/components/page/shared/placeholder-page";

type Props = {
  params: Promise<{ userUuid: string }>;
};

export default async function UserPage({ params }: Props) {
  const { userUuid } = await params;

  return (
    <PlaceholderPage
      title={`User ${userUuid}`}
      description="Public user profiles still depend on the legacy auth/profile widgets, but the route is now available in the Next.js router."
      breadcrumbs="Profile"
      primaryHref="/home"
      primaryLabel="Back to home"
    />
  );
}
