import type { Metadata } from "next";
import { TermsPageClient } from "@/components/page/legal/terms-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Read the StingyMouse Terms of Use and community guidelines.",
};

export default function TermsPage() {
  return <TermsPageClient />;
}
