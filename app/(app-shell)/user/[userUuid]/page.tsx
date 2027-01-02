import { notFound } from "next/navigation";

import { UserProfilePage } from "@/components/page/user/user-profile-page";
import { isSafeEntityParam } from "@/lib/entity-param";
import { getUserDetailOrThrow } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ userUuid: string }>;
};

export default async function UserPage({ params }: Props) {
  const { userUuid } = await params;
  if (!isSafeEntityParam(userUuid)) {
    notFound();
  }

  const user = await getUserDetailOrThrow(userUuid);

  if (!user) {
    notFound();
  }

  const publicUser = {
    pkey: user.pkey,
    name: user.name,
    icon: user.icon,
    last_signed_in_time: user.last_signed_in_time ?? null,
  };

  return <UserProfilePage userId={userUuid} user={publicUser} />;
}
