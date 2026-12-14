import type { Metadata } from "next";
import { ValuationPageClient } from "@/components/page/static/valuation-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Commodity Valuation",
  description: "Evaluate fair pricing, historical benchmarks, and deal value on StingyMouse.",
};

export default function ValuationPage() {
  return <ValuationPageClient />;
}
