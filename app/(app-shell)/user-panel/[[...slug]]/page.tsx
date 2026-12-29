import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SettingsPageClient } from "@/components/page/settings/settings-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "User Panel",
  "Manage your StingyMouse profile, programs, posted news, requests, and messages.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function SettingsPage({ params }: Props) {
  const { slug } = await params;
  const first = slug?.[0];

  // Activity history and watchlists now live on the personalized /home dashboard.
  if (first === "stats") {
    redirect("/home#activity-history");
  }
  if (first === "news") {
    redirect("/home?section=conversations&tab=liked#conversations");
  }
  if (first === "brand") {
    redirect("/home?section=watchlists&tab=brand#watchlists");
  }
  if (first === "site") {
    redirect("/home?section=watchlists&tab=site#watchlists");
  }
  if (first === "item") {
    const itemId = slug?.[1];
    if (itemId) {
      redirect(`/home?item=${encodeURIComponent(itemId)}`);
    }
    redirect("/home?section=watchlists&tab=item#watchlists");
  }

  const initialTab = first ?? "message";

  return <SettingsPageClient initialTab={initialTab} />;
}
