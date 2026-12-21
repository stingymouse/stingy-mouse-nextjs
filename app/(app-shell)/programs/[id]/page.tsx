import type { Metadata } from "next";

import { ProgramDetailPage } from "@/components/page/program/program-detail-page";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Program Details",
  "Learn what this savings program offers, how to sign up, and associate it with your StingyMouse account.",
);

export default async function ProgramDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProgramDetailPage programId={id} />;
}
