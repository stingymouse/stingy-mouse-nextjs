import type { Metadata } from "next";
import { AnalyticsPageClient } from "@/components/page/static/analytics-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Brand & Site Analytics",
  description: "Explore brand reputation, store pricing trends, and market analytics on StingyMouse.",
};

export default function AnalyticsPage() {
  return <AnalyticsPageClient />;
}
