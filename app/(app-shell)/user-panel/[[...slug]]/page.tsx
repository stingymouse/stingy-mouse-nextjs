import type { Metadata } from "next";

import { SettingsPageClient } from "@/components/page/settings/settings-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "User Panel",
  "Manage your StingyMouse profile, watches, price notifications, and messages.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function SettingsPage({ params }: Props) {
  const { slug } = await params;
  const initialTab = slug?.[0] ?? "stats";
  const initialSelectedWatchItemId = slug?.[0] === "item" ? slug?.[1] : undefined;
  const initialSelectedWatchItemSubTab = slug?.[0] === "item" ? slug?.[2] : undefined;

  return (
    <SettingsPageClient
      initialTab={initialTab}
      initialSelectedWatchItemId={initialSelectedWatchItemId}
      initialSelectedWatchItemSubTab={initialSelectedWatchItemSubTab}
    />
  );
}
