import { SettingsPageClient } from "@/components/page/settings/settings-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function SettingsPage({ params }: Props) {
  const { slug } = await params;
  const initialTab = slug?.[0] ?? "stats";

  return <SettingsPageClient initialTab={initialTab} />;
}
