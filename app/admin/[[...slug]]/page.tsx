import { AdminPageClient } from "@/components/page/admin/admin-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function AdminPage({ params }: Props) {
  const { slug } = await params;
  const initialTab = slug?.[0] ?? "news";

  return <AdminPageClient initialTab={initialTab} />;
}
