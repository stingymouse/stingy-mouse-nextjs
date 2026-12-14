import type { Metadata } from "next";
import { FaqPageClient } from "@/components/page/static/faq-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about deals, price history, and accounts on StingyMouse.",
};

export default function FaqPage() {
  return <FaqPageClient />;
}
