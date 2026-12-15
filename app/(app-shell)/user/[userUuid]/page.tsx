import { notFound } from "next/navigation";

import { UserProfilePage } from "@/components/page/user/user-profile-page";
import { getUserDetailOrThrow } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ userUuid: string }>;
};

export default async function UserPage({ params }: Props) {
  const { userUuid } = await params;
  const user = await getUserDetailOrThrow(userUuid);

  if (!user) {
    notFound();
  }

  return <UserProfilePage userId={userUuid} user={user} />;
}
