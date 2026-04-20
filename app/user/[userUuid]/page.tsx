import { UserProfilePage } from "@/components/page/user/user-profile-page";
import { getUserProfileBundle } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ userUuid: string }>;
};

export default async function UserPage({ params }: Props) {
  const { userUuid } = await params;
  const { user, stats } = await getUserProfileBundle(userUuid);

  return <UserProfilePage userId={userUuid} user={user} stats={stats} />;
}
