import type { Metadata } from "next";

import { ProgramsPageClient } from "@/components/page/program/programs-page-client";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Programs",
  "Browse credit-card perks, cash back, and membership programs offered by brands and sites on StingyMouse.",
);

export default function ProgramsPage() {
  return <ProgramsPageClient />;
}