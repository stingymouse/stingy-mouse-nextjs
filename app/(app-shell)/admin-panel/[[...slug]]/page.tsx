import type { Metadata } from "next";

import { AdminPageClient } from "@/components/page/admin/admin-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Admin Panel",
  "Review pending submissions, resolve requests, and manage StingyMouse catalog entities, programs, and permissions.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function AdminPage({ params }: Props) {
  const { slug } = await params;
  const initialTab = slug?.[0] ?? "news";

  return <AdminPageClient initialTab={initialTab} />;
}
