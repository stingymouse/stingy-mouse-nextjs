import type { Metadata } from "next";

import { UserNotificationsPageClient } from "@/components/page/user/user-notifications-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Notifications",
  "Review your StingyMouse notifications, direct messages, and alerts.",
);

export default function NotificationsPage() {
  return <UserNotificationsPageClient />;
}
