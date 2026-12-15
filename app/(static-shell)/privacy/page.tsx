import type { Metadata } from "next";
import { PrivacyPageClient } from "@/components/page/legal/privacy-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Learn how StingyMouse collects, uses, and protects your data.",
};

export default function PrivacyPage() {
  return <PrivacyPageClient />;
}
